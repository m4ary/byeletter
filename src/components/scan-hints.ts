import type { Translator } from "@/i18n/translate";
import { MAX_MESSAGES_PER_SCAN } from "@/lib/limits";
import type { AccountSummary, Overview, ScanScope } from "@/lib/types";

/** True when a scan with these settings reads only mail that arrived since the last scan. */
export function readsNewOnly(account: AccountSummary, scope: ScanScope, limit: number, full: boolean): boolean {
  const c = account.cursor;
  const effective = account.protocol === "pop3" ? "inbox" : scope;
  return !full && account.protocol !== "pop3" && !!c && c.scope === effective && c.limit >= limit;
}

/** What a scan of one mailbox will read, said before it starts. */
export function scanHint(t: Translator["t"], account: AccountSummary, scope: ScanScope, limit: number, full: boolean): string {
  if (readsNewOnly(account, scope, limit, full)) return t("app.hints.newOnly");
  if (account.protocol === "pop3" || scope === "inbox") return t("app.hints.inbox", { count: limit });
  if (account.protocol === "graph") {
    return t("app.hints.allGraph", { count: Math.min(limit * 5, MAX_MESSAGES_PER_SCAN) });
  }
  return t(account.providerId === "gmail" ? "app.hints.eachFolderGmail" : "app.hints.eachFolder", { count: limit });
}

/** The same for a scan of several mailboxes. */
export function scanAllHint(
  t: Translator["t"],
  accounts: AccountSummary[],
  scope: ScanScope,
  limit: number,
  full: boolean,
): string {
  const newOnly = accounts.filter((a) => readsNewOnly(a, scope, limit, full)).length;
  if (newOnly === accounts.length) return t("app.hints.newOnly");
  const rest = t(scope === "all" ? "app.hints.restPerFolder" : "app.hints.restInbox", { count: limit });
  return newOnly
    ? t("app.hints.mixed", { newOnly, count: accounts.length, rest })
    : t("app.hints.all", { rest });
}

/** Settings of a scan in progress, to show in the controls that cover every mailbox. */
export function runningSettings(progress: Overview["progress"]) {
  const p = Object.values(progress).find((x) => x.state === "queued" || x.state === "scanning");
  return p && { scope: p.scope, limit: p.limit };
}
