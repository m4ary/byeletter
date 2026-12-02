import "server-only";
import type { SendProblem } from "./send-pace";
import { MAX_FOLDERS, MAX_MESSAGES_PER_SCAN, SCAN_DEADLINE_MS, SEND_DEADLINE_MS, VERIFY_DEADLINE_MS, withDeadline } from "./limits";
import { groupNewsletters, parseHeaderBlock, WANTED_HEADERS, type ParsedMessage } from "./newsletters";
import { accessTokenFor, forgetAccessToken, OAuthError, type SaveTokens } from "./oauth";
import type { MailAccount, ScanCursor } from "./types";
import { usableCursor } from "./cursor";
import type { AccountScanResult, ScanOptions } from "./mail";

/**
 * Outlook through Microsoft Graph instead of IMAP: no IMAP setting to turn on, and an admin who
 * blocks IMAP doesn't block this. Only the message headers Byeletter needs are requested.
 */
const GRAPH = "https://graph.microsoft.com/v1.0";
const REQUEST_TIMEOUT_MS = 30_000;
const PAGE_SIZE = 100;
const MAX_RETRIES = 3;

/** Mail that isn't received: never searched for newsletters. */
const OUTGOING = ["sentitems", "drafts", "outbox"];

interface GraphError {
  error?: { code?: string; message?: string };
}

const wanted = new Set<string>(WANTED_HEADERS);

function refused(): OAuthError {
  return new OAuthError("Microsoft refused access to this mailbox. Reconnect it with Microsoft.");
}

function describe(status: number, { error }: GraphError): Error {
  const code = error?.code ?? "";
  if (/MailboxNotEnabledForRESTAPI|MailboxNotFound/i.test(code) || (status === 404 && /mailbox/i.test(error?.message ?? ""))) {
    return new OAuthError(
      "This Microsoft account has no Outlook mailbox. If you sign in to Microsoft with another address, such as Gmail, add that address with its own provider instead.",
    );
  }
  if (status === 403) {
    return new OAuthError(
      "Microsoft didn't let Byeletter read this mailbox. For work or school accounts, your admin may need to approve Byeletter. Then reconnect this mailbox with Microsoft.",
    );
  }
  return new OAuthError(`Microsoft could not open this mailbox (${status}${code ? ` ${code}` : ""}). Try again later.`);
}

/** One Graph request. Waits and retries when Microsoft asks it to slow down. */
async function call<T>(token: string, url: string, init?: RequestInit): Promise<{ status: number; data: T }> {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    let text: string;
    try {
      res = await fetch(url.startsWith("https://") ? url : `${GRAPH}${url}`, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...init?.headers },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: "no-store",
      });
      text = await res.text();
    } catch {
      throw new OAuthError("Could not reach Microsoft. Try again in a moment.");
    }
    let data = {} as T;
    try {
      if (text) data = JSON.parse(text) as T;
    } catch {
      // not JSON, e.g. a gateway error page; the status says enough
    }
    if ((res.status === 429 || res.status === 503) && attempt < MAX_RETRIES) {
      const wait = Math.min(Number(res.headers.get("retry-after")) || 2 ** attempt, 30);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    return { status: res.status, data };
  }
}

/**
 * Run `fn` with an access token. If Microsoft turns down a token from the cache (revoked early),
 * try once more with a new one.
 */
async function withToken<T>(account: MailAccount, save: SaveTokens | undefined, fn: (token: string) => Promise<T>): Promise<T> {
  const access = await accessTokenFor(account, save);
  if (!access) throw new Error("This mailbox has no Microsoft sign-in.");
  try {
    return await fn(access.token);
  } catch (err) {
    if (!(err instanceof Unauthorized)) throw err;
    forgetAccessToken(account);
    if (access.fromCache) return withToken(account, save, fn);
    throw refused();
  }
}

class Unauthorized extends Error {}

async function get<T>(token: string, url: string): Promise<T> {
  const { status, data } = await call<T & GraphError>(token, url);
  if (status === 401) throw new Unauthorized();
  if (status >= 400) throw describe(status, data);
  return data;
}

/** Check the sign-in can read the mailbox. */
export function verifyGraph(account: MailAccount, save?: SaveTokens): Promise<void> {
  const work = withToken(account, save, async (token) => {
    await get(token, "/me/mailFolders/inbox?$select=id");
  });
  return withDeadline(work, VERIFY_DEADLINE_MS);
}

interface GraphMessage {
  id: string;
  parentFolderId?: string;
  receivedDateTime?: string;
  internetMessageHeaders?: { name: string; value: string }[];
}

interface Page<T> {
  value: T[];
  "@odata.nextLink"?: string;
  "@odata.count"?: number;
}

/** Messages received at the same second as the newest one, remembered so the next scan skips them. */
const MAX_BOUNDARY_IDS = 100;

/** The headers Byeletter reads, as the raw header block the IMAP path also parses. */
function headerBlock(message: GraphMessage): string {
  const lines = (message.internetMessageHeaders ?? [])
    .filter((h) => wanted.has(h.name.toLowerCase()))
    .map((h) => `${h.name}: ${h.value.replace(/[\r\n]+/g, " ")}`);
  return `${lines.join("\r\n")}\r\n\r\n`;
}

/**
 * Newest `limit` messages of the inbox, or of all received mail, read through Graph. With a cursor
 * from the last scan, only mail received since then.
 */
