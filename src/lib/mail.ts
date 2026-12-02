import "server-only";
import type { Socket } from "node:net";
import { ImapFlow, type ListResponse } from "imapflow";
import Pop3Command from "node-pop3";
import { accountsEnabled } from "./auth-config";
import { dialTarget, type DialTarget } from "./net-guard";
import { accessTokenFor, forgetAccessToken, OAuthError, refusedError, type SaveTokens } from "./oauth";
import {
  Gate,
  MAX_FOLDERS,
  MAX_HEADER_BYTES,
  MAX_MESSAGES_PER_SCAN,
  SCAN_DEADLINE_MS,
  VERIFY_DEADLINE_MS,
  withDeadline,
} from "./limits";
import { scanGraph, verifyGraph } from "./graph";
import { groupNewsletters, parseHeaderBlock, WANTED_HEADERS, type ParsedMessage } from "./newsletters";
import type { MailAccount, Newsletter, ScanScope } from "./types";

const TIMEOUT_MS = 30_000;
export const MAX_PER_FOLDER = 5000;

function imapClient(account: MailAccount, target: DialTarget, accessToken?: string) {
  return new ImapFlow({
    ...target,
    port: account.incoming.port,
    secure: account.incoming.secure,
    // Where strangers pick the server, never send a login unencrypted.
    doSTARTTLS: accountsEnabled() && !account.incoming.secure ? true : undefined,
    auth: accessToken
      ? { user: account.username, accessToken }
      : { user: account.username, pass: account.password },
    logger: false,
    // The server may be anyone's: don't let it make us buffer without end.
    maxLiteralSize: MAX_HEADER_BYTES,
    maxResponseSize: MAX_HEADER_BYTES * 4,
    disableCompression: true,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS * 4,
    tls: account.allowSelfSigned ? { rejectUnauthorized: false } : undefined,
  });
}

function pop3Client(account: MailAccount, target: DialTarget) {
  return new Pop3Command({
    ...target,
    port: account.incoming.port,
    tls: account.incoming.secure,
    user: account.username,
    password: account.password ?? "",
    timeout: TIMEOUT_MS,
    maxMailSize: MAX_HEADER_BYTES,
    streamReadTimeout: TIMEOUT_MS,
    tlsOptions: account.allowSelfSigned ? { rejectUnauthorized: false } : undefined,
  });
}

async function connectImap(
  account: MailAccount,
  onClient: (client: ImapFlow) => void,
  save?: SaveTokens,
): Promise<ImapFlow> {
  const target = await dialTarget(account.incoming, "imap");
  const access = await accessTokenFor(account, save);
  const client = imapClient(account, target, access?.token);
  onClient(client);
  // Swallow late socket errors so they don't crash the process.
  client.on("error", () => {});
  try {
    await client.connect();
    return client;
  } catch (err) {
    client.close();
    if (!access || !(err as { authenticationFailed?: boolean }).authenticationFailed) throw err;
    forgetAccessToken(account);
    // A cached token can be revoked before it expires; try once more with a new one.
    if (access.fromCache) return connectImap(account, onClient, save);
    throw refusedError(account);
  }
}

async function withImap<T>(
  account: MailAccount,
  deadlineMs: number,
  fn: (client: ImapFlow) => Promise<T>,
  save?: SaveTokens,
): Promise<T> {
  let current: ImapFlow | undefined;
  const work = async () => {
    const client = await connectImap(account, (c) => (current = c), save);
    // A command in progress doesn't always fail when its connection does, so watch that too.
    const broken = new Promise<never>((_, reject) => {
      client.once("error", (err) => reject(err));
      client.once("close", () => reject(new Error("The server closed the connection.")));
    });
    broken.catch(() => {}); // also settles after a normal logout
    try {
      return await Promise.race([fn(client), broken]);
    } finally {
      if (client.usable) await withDeadline(client.logout(), 5_000).catch(() => {});
      client.close();
    }
  };
  return withDeadline(work(), deadlineMs, () => current?.close());
}

