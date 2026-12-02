import "server-only";
import type { Vault } from "./crypto";
import { resumeScans, scanProgress } from "./scanner";
import { listAccounts, listNewsletters } from "./store";
import type { Overview } from "./types";

/** Everything the dashboard needs in one read. */
export function getOverview(vault: Vault): Overview {
  resumeScans(vault);
  const accounts = listAccounts(vault);
  const newsletters = listNewsletters(vault, accounts);
  return {
    accounts,
    progress: scanProgress(accounts.map((a) => a.id)),
    newsletters,
    stats: {
      mailboxes: accounts.length,
      newsletters: newsletters.length,
      unsubscribed: newsletters.filter((n) => n.unsubscribeState?.status === "done").length,
      kept: newsletters.filter((n) => n.kept).length,
      emails: newsletters.reduce((sum, n) => sum + n.count, 0),
    },
  };
}
