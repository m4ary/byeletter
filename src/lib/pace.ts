import "server-only";
import type { Vault } from "./crypto";
import { db } from "./db";
import { nextSlot, prune, type Pace, type PauseReason } from "./send-pace";

/** Mailboxes with unsubscribe emails waiting, and the key to send them, while it is held. */
export interface Sender {
  vault: Vault;
  timer?: NodeJS.Timeout;
  running: boolean;
}

// Kept on globalThis because route bundles don't share module state.
const g = globalThis as unknown as { byeletterOutbox?: Map<string, Sender> };
export const senders: Map<string, Sender> = (g.byeletterOutbox ??= new Map());

export function readPace(accountId: string, now = Date.now()): Pace {
  const row = db().prepare("SELECT sends, paused_until, reason FROM send_pace WHERE account_id = ?").get(accountId);
  if (!row) return { sends: [], pausedUntil: null, reason: null };
  let sends: number[] = [];
  try {
    const parsed = JSON.parse(String(row.sends));
    if (Array.isArray(parsed)) sends = parsed.filter((t): t is number => typeof t === "number");
  } catch {
    // unreadable: start over
  }
  const pausedUntil = typeof row.paused_until === "number" && row.paused_until > now ? row.paused_until : null;
  return { sends: prune(sends, now), pausedUntil, reason: pausedUntil ? ((row.reason as PauseReason | null) ?? null) : null };
}

function writePace(accountId: string, pace: Pace) {
  if (pace.sends.length === 0 && !pace.pausedUntil) {
    db().prepare("DELETE FROM send_pace WHERE account_id = ?").run(accountId);
    return;
  }
  db()
    .prepare("INSERT OR REPLACE INTO send_pace (account_id, sends, paused_until, reason) VALUES (?, ?, ?, ?)")
    .run(accountId, JSON.stringify(pace.sends), pace.pausedUntil, pace.pausedUntil ? pace.reason : null);
}

/**
 * Take the next sending slot if it is free now. Reading and writing happen without awaiting in
 * between, so two requests can't take the same slot.
 */
export function reserveSlot(accountId: string, now = Date.now()): boolean {
  const pace = readPace(accountId, now);
  if (nextSlot(pace, now) > now) return false;
  writePace(accountId, { ...pace, sends: [...pace.sends, now] });
  return true;
}

export function pauseSending(accountId: string, reason: PauseReason, ms: number, now = Date.now()) {
  writePace(accountId, { ...readPace(accountId, now), pausedUntil: now + ms, reason });
}

export function unpauseSending(accountId: string) {
  writePace(accountId, { ...readPace(accountId), pausedUntil: null, reason: null });
}

export function forgetPace(accountId: string) {
  const sender = senders.get(accountId);
  if (sender) clearTimeout(sender.timer);
  senders.delete(accountId);
  db().prepare("DELETE FROM send_pace WHERE account_id = ?").run(accountId);
}