/**
 * node-pop3 never settles a command whose connection closes, and buffers a line without limit, so
 * its socket is watched from outside.
 */
async function withPop3<T>(
  account: MailAccount,
  deadlineMs: number,
  maxBytes: number,
  fn: (client: Pop3Command) => Promise<T>,
): Promise<T> {
  const client = pop3Client(account, await dialTarget(account.incoming, "pop3"));
  let socket: Socket | null = null;
  let watch: NodeJS.Timeout | undefined;
  const broken = new Promise<never>((_, reject) => {
    // The library keeps its socket in this property, and forgets it as soon as it closes.
    Object.defineProperty(client, "_socket", {
      get: () => socket,
      set: (next: Socket | null) => {
        if (next && next !== socket) next.once("close", () => reject(new Error("The server closed the connection.")));
        socket = next;
      },
    });
    watch = setInterval(() => {
      if (socket && socket.bytesRead > maxBytes) reject(new Error("The server sent too much data."));
    }, 100);
  });
  broken.catch(() => {}); // also settles after a normal QUIT
  try {
    const result = await withDeadline(Promise.race([fn(client), broken]), deadlineMs);
    await withDeadline(client.QUIT(), 2_000).catch(() => {});
    return result;
  } finally {
    clearInterval(watch);
    (socket as Socket | null)?.destroy();
  }
}

/** Adding a mailbox connects before anything is saved, so it is limited across all users. */
const verifying = new Gate(6, 40);

/** Log in once to make sure the credentials work. Throws a readable error otherwise. */
export async function verifyAccount(account: MailAccount): Promise<void> {
  try {
    if (account.protocol === "graph") return await verifyGraph(account);
    const done = await verifying.run(async () => {
      if (account.protocol === "imap") await withImap(account, VERIFY_DEADLINE_MS, async () => {});
      else await withPop3(account, VERIFY_DEADLINE_MS, 1024 * 1024, (c) => c.STAT());
      return true;
    });
    if (!done) throw new Error("The server is busy. Try again in a moment.");
  } catch (err) {
    throw new Error(describeError(err));
  }
}

const SKIP_USES = new Set(["\\Sent", "\\Drafts"]);

/**
 * Folders to read for an "all folders" scan. Outgoing folders never hold newsletters.
 * When the server exposes an \All folder (Gmail's "All Mail"), it already contains every
 * other folder except Junk and Trash, so reading just those avoids scanning mail twice.
 */
export function pickFolders(boxes: ListResponse[]): string[] {
  const selectable = boxes.filter((b) => !b.flags.has("\\Noselect") && !b.flags.has("\\NonExistent"));
  const all = selectable.find((b) => b.specialUse === "\\All");
  if (all) {
    const extras = selectable.filter((b) => b.specialUse === "\\Junk" || b.specialUse === "\\Trash");
    return [all.path, ...extras.map((b) => b.path)];
  }
  return selectable
    .filter((b) => !(b.specialUse && SKIP_USES.has(b.specialUse)))
    .map((b) => b.path)
    .sort((a, b) => (a === "INBOX" ? -1 : b === "INBOX" ? 1 : a.localeCompare(b)));
}

export interface ScanUpdate {
  folder: string;
  folderIndex: number;
  folderCount: number;
  scanned: number;
}

export interface AccountScanResult {
  newsletters: Newsletter[];
  scanned: number;
  folders: string[];
}

/** Scan the newest `limit` messages of each folder in scope and return senders with List-Unsubscribe. */
export async function scanAccount(
  account: MailAccount,
  opts: { scope: ScanScope; limit: number; onProgress?: (u: ScanUpdate) => void; save?: SaveTokens },
): Promise<AccountScanResult> {
  const limit = Math.max(1, Math.min(opts.limit, MAX_PER_FOLDER));
  if (account.protocol === "graph") return scanGraph(account, { ...opts, limit });
  return account.protocol === "imap"
    ? scanImap(account, opts.scope, limit, opts.onProgress, opts.save)
    : scanPop3(account, limit, opts.onProgress);
}