export function scanGraph(account: MailAccount, opts: ScanOptions): Promise<AccountScanResult> {
  const from = usableCursor(opts.cursor, "graph", opts.scope, opts.limit);
  const work = withToken(account, opts.save, async (token) => {
    const names = new Map<string, string>();
    const skip = new Set<string>();
    let total = opts.limit;
    let path = "/me/mailFolders/inbox/messages";
    if (opts.scope === "all") {
      const folders = await get<Page<{ id: string; displayName: string }>>(
        token,
        `/me/mailFolders?$top=${MAX_FOLDERS}&$select=id,displayName`,
      );
      for (const f of folders.value) names.set(f.id, f.displayName);
      for (const name of OUTGOING) {
        const folder = await get<{ id: string }>(token, `/me/mailFolders/${name}?$select=id`).catch(() => null);
        if (folder) skip.add(folder.id);
      }
      // Graph has no per-folder newest-first across folders, so "all folders" reads the newest
      // messages of the whole mailbox, as many as the inbox scan would read from five folders.
      total = Math.min(opts.limit * 5, MAX_MESSAGES_PER_SCAN);
      path = "/me/messages";
    } else {
      const inbox = await get<{ id: string; displayName: string }>(token, "/me/mailFolders/inbox?$select=id,displayName");
      names.set(inbox.id, inbox.displayName);
    }
    const filter = from ? `&$filter=${encodeURIComponent(`receivedDateTime ge ${from.since}`)}` : "";

    // How many there are, for progress. Includes sent mail in "all", so it is an upper bound.
    let expected = total;
    try {
      const counted = await get<Page<unknown>>(token, `${path}?$top=1&$select=id&$count=true${filter}`);
      if (typeof counted["@odata.count"] === "number") expected = Math.min(total, counted["@odata.count"]);
    } catch (err) {
      if (err instanceof Unauthorized) throw err;
    }

    const parsed: ParsedMessage[] = [];
    const seenFolders = new Set<string>();
    let scanned = 0;
    let since = from?.since ?? "";
    let atSince = new Set(from?.ids ?? []);
    let next: string | undefined =
      `${path}?$top=${Math.min(PAGE_SIZE, total)}&$orderby=receivedDateTime desc&$select=id,parentFolderId,internetMessageHeaders,receivedDateTime${filter}`;
    const report = () =>
      opts.onProgress?.({ folder: opts.scope === "all" ? "All mail" : "Inbox", folderIndex: 1, folderCount: 1, scanned, expected });
    report();
    while (next && scanned < total) {
      const page: Page<GraphMessage> = await get<Page<GraphMessage>>(token, next);
      for (const message of page.value) {
        if (scanned >= total) break;
        const at = message.receivedDateTime ?? "";
        // Received in the same second as the newest message of the last scan, and read then.
        if (from && at === from.since && from.ids.includes(message.id)) continue;
        if (at > since) {
          since = at;
          atSince = new Set([message.id]);
        } else if (at === since && atSince.size < MAX_BOUNDARY_IDS) {
          atSince.add(message.id);
        }
        if (message.parentFolderId && skip.has(message.parentFolderId)) continue;
        scanned++;
        const folder = names.get(message.parentFolderId ?? "") ?? "Other";
        seenFolders.add(folder);
        const result = await parseHeaderBlock(headerBlock(message), folder).catch(() => null);
        if (result) parsed.push(result);
      }
      report();
      // Only follow Graph's own links, so a changed answer can't send the token elsewhere.
      const link = page["@odata.nextLink"];
      next = link?.startsWith(`${GRAPH}/`) ? link : undefined;
    }
    const cursor: ScanCursor | null = since
      ? { kind: "graph", scope: opts.scope, limit: from?.limit ?? opts.limit, since, ids: [...atSince] }
      : null;
    return {
      newsletters: groupNewsletters(parsed),
      scanned,
      folders: [...seenFolders],
      kind: from ? ("new" as const) : ("full" as const),
      cursor,
    };
  });
  return withDeadline(work, SCAN_DEADLINE_MS);
}

/** Send a plain-text email from the mailbox, e.g. a mailto: unsubscribe. */
export function sendGraphMail(
  account: MailAccount,
  message: { to: string; subject: string; text: string },
  save?: SaveTokens,
): Promise<void> {
  const work = withToken(account, save, async (token) => {
    const { status, data } = await call<GraphError>(token, "/me/sendMail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          subject: message.subject,
          body: { contentType: "Text", content: message.text },
          toRecipients: [{ emailAddress: { address: message.to } }],
        },
        saveToSentItems: true,
      }),
    });
    if (status === 401) throw new Unauthorized();
    if (status !== 202) throw sendError(status, data);
  });
  return withDeadline(work, SEND_DEADLINE_MS);
}

/** Why Microsoft didn't send, and whether the mailbox's other waiting emails should wait too. */
function sendError(status: number, { error }: GraphError): Error {
  const code = error?.code ?? "";
  const text = `${code} ${error?.message ?? ""}`;
  const problem: SendProblem =
    status === 429 || status >= 500
      ? "busy"
      : /submissionblocked|outboundspam|blocked|suspend|quota|limit|spam|abuse/i.test(text)
        ? "blocked"
        : status === 403 || /accessdenied|sendasdenied/i.test(code)
          ? "login"
          : "sender";
  const reason = error?.message ? `: ${error.message.slice(0, 200)}` : "";
  return Object.assign(new Error(`Microsoft didn't send the email (${status}${code ? ` ${code}` : ""}${reason}).`), { problem });
}
