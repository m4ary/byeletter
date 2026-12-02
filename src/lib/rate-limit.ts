import "server-only";
import { createHash } from "node:crypto";

interface Entry {
  count: number;
  resetAt: number;
}

// Kept on globalThis because route bundles don't share module state.
const g = globalThis as unknown as { byeletterLimits?: Map<string, Entry> };
const entries = (g.byeletterLimits ??= new Map());
let sweepAt = 0;

/** Count one use of `bucket`. False when it already had `max` uses in the current window. */
export function take(bucket: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (now >= sweepAt) {
    for (const [key, e] of entries) if (e.resetAt <= now) entries.delete(key);
    sweepAt = now + 60_000;
  }
  const entry = entries.get(bucket);
  if (entry && entry.resetAt > now) {
    if (entry.count >= max) return false;
    entry.count++;
    return true;
  }
  entries.set(bucket, { count: 1, resetAt: now + windowMs });
  return true;
}

/** Take back one use, e.g. after a correct password. Earlier uses still count. */
export function refund(bucket: string) {
  const entry = entries.get(bucket);
  if (entry && entry.count > 0) entry.count--;
}

/**
 * A bucket name for something visitors can invent endlessly (addresses, IPs). There are 65,536 per
 * prefix, so they can't fill memory; two different values rarely share one.
 */
export function bin(prefix: string, value: string): string {
  return `${prefix}:${createHash("sha256").update(value).digest("hex").slice(0, 4)}`;
}