async function scanImap(
  account: MailAccount,
  scope: ScanScope,
  limit: number,
  onProgress?: (u: ScanUpdate) => void,
  save?: SaveTokens,
): Promise<AccountScanResult> {
  const read = async (client: ImapFlow): Promise<AccountScanResult> => {
    const folders = scope === "all" ? pickFolders(await client.list()).slice(0, MAX_FOLDERS) : ["INBOX"];
    const parsed: ParsedMessage[] = [];
    let scanned = 0;

    for (const [i, folder] of folders.entries()) {
      const report = () => onProgress?.({ folder, folderIndex: i + 1, folderCount: folders.length, scanned });
      report();
      let box;
      try {
        box = await client.mailboxOpen(folder, { readOnly: true });
      } catch {
        continue; // folder vanished or isn't selectable; skip it
      }
      if (box.exists === 0) continue;

      const start = Math.max(1, box.exists - limit + 1);
      let inFolder = 0;
      const left = Math.min(limit, MAX_MESSAGES_PER_SCAN - scanned);
      if (left <= 0) break;
      for await (const msg of client.fetch(`${start}:*`, { headers: WANTED_HEADERS })) {
        // The server decides what it sends, so stop at what was asked for.
        if (++inFolder > left) throw new Error("The server sent more messages than requested.");
        scanned++;
        if (scanned % 50 === 0) report();
        if (!msg.headers) continue;
        const result = await parseHeaderBlock(msg.headers, folder).catch(() => null);
        if (result) parsed.push(result);
      }
      report();
    }
    return { newsletters: groupNewsletters(parsed), scanned, folders };
  };
  return withImap(account, SCAN_DEADLINE_MS, read, save);
}

async function scanPop3(
  account: MailAccount,
  limit: number,
  onProgress?: (u: ScanUpdate) => void,
): Promise<AccountScanResult> {
  return withPop3(account, SCAN_DEADLINE_MS, 64 * 1024 * 1024, async (client) => {
    const stat = await client.STAT();
    const total = Number.parseInt(String(stat).trim().split(/\s+/)[0] ?? "0", 10) || 0;
    const parsed: ParsedMessage[] = [];
    let scanned = 0;
    const report = () => onProgress?.({ folder: "INBOX", folderIndex: 1, folderCount: 1, scanned });
    // POP3 has a single mailbox numbered 1..N, oldest first; walk backwards from the newest.
    for (let n = total; n >= 1 && scanned < limit; n--) {
      scanned++;
      if (scanned % 50 === 0) report();
      const headers = await client.TOP(n, 0);
      if (typeof headers !== "string") continue;
      const result = await parseHeaderBlock(headers, "INBOX").catch(() => null);
      if (result) parsed.push(result);
    }
    report();
    return { newsletters: groupNewsletters(parsed), scanned, folders: ["INBOX"] };
  });
}

export function describeError(err: unknown): string {
  if (!(err instanceof Error)) return "Unknown error";
  if (err instanceof OAuthError) return err.message;
  const e = err as Error & { code?: string; authenticationFailed?: boolean; responseText?: string };
  if (e.authenticationFailed || /auth|login|credentials|password/i.test(e.responseText ?? e.message)) {
    return "Authentication failed. Check your username and password (many providers need an app password).";
  }
  switch (e.code) {
    case "ENOTFOUND":
      return "Server not found. Check the host name.";
    case "ECONNREFUSED":
      return "Connection refused. Check the host and port.";
    case "ETIMEDOUT":
    case "ETIMEOUT":
    case "CONNECT_TIMEOUT":
      return "Connection timed out.";
    case "DEPTH_ZERO_SELF_SIGNED_CERT":
    case "SELF_SIGNED_CERT_IN_CHAIN":
      return "The server uses a self-signed certificate.";
  }
  return e.responseText || e.message || "Connection failed";
}
