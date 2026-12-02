import "server-only";
import type { Vault } from "./crypto";
import { count } from "./metrics";
import { emailUnsubscribe, plan as replanOutbox, sending } from "./outbox";
import { take } from "./rate-limit";
import { clearUnsubscribe, getAccount, getNewsletterMethods, recordUnsubscribe } from "./store";
import type { UnsubscribeOutcome } from "./types";
import { canEmail, manualOutcome, offersOneClick, tryOneClick } from "./unsubscribe";

/** Unsubscribing makes the server contact others, so it is limited per user (emails also per mailbox). */
const PER_HOUR = 500;

export type ActionResult =
  | { ok: true; outcome: UnsubscribeOutcome }
  | { ok: false; status: 404 | 429 | 503; error: string };

/**
 * Unsubscribe from a sender found by a scan, by the most automatic method it offers. Its links are
 * read from the saved scan, never taken from the caller.
 */
export async function unsubscribeSender(vault: Vault, accountId: string, address: string): Promise<ActionResult> {
  const methods = getNewsletterMethods(vault, accountId, address);
  if (!methods) return { ok: false, status: 404, error: "Newsletter not found" };
  if (!take(`unsubscribe:${vault.uid}`, PER_HOUR, 60 * 60 * 1000)) {
    return { ok: false, status: 429, error: "Too many at once. Try again in an hour." };
  }
  let outcome: UnsubscribeOutcome;
  try {
    const account = getAccount(vault, accountId);
    if (!account) return { ok: false, status: 404, error: "Mailbox not found" };
    const errors: string[] = [];
    // A web request first: it costs the user's mailbox nothing.
    const web = offersOneClick(methods) ? await sending.run(() => tryOneClick(methods)) : undefined;
    if (web === null) return { ok: false, status: 503, error: "The server is busy. Try again in a moment." };
    if (web && "outcome" in web) {
      outcome = web.outcome;
    } else {
      if (web) errors.push(web.error);
      if (canEmail(account, methods)) {
        const result = await emailUnsubscribe(vault, accountId, address, account, methods, errors);
        if (!result) return { ok: false, status: 503, error: "The server is busy. Try again in a moment." };
        // The outbox saves and counts what it sends or queues.
        return { ok: true, outcome: result };
      }
      outcome = manualOutcome(methods, errors);
    }
  } catch (err) {
    outcome = { status: "failed", detail: (err as Error).message };
  }
  count(`unsubscribe:${outcome.status}`);
  recordUnsubscribe(vault, accountId, address, outcome);
  return { ok: true, outcome };
}

/** Mark a sender as unsubscribed by hand ("mark-done"), or forget its unsubscribe result ("reset"). */
export function markSender(vault: Vault, accountId: string, address: string, action: "mark-done" | "reset"): boolean {
  if (!getNewsletterMethods(vault, accountId, address)) return false;
  if (action === "reset") clearUnsubscribe(vault, accountId, address);
  else recordUnsubscribe(vault, accountId, address, { status: "done", method: "manual", detail: "Marked as unsubscribed." });
  // Either way it no longer waits to be sent.
  replanOutbox(accountId);
  return true;
}
