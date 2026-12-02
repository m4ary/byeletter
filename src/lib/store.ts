import "server-only";
import { randomUUID } from "node:crypto";
import { decryptLegacy, keyCheck, openBox, ownerVault, OWNER, sealBox, type Vault } from "./crypto";
import { db, scrub, transaction } from "./db";
import { MAX_MAILBOXES } from "./limits";
import type {
  AccountSummary,
  MailAccount,
  Newsletter,
  NewsletterRow,
  ScanScope,
  UnsubscribeMethods,
  UnsubscribeOutcome,
} from "./types";

type Kind = "account" | "newsletters" | "unsubscribes";
type UnsubscribeState = NonNullable<NewsletterRow["unsubscribeState"]>;

interface AccountRecord {
  label: string;
  credentials: MailAccount;
  createdAt: string;
  lastScanAt: string | null;
  lastScanScope: ScanScope | null;
  lastScanScanned: number | null;
  lastError: string | null;
}

const UNREADABLE = "Saved credentials can't be decrypted (the secret changed). Remove and re-add this mailbox.";

function readBox<T>(vault: Vault, kind: Kind, id: string): T | null {
  const row = db().prepare("SELECT box FROM boxes WHERE user_id = ? AND kind = ? AND id = ?").get(vault.uid, kind, id);
  return row ? openBox<T>(vault, kind, id, row.box as Uint8Array) : null;
}

/**
 * False, writing nothing, if the user is gone or their key has been replaced since this vault was
 * opened. That can happen while a login or scan is under way.
 */
function writeBox(vault: Vault, kind: Kind, id: string, value: unknown): boolean {
  const { changes } = db()
    .prepare(
      `INSERT OR REPLACE INTO boxes (user_id, kind, id, box) SELECT ?, ?, ?, ?
       WHERE ? = '${OWNER}' OR EXISTS (SELECT 1 FROM users WHERE id = ? AND key_check = ?)`,
    )
    .run(vault.uid, kind, id, sealBox(vault, kind, id, value), vault.uid, vault.uid, keyCheck(vault));
  return changes === 1;
}

/** Like readBox, but a box that can't be opened counts as missing. */
function tryReadBox<T>(vault: Vault, kind: Kind, id: string): T | null {
  try {
    return readBox<T>(vault, kind, id);
  } catch {
    return null;
  }
}

export function accountIds(uid: string): string[] {
  const rows = db().prepare("SELECT id FROM boxes WHERE user_id = ? AND kind = 'account'").all(uid);
  return rows.map((r) => String(r.id));
}

const newslettersOf = (vault: Vault, id: string) => tryReadBox<Newsletter[]>(vault, "newsletters", id) ?? [];
const unsubscribesOf = (vault: Vault, id: string) =>
  tryReadBox<Record<string, UnsubscribeState>>(vault, "unsubscribes", id) ?? {};

