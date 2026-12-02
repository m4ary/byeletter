import { MAX_MESSAGES_PER_SCAN } from "@/lib/limits";
import type { AccountSummary, Overview, ScanScope } from "@/lib/types";

const n = (x: number) => x.toLocaleString("en-US");

/** True when a scan with these settings reads only mail that arrived since the last scan. */
export function readsNewOnly(account: AccountSummary, scope: ScanScope, limit: number, full: boolean): boolean {
  const c = account.cursor;
  const effective = account.protocol === "pop3" ? "inbox" : scope;
  return !full && account.protocol !== "pop3" && !!c && c.scope === effective && c.limit >= limit;
}

/** What a scan of one mailbox will read, said before it starts. */
export function scanHint(account: AccountSummary, scope: ScanScope, limit: number, full: boolean): string {
  if (readsNewOnly(account, scope, limit, full)) return "Reads only mail that arrived since the last scan.";
  if (account.protocol === "pop3" || scope === "inbox") return `Reads up to the newest ${n(limit)} messages in the inbox.`;
  if (account.protocol === "graph") {
    return `Reads up to the newest ${n(Math.min(limit * 5, MAX_MESSAGES_PER_SCAN))} messages across all folders.`;
  }
  const gmail = account.providerId === "gmail" ? " (All Mail, Spam and Trash)" : "";
  return `Reads up to the newest ${n(limit)} messages in each folder${gmail}.`;
}

/** The same for a scan of several mailboxes. */
export function scanAllHint(accounts: AccountSummary[], scope: ScanScope, limit: number, full: boolean): string {
  const newOnly = accounts.filter((a) => readsNewOnly(a, scope, limit, full)).length;
  if (newOnly === accounts.length) return "Reads only mail that arrived since the last scan.";
  const rest = scope === "all" ? `up to the newest ${n(limit)} per folder` : `up to the newest ${n(limit)} in the inbox`;
  return newOnly
    ? `${newOnly} of ${accounts.length} mailboxes read only new mail; the others read ${rest}.`
    : `Reads ${rest} of each mailbox.`;
}

/** Settings of a scan in progress, to show in the controls that cover every mailbox. */
export function runningSettings(progress: Overview["progress"]) {
  const p = Object.values(progress).find((x) => x.state === "queued" || x.state === "scanning");
  return p && { scope: p.scope, limit: p.limit };
}
