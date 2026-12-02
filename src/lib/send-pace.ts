/**
 * How fast Byeletter sends unsubscribe emails from one mailbox. Mail providers block an account
 * that suddenly mails dozens of strangers, which is what a batch of unsubscribe emails looks like.
 * Pure functions, so they can be tested without a server.
 */

/** Wait at least this long between two unsubscribe emails from the same mailbox. */
export const SEND_GAP_MS = 60_000;
export const SENDS_PER_HOUR = 20;
export const SENDS_PER_DAY = 50;
export const HOUR_MS = 60 * 60_000;
export const DAY_MS = 24 * HOUR_MS;

/** After the provider refuses to send for this mailbox, wait this long before trying again. */
export const BLOCKED_PAUSE_MS = DAY_MS;
/** After a temporary failure (server busy, connection lost), wait this long. */
export const RETRY_PAUSE_MS = 15 * 60_000;
/** Temporary failures for one sender before it is given up. */
export const MAX_ATTEMPTS = 3;

export type PauseReason = "blocked" | "login" | "busy";

export interface Pace {
  /** When emails were sent (or tried), oldest first, within the last day */
  sends: number[];
  pausedUntil: number | null;
  reason: PauseReason | null;
}

export function prune(sends: number[], now: number): number[] {
  return sends.filter((t) => t > now - DAY_MS && t <= now + DAY_MS).sort((a, b) => a - b);
}

/** Earliest time the next email may go out. */
export function nextSlot({ sends, pausedUntil }: Pick<Pace, "sends" | "pausedUntil">, now: number): number {
  let t = Math.max(now, pausedUntil ?? 0);
  const n = sends.length;
  if (n > 0) t = Math.max(t, sends[n - 1] + SEND_GAP_MS);
  if (n >= SENDS_PER_HOUR) t = Math.max(t, sends[n - SENDS_PER_HOUR] + HOUR_MS);
  if (n >= SENDS_PER_DAY) t = Math.max(t, sends[n - SENDS_PER_DAY] + DAY_MS);
  return t;
}

/** When each of the next `count` emails is expected to go out. */
export function schedule(pace: Pick<Pace, "sends" | "pausedUntil">, now: number, count: number): number[] {
  const sends = [...pace.sends];
  const times: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = nextSlot({ sends, pausedUntil: pace.pausedUntil }, now);
    times.push(t);
    sends.push(t);
  }
  return times;
}

export type SendProblem =
  /** The provider refuses to send anything from this mailbox for now */
  | "blocked"
  /** The mailbox's login no longer works */
  | "login"
  /** Worth trying again later */
  | "busy"
  /** Only this unsubscribe address failed */
  | "sender";

interface MailError {
  message?: string;
  code?: string;
  responseCode?: number;
  response?: string;
  /** Set by Byeletter on errors that already know what they mean */
  problem?: SendProblem;
}

const BLOCKED =
  /outboundspam|submissionblocked|spam|abuse|suspend|blocked|banned|unusual activity|sending limit|limit exceeded|quota|too many (messages|recipients|emails)|rate limit|5\.7\.(501|511|705|708|750)|4\.7\.28/i;
const RECIPIENT = /5\.1\.\d|user unknown|no such user|does not exist|unknown recipient|invalid recipient|bad recipient/i;

/** What a failed send means for the rest of the queue. */
export function classify(err: unknown): SendProblem {
  const e = (err ?? {}) as MailError;
  if (e.problem) return e.problem;
  const text = `${e.response ?? ""} ${e.message ?? ""}`;
  if (e.code === "EAUTH" || /^Saved credentials|sign in again|reconnect/i.test(e.message ?? "")) return "login";
  if (BLOCKED.test(text) && !RECIPIENT.test(text)) return "blocked";
  if (e.responseCode && e.responseCode >= 400 && e.responseCode < 500) return "busy";
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNRESET", "ECONNREFUSED"].includes(e.code ?? "")) return "busy";
  if (/took too long|try again later|temporar|timed? ?out|busy/i.test(text)) return "busy";
  return "sender";
}
