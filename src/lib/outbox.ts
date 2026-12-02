import "server-only";
import type { Vault } from "./crypto";
import { Gate } from "./limits";
import { count } from "./metrics";
import { forgetPace, pauseSending, readPace, reserveSlot, senders, unpauseSending } from "./pace";
import {
  BLOCKED_PAUSE_MS,
  HOUR_MS,
  MAX_ATTEMPTS,
  nextSlot,
  RETRY_PAUSE_MS,
  schedule,
  SEND_GAP_MS,
  SENDS_PER_DAY,
  SENDS_PER_HOUR,
} from "./send-pace";
import {
  accountIds,
  clearQueued,
  getAccount,
  getNewsletterMethods,
  queuedOf,
  recordUnsubscribe,
  saveRefreshToken,
  updateQueued,
} from "./store";
import type { MailAccount, UnsubscribeMethods, UnsubscribeOutcome } from "./types";
import { manualOutcome, SendFailure, sendUnsubscribeEmail } from "./unsubscribe";

/**
 * Unsubscribe emails go out one at a time per mailbox, spaced out (see send-pace.ts), because a
 * burst of short emails to strangers is what spam looks like and gets the mailbox blocked.
 *
 * What waits is kept in the user's encrypted unsubscribe box ("queued"). To send, the server needs
 * the user's key, so it keeps it in memory only while the next email is due within the hour; after
 * that, or after a restart, sending goes on when the user next opens Byeletter.
 */
const HOLD_KEY_MS = HOUR_MS;

/** Unsubscribing makes the server contact others; this bounds how much at once. */
const g = globalThis as unknown as { byeletterSending?: Gate };
export const sending = (g.byeletterSending ??= new Gate(20, 200));

export const PACE_NOTE = `Byeletter sends at most one unsubscribe email a minute from a mailbox, ${SENDS_PER_HOUR} an hour and ${SENDS_PER_DAY} a day, so the mail provider doesn't take it for spam.`;

const QUEUED_DETAIL = `Waiting to send the unsubscribe email. ${PACE_NOTE}`;

function pausedDetail(problem: "blocked" | "login" | "busy", message: string): string {
  if (problem === "blocked") {
    return `Paused: your mail provider stopped this mailbox from sending (${message}). Sign in to your mail in a browser and follow any steps it shows to unblock sending, then press Resume. Otherwise Byeletter tries again in a day.`;
  }
  if (problem === "login") {
    return `Paused: Byeletter couldn't sign in to send (${message}). Reconnect the mailbox, then press Resume.`;
  }
  return `Waiting: the mail server couldn't send right now (${message}). Byeletter tries again in 15 minutes.`;
}

const PAUSE_MS = { blocked: BLOCKED_PAUSE_MS, login: BLOCKED_PAUSE_MS, busy: RETRY_PAUSE_MS } as const;

interface Delivery {
  outcome: UnsubscribeOutcome;
  /** Set when the mailbox couldn't send, so the email stays waiting */
  paused?: { problem: "blocked" | "login" | "busy"; detail: string };
}

/** Send one unsubscribe email now. The caller has taken the sending slot. */
async function deliver(
  vault: Vault,
  accountId: string,
  account: MailAccount,
  methods: UnsubscribeMethods,
  errors: string[],
): Promise<Delivery | null> {
  const result = await sending.run(async (): Promise<Delivery> => {
    try {
      const save = (a: MailAccount, replaces: string) => saveRefreshToken(vault, accountId, a, replaces);
      // When every address of this sender fails, this falls back to a link, with the earlier errors too.
      return { outcome: await sendUnsubscribeEmail(account, methods, save, errors) };
    } catch (err) {
      const f = err instanceof SendFailure ? err : new SendFailure((err as Error).message, "busy");
      if (f.problem === "sender") return { outcome: manualOutcome(methods, [...errors, `Email: ${f.message}`]) };
      pauseSending(accountId, f.problem, PAUSE_MS[f.problem]);
      if (f.problem !== "busy") count("unsubscribe:paused");
      const detail = pausedDetail(f.problem, f.message);
      return { outcome: { status: "queued", detail, sendAt: null }, paused: { problem: f.problem, detail } };
    }
  });
  return result;
}

/**
 * Unsubscribe by email: send now if the mailbox may send and nothing is waiting ahead, otherwise
 * join the queue. Null when the server is too busy to take it.
 */
export async function emailUnsubscribe(
  vault: Vault,
  accountId: string,
  address: string,
  account: MailAccount,
  methods: UnsubscribeMethods,
  errors: string[],
): Promise<UnsubscribeOutcome | null> {
  const ahead = queuedOf(vault, accountId).filter((q) => q.address !== address).length;
  if (ahead === 0 && reserveSlot(accountId)) {
    const delivery = await deliver(vault, accountId, account, methods, errors);
    if (!delivery) return null;
    recordUnsubscribe(vault, accountId, address, delivery.outcome);
    if (delivery.paused) start(vault, accountId);
    else count(`unsubscribe:${delivery.outcome.status}`);
    return delivery.outcome;
  }
  const pace = readPace(accountId);
  const detail =
    pace.reason && pace.reason !== "busy"
      ? pausedDetail(pace.reason, pace.reason === "blocked" ? "it refused the last one" : "the last try failed")
      : QUEUED_DETAIL;
  const outcome: UnsubscribeOutcome = { status: "queued", detail, sendAt: null };
  recordUnsubscribe(vault, accountId, address, outcome);
  count("unsubscribe:queued");
  start(vault, accountId);
  // Where it ended up in line, for the reply.
  const queued = queuedOf(vault, accountId);
  const position = queued.findIndex((q) => q.address === address);
  return { ...outcome, sendAt: new Date(estimate(accountId, position)).toISOString() };
}

