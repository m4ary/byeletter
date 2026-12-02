import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { cookieSecure } from "./auth-config";
import { sealPassword } from "./crypto";
import { bin, refund, take } from "./rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
/** The admin page has its own cookie, so opening it doesn't make the browser forget a user. */
const COOKIES = { user: "byeletter_device", admin: "byeletter_device_admin" };
type Kind = keyof typeof COOKIES;
const COOKIE_PATH = "/api";
const TTL_SECONDS = 180 * 24 * 60 * 60;

interface Device {
  id: string;
  /** Whose password was entered on this browser: a user id, or the owner in single-user mode */
  who: string;
}

async function currentDevice(kind: Kind): Promise<Partial<Device>> {
  const sealed = (await cookies()).get(COOKIES[kind])?.value;
  if (!sealed) return {};
  return unsealData<Partial<Device>>(sealed, { password: sealPassword("device"), ttl: TTL_SECONDS }).catch(() => ({}));
}

/**
 * Which limit applies when this browser enters a password for `who`. Client addresses aren't used:
 * forwarding headers can be forged, and without them everyone behind a proxy looks the same.
 * Instead all unknown browsers share one limit per account, and a browser where that account's
 * password was entered before has its own, so someone guessing can't lock the owner out.
 */
export async function passwordBucket(who: string, kind: Kind = "user"): Promise<{ bucket: string; known: boolean }> {
  const device = await currentDevice(kind);
  return device.id && device.who === who
    ? { bucket: `password:device:${device.id}:${who}`, known: true }
    : { bucket: `password:strangers:${who}`, known: false };
}

/** Stands in for a user id when an email has no account; there are only so many. */
export const strangerId = (email: string) => bin("unknown", email);

/** Count an attempt before checking it, so parallel requests can't slip past the limit. */
export const takeAttempt = (bucket: string) => take(bucket, MAX_ATTEMPTS, WINDOW_MS);

/** Take back the attempt of a correct password. */
export const refundAttempt = refund;

/** Give a browser where the right password was entered its own limit from now on. */
export async function rememberDevice(who: string, kind: Kind = "user") {
  const known = await currentDevice(kind);
  const device: Device = { id: known.who === who && known.id ? known.id : randomUUID(), who };
  (await cookies()).set(COOKIES[kind], await sealData(device, { password: sealPassword("device"), ttl: TTL_SECONDS }), {
    httpOnly: true,
    sameSite: "strict",
    secure: cookieSecure(),
    path: COOKIE_PATH,
    maxAge: TTL_SECONDS,
  });
}
