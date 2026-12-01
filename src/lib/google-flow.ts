import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { cookieSecure, sessionPassword } from "./auth-config";

const COOKIE = "byeletter_google";
const COOKIE_PATH = "/api/oauth/google";
const TTL_SECONDS = 10 * 60;

/** One Google sign-in in progress, from the "Sign in" click to the callback. */
export interface GoogleFlow {
  state: string;
  verifier: string;
  label?: string;
  /** Set when reconnecting an existing mailbox instead of adding one */
  accountId?: string;
}

/**
 * The session cookie is SameSite=Strict, so browsers withhold it when Google redirects back.
 * This short-lived, encrypted Lax cookie is sent, and only exists if an unlocked user started
 * the sign-in in this browser, so it authorises the callback.
 */
export async function saveFlow(flow: GoogleFlow) {
  const sealed = await sealData(flow, { password: sessionPassword(), ttl: TTL_SECONDS });
  (await cookies()).set(COOKIE, sealed, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: COOKIE_PATH,
    maxAge: TTL_SECONDS,
  });
}

/** Read and clear the sign-in in progress. Null unless it exists and `state` belongs to it. */
export async function takeFlow(state: string | null): Promise<GoogleFlow | null> {
  const jar = await cookies();
  const sealed = jar.get(COOKIE)?.value;
  if (!sealed || !state) return null;
  const flow = await unsealData<Partial<GoogleFlow>>(sealed, { password: sessionPassword(), ttl: TTL_SECONDS }).catch(
    () => null,
  );
  if (!flow?.state || !flow.verifier) return null;
  const a = Buffer.from(flow.state);
  const b = Buffer.from(state);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  jar.set(COOKIE, "", { path: COOKIE_PATH, maxAge: 0 });
  return flow as GoogleFlow;
}