export function listAccounts(vault: Vault): AccountSummary[] {
  return accountIds(vault.uid)
    .map((id): AccountSummary => {
      const record = tryReadBox<AccountRecord>(vault, "account", id);
      return {
        id,
        label: record?.label ?? "Unreadable mailbox",
        email: record?.credentials.email ?? "",
        providerId: record?.credentials.providerId ?? "custom",
        protocol: record?.credentials.protocol ?? "imap",
        hasSmtp: Boolean(record?.credentials.smtp) || record?.credentials.protocol === "graph",
        auth: record?.credentials.oauth?.provider ?? "password",
        createdAt: record?.createdAt ?? "",
        lastScanAt: record?.lastScanAt ?? null,
        lastScanScope: record?.lastScanScope ?? null,
        lastScanScanned: record?.lastScanScanned ?? null,
        lastError: record ? record.lastError : UNREADABLE,
        newsletterCount: newslettersOf(vault, id).length,
        unsubscribedCount: Object.values(unsubscribesOf(vault, id)).filter((u) => u.status === "done").length,
      };
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getAccount(vault: Vault, id: string): MailAccount | null {
  try {
    return readBox<AccountRecord>(vault, "account", id)?.credentials ?? null;
  } catch {
    throw new Error(UNREADABLE);
  }
}

/** Why this mailbox can't be added, or null. */
export function accountRefusal(vault: Vault, { email, protocol }: MailAccount): string | null {
  const accounts = listAccounts(vault);
  // Outlook through IMAP and through Graph is the same mailbox.
  const kind = (p: string) => (p === "pop3" ? "pop3" : "imap");
  if (accounts.some((a) => a.email.toLowerCase() === email.toLowerCase() && kind(a.protocol) === kind(protocol))) {
    return `${email} is already added.`;
  }
  return vault.uid !== OWNER && accounts.length >= MAX_MAILBOXES ? `You can add up to ${MAX_MAILBOXES} mailboxes.` : null;
}

/**
 * Add a mailbox, or say why not. The checks are repeated here, without awaiting, because the mail
 * login before it takes time in which anything can happen.
 */
export function createAccount(
  vault: Vault,
  credentials: MailAccount,
  label?: string,
): { id: string } | { error: string } {
  const refusal = accountRefusal(vault, credentials);
  if (refusal) return { error: refusal };
  const id = randomUUID();
  const record: AccountRecord = {
    label: label?.trim() || credentials.email,
    credentials,
    createdAt: new Date().toISOString(),
    lastScanAt: null,
    lastScanScope: null,
    lastScanScanned: null,
    lastError: null,
  };
  return writeBox(vault, "account", id, record) ? { id } : { error: "You have been signed out. Sign in and try again." };
}

/** Change a mailbox if it still exists (it may be removed while a scan runs). */
function updateAccount(vault: Vault, id: string, change: Partial<AccountRecord>): boolean {
  const record = tryReadBox<AccountRecord>(vault, "account", id);
  if (!record) return false;
  writeBox(vault, "account", id, { ...record, ...change });
  return true;
}

/** Replace a mailbox's saved sign-in and clear the error that the old one caused. */
export function updateCredentials(vault: Vault, id: string, credentials: MailAccount) {
  updateAccount(vault, id, { credentials, lastError: null });
}

/** Save a refresh token the provider has replaced, unless the mailbox has been reconnected meanwhile. */
export function saveRefreshToken(vault: Vault, id: string, credentials: MailAccount, replaces: string) {
  const current = tryReadBox<AccountRecord>(vault, "account", id);
  if (current?.credentials.oauth?.refreshToken === replaces) updateAccount(vault, id, { credentials });
}

export function renameAccount(vault: Vault, id: string, label: string) {
  updateAccount(vault, id, { label: label.trim() });
}

export function deleteAccount(vault: Vault, id: string) {
  db().prepare("DELETE FROM boxes WHERE user_id = ? AND id = ?").run(vault.uid, id);
  scrub();
}

export function saveScanResult(
  vault: Vault,
  accountId: string,
  scope: ScanScope,
  scanned: number,
  newsletters: Newsletter[],
) {
  transaction(() => {
    const saved = updateAccount(vault, accountId, {
      lastScanAt: new Date().toISOString(),
      lastScanScope: scope,
      lastScanScanned: scanned,
      lastError: null,
    });
    if (saved) writeBox(vault, "newsletters", accountId, newsletters);
  });
}

export function saveScanError(vault: Vault, accountId: string, error: string) {
  updateAccount(vault, accountId, { lastError: error });
}

export function listNewsletters(vault: Vault, accounts = listAccounts(vault)): NewsletterRow[] {
  return accounts
    .flatMap((account) => {
      const unsubscribes = unsubscribesOf(vault, account.id);
      return newslettersOf(vault, account.id).map((n) => ({
        ...n,
        accountId: account.id,
        accountLabel: account.label,
        unsubscribeState: Object.hasOwn(unsubscribes, n.address) ? unsubscribes[n.address] : null,
      }));
    })
    .sort((a, b) => b.count - a.count || (b.latestDate ?? "").localeCompare(a.latestDate ?? ""));
}

export function getNewsletterMethods(vault: Vault, accountId: string, address: string): UnsubscribeMethods | null {
  return newslettersOf(vault, accountId).find((n) => n.address === address)?.unsubscribe ?? null;
}

export function recordUnsubscribe(vault: Vault, accountId: string, address: string, outcome: UnsubscribeOutcome) {
  const state: UnsubscribeState = {
    status: outcome.status,
    detail: outcome.detail,
    url: outcome.status === "manual" ? outcome.url : null,
    updatedAt: new Date().toISOString(),
  };
  // Read and write without awaiting in between, so parallel unsubscribes don't lose each other's result.
  transaction(() => {
    if (!tryReadBox(vault, "account", accountId)) return;
    const all = Object.entries(unsubscribesOf(vault, accountId)).filter(([a]) => a !== address);
    writeBox(vault, "unsubscribes", accountId, Object.fromEntries([...all, [address, state]]));
  });
}

export function clearUnsubscribe(vault: Vault, accountId: string, address: string) {
  transaction(() => {
    const all = Object.entries(unsubscribesOf(vault, accountId)).filter(([a]) => a !== address);
    writeBox(vault, "unsubscribes", accountId, Object.fromEntries(all));
  });
}

/**
 * Single-user mode: move mailboxes saved by Byeletter 1.4 and older into boxes. A mailbox whose
 * credentials can't be decrypted stays where it is, so restoring the old secret still recovers it.
 */
export function migrateLegacy() {
  const conn = db();
  const tables = conn.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'accounts'").all();
  if (tables.length === 0) return;
  const vault = ownerVault();
  let moved = 0;
  for (const a of conn.prepare("SELECT * FROM accounts").all()) {
    const id = String(a.id);
    const text = (v: unknown) => (v == null ? null : String(v));
    let credentials: MailAccount;
    try {
      credentials = decryptLegacy<MailAccount>(String(a.secret));
    } catch {
      console.warn("A mailbox from an older version can't be decrypted with the current SESSION_SECRET; skipped.");
      continue;
    }
    try {
      transaction(() => {
        const record: AccountRecord = {
          label: String(a.label),
          credentials,
          createdAt: String(a.created_at),
          lastScanAt: text(a.last_scan_at),
          lastScanScope: text(a.last_scan_scope) as ScanScope | null,
          lastScanScanned: a.last_scan_scanned == null ? null : Number(a.last_scan_scanned),
          lastError: text(a.last_error),
        };
        writeBox(vault, "account", id, record);
        const newsletters = conn.prepare("SELECT * FROM newsletters WHERE account_id = ?").all(id);
        writeBox(
          vault,
          "newsletters",
          id,
          newsletters.map(
            (n): Newsletter => ({
              address: String(n.address),
              name: String(n.name),
              listId: text(n.list_id) ?? undefined,
              count: Number(n.count),
              latestSubject: String(n.latest_subject),
              latestDate: text(n.latest_date),
              unsubscribe: JSON.parse(String(n.unsubscribe)) as UnsubscribeMethods,
              folders: JSON.parse(String(n.folders)) as string[],
            }),
          ),
        );
        const unsubscribes = conn.prepare("SELECT * FROM unsubscribes WHERE account_id = ?").all(id);
        writeBox(
          vault,
          "unsubscribes",
          id,
          Object.fromEntries(
            unsubscribes.map((u) => [
              String(u.address),
              {
                status: String(u.status) as UnsubscribeState["status"],
                detail: text(u.detail),
                url: text(u.url),
                updatedAt: String(u.updated_at),
              } satisfies UnsubscribeState,
            ]),
          ),
        );
        for (const table of ["unsubscribes", "newsletters"]) conn.prepare(`DELETE FROM ${table} WHERE account_id = ?`).run(id);
        conn.prepare("DELETE FROM accounts WHERE id = ?").run(id);
      });
    } catch (err) {
      console.warn("A mailbox from an older version could not be converted; skipped.", (err as Error).message);
      continue;
    }
    moved++;
  }
  if (moved) scrub();
}

/** Re-encrypt everything a user has saved under a new key. Boxes that can't be opened are dropped. */
export function rekeyBoxes(from: Vault, to: Vault) {
  const conn = db();
  const update = conn.prepare("UPDATE boxes SET box = ? WHERE user_id = ? AND kind = ? AND id = ?");
  for (const row of conn.prepare("SELECT kind, id, box FROM boxes WHERE user_id = ?").all(from.uid)) {
    const [kind, id] = [String(row.kind), String(row.id)];
    try {
      update.run(sealBox(to, kind, id, openBox(from, kind, id, row.box as Uint8Array)), from.uid, kind, id);
    } catch {
      conn.prepare("DELETE FROM boxes WHERE user_id = ? AND kind = ? AND id = ?").run(from.uid, kind, id);
    }
  }
}

/** Remove everything a user has saved. Never used for the single-user vault. */
export function deleteAllBoxes(uid: string) {
  if (uid === OWNER) throw new Error("Refusing to erase the single-user vault");
  db().prepare("DELETE FROM boxes WHERE user_id = ?").run(uid);
}