/** When the email at this place in line is expected to go out. */
function estimate(accountId: string, position: number): number {
  const now = Date.now();
  return schedule(readPace(accountId, now), now, Math.max(position, 0) + 1).at(-1)!;
}

/** Keep sending this mailbox's waiting emails, holding the key while the next one is due soon. */
function start(vault: Vault, accountId: string) {
  const current = senders.get(accountId);
  if (current) {
    // The key may have changed (password reset), so keep the newest.
    current.vault = vault;
  } else {
    senders.set(accountId, { vault, running: false });
  }
  plan(accountId);
}

/** Decide when this mailbox sends next, or let go of its key. */
export function plan(accountId: string) {
  const sender = senders.get(accountId);
  if (!sender || sender.running) return;
  clearTimeout(sender.timer);
  sender.timer = undefined;
  if (queuedOf(sender.vault, accountId).length === 0) {
    senders.delete(accountId);
    return;
  }
  const now = Date.now();
  const at = nextSlot(readPace(accountId, now), now);
  if (at - now > HOLD_KEY_MS) {
    // Let go of the key; the next visit picks this up again.
    senders.delete(accountId);
    return;
  }
  sender.timer = setTimeout(() => void tick(accountId), Math.max(at - now, 0) + 50);
  sender.timer.unref?.();
}

async function tick(accountId: string) {
  const sender = senders.get(accountId);
  if (!sender || sender.running) return;
  sender.running = true;
  try {
    const { vault } = sender;
    const [next] = queuedOf(vault, accountId);
    if (!next || !reserveSlot(accountId)) return;
    const account = getAccount(vault, accountId);
    const methods = getNewsletterMethods(vault, accountId, next.address);
    if (!account || !methods) {
      updateQueued(vault, accountId, next.address, {
        outcome: { status: "failed", detail: "The newsletter or mailbox is gone, so nothing was sent." },
      });
      return;
    }
    const delivery = await deliver(vault, accountId, account, methods, []);
    if (!delivery) {
      // Server busy: try this one again in a minute.
      pauseSending(accountId, "busy", SEND_GAP_MS);
      return;
    }
    if (delivery.paused) {
      const attempts = next.attempts + (delivery.paused.problem === "busy" ? 1 : 0);
      if (attempts >= MAX_ATTEMPTS) {
        const outcome = manualOutcome(methods, [delivery.paused.detail.replace(/ (Otherwise )?Byeletter tries again.*$/, "")]);
        if (updateQueued(vault, accountId, next.address, { outcome })) count(`unsubscribe:${outcome.status}`);
        unpauseSending(accountId);
      } else {
        updateQueued(vault, accountId, next.address, { detail: delivery.paused.detail, attempts });
      }
      return;
    }
    const { outcome } = delivery;
    if (outcome.status !== "queued" && updateQueued(vault, accountId, next.address, { outcome })) {
      count(`unsubscribe:${outcome.status}`);
    }
  } catch (err) {
    console.error("Sending an unsubscribe email failed:", (err as Error).message);
    pauseSending(accountId, "busy", RETRY_PAUSE_MS);
  } finally {
    sender.running = false;
    plan(accountId);
  }
}

/** Pick up waiting emails after a restart, or after the server let go of the key. */
export function resumeSends(vault: Vault) {
  for (const accountId of accountIds(vault.uid)) {
    if (senders.has(accountId)) {
      senders.get(accountId)!.vault = vault;
      continue;
    }
    if (queuedOf(vault, accountId).length > 0) start(vault, accountId);
  }
}

/** The user unblocked their mailbox: try the next waiting email, after the usual gap. */
export function resumeNow(vault: Vault, accountId: string) {
  unpauseSending(accountId);
  start(vault, accountId);
}

/** Give up every waiting email of a mailbox. Returns how many there were. */
export function cancelQueued(vault: Vault, accountId: string): number {
  const n = clearQueued(vault, accountId);
  plan(accountId);
  return n;
}

export function forgetOutbox(accountId: string) {
  forgetPace(accountId);
}

/**
 * Let go of a user's key, e.g. when it changes; their waiting emails stay and go on at their next
 * visit. With `erase`, the user is being deleted, so their sending history goes too.
 */
export function forgetUserOutbox(uid: string, erase = false) {
  for (const accountId of accountIds(uid)) {
    if (erase) {
      forgetPace(accountId);
      continue;
    }
    const sender = senders.get(accountId);
    if (sender) clearTimeout(sender.timer);
    senders.delete(accountId);
  }
}
