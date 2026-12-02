import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { cookieSecure } from "./auth-config";
import { sealPassword } from "./crypto";
import type { OAuthProvider } from "./types";

const COOKIE = "byeletter_oauth";
const COOKIE_PATH = "/api/oauth";
const TTL_SECONDS = 10 * 60;

/** One sign-in with a mail provider in progress, from the click to the callback. */
export interface OAuthFlow {
  provider: OAuthProvider;
  state: string;
  verifier: string;
  label?: string;
  /** Set when reconnecting an existing mailbox instead of adding one */
  accountId?: string;
  /** Accounts mode: the session that started it (see SessionData) */
  uid?: string;
  v?: number;
  k?: string;
  s?: string;
}

/**
 * The session cookie is SameSite=Strict, so browsers withhold it when the provider redirects back.
 * This short-lived, encrypted Lax cookie is sent, and only exists if a signed-in user started the
 * sign-in in this browser, so it authorises the callback.
 */
export async function saveFlow(flow: OAuthFlow) {
  const sealed = await sealData(flow, { password: sealPassword("oauth-flow"), ttl: TTL_SECONDS });
  (await cookies()).set(COOKIE, sealed, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: COOKIE_PATH,
    maxAge: TTL_SECONDS,
  });
}

/** Read and clear the sign-in in progress. Null unless it exists and `state` and `provider` belong to it. */
export async function takeFlow(provider: OAuthProvider, state: string | null): Promise<OAuthFlow | null> {
  const jar = await cookies();
  const sealed = jar.get(COOKIE)?.value;
  if (!sealed || !state) return null;
  const flow = await unsealData<Partial<OAuthFlow>>(sealed, {
    password: sealPassword("oauth-flow"),
    ttl: TTL_SECONDS,
  }).catch(() => null);
  if (!flow?.state || !flow.verifier || flow.provider !== provider) return null;
  const a = Buffer.from(flow.state);
  const b = Buffer.from(state);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  jar.set(COOKIE, "", { path: COOKIE_PATH, maxAge: 0 });
  return flow as OAuthFlow;
}

export async function clearFlow() {
  (await cookies()).set(COOKIE, "", { path: COOKIE_PATH, maxAge: 0 });
}
