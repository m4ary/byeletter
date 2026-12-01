import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { cookieSecure, sessionPassword } from "./auth-config";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const COOKIE = "byeletter_device";
const COOKIE_PATH = "/api/unlock";
const TTL_SECONDS = 180 * 24 * 60 * 60;
const STRANGERS = "strangers";

/** Wrong guesses per bucket. Buckets are STRANGERS or a device id, so visitors can't create new ones. */
const failures = new Map<string, { count: number; since: number }>();

/**
 * Which limit applies to this browser. Client addresses aren't used: forwarding headers can be
 * forged, and without them everyone behind a proxy looks the same. Instead all unknown browsers
 * share one limit, and a browser that has unlocked before has its own, so someone guessing
 * passwords can't lock the owner out.
 */
export async function unlockBucket(): Promise<string> {
  const sealed = (await cookies()).get(COOKIE)?.value;
  if (!sealed) return STRANGERS;
  const data = await unsealData<{ device?: string }>(sealed, { password: sessionPassword(), ttl: TTL_SECONDS }).catch(
    () => ({ device: undefined }),
  );
  return data.device ? `device:${data.device}` : STRANGERS;
}

/**
 * Count an attempt before its password is checked, so parallel requests can't slip past the
 * limit. False when the limit is reached.
 */
export function takeAttempt(bucket: string): boolean {
  const now = Date.now();
  const entry = failures.get(bucket);
  if (!entry || now - entry.since >= WINDOW_MS) {
    failures.set(bucket, { count: 1, since: now });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) return false;
  entry.count++;
  return true;
}

/** Take back the attempt of a correct password. Earlier wrong guesses still count. */
export function refundAttempt(bucket: string) {
  const entry = failures.get(bucket);
  if (entry && entry.count > 0) entry.count--;
}

/** Give a browser that just unlocked its own limit from now on. */
export async function rememberDevice(bucket: string) {
  const device = bucket === STRANGERS ? randomUUID() : bucket.slice("device:".length);
  const sealed = await sealData({ device }, { password: sessionPassword(), ttl: TTL_SECONDS });
  (await cookies()).set(COOKIE, sealed, {
    httpOnly: true,
    sameSite: "strict",
    secure: cookieSecure(),
    path: COOKIE_PATH,
    maxAge: TTL_SECONDS,
  });
}
