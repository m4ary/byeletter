import "server-only";
import type { Vault } from "./crypto";
import { scanProgress } from "./scanner";
import { listAccounts, listNewsletters } from "./store";
import type { Overview } from "./types";

/** Everything the dashboard needs in one read. */
export function getOverview(vault: Vault): Overview {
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
      emails: newsletters.reduce((sum, n) => sum + n.count, 0),
    },
  };
}
