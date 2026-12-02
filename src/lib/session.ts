import "server-only";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { getIronSession } from "iron-session";
import {
  accountsEnabled,
  adminPassword,
  cookieSecure,
  isValidApiKey,
  sessionPassword,
  sessionCookie,
  SESSION_TTL_SECONDS,
  type SessionData,
} from "./auth-config";
import { NextResponse } from "next/server";
import { ownerVault, type Vault } from "./crypto";
import { migrateLegacy } from "./store";
import { endSession, sessionEnded, userVersion, type SignedIn } from "./users";

export type { SessionData };

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    password: sessionPassword(),
    cookieName: sessionCookie(),
    ttl: SESSION_TTL_SECONDS,
    cookieOptions: {
      httpOnly: true,
      sameSite: "strict",
      secure: cookieSecure(),
      path: "/",
    },
  });
}

/** Single-user mode only. */
export async function isAdmin(): Promise<boolean> {
  return !accountsEnabled() && Boolean((await getSession()).admin);
}

export async function startSession({ vault, version }: SignedIn) {
  const session = await getSession();
  delete session.admin;
  session.uid = vault.uid;
  session.v = version;
  session.k = vault.key.toString("base64");
  session.s = randomUUID();
  await session.save();
}

/** Sign this browser out, in a way that a copy of its cookie can't undo. */
export async function stopSession() {
  const session = await getSession();
  if (accountsEnabled() && session.s) endSession(session.s, SESSION_TTL_SECONDS);
  session.destroy();
}

let migrated = false;

/** The single user's vault, after moving in anything saved by an older version. */
function openOwnerVault(): Vault {
  if (!migrated) {
    migrateLegacy();
    migrated = true;
  }
  return ownerVault();
}

/** A vault for a session that is still valid: its user exists and hasn't ended their sessions since. */
export function vaultFromSession(session: Pick<SessionData, "uid" | "v" | "k" | "s">): Vault | null {
  if (!accountsEnabled() || !session.uid || !session.k || !session.v || !session.s) return null;
  if (userVersion(session.uid) !== session.v || sessionEnded(session.s)) return null;
  return { uid: session.uid, key: Buffer.from(session.k, "base64") };
}

/** The signed-in user's vault (accounts mode), or the single user's once unlocked. Null otherwise. */
export async function currentVault(): Promise<Vault | null> {
  const session = await getSession();
  if (accountsEnabled()) return vaultFromSession(session);
  return session.admin ? openOwnerVault() : null;
}

/**
 * For route handlers: the vault this request may use, or the 401 response to return. Single-user
 * mode also accepts `Authorization: Bearer <API_KEY>`; in accounts mode a server-wide key couldn't
 * open anyone's data.
 */
export async function requireVault(): Promise<Vault | NextResponse> {
  const authorization = (await headers()).get("authorization");
  if (authorization) {
    return !accountsEnabled() && isValidApiKey(authorization)
      ? openOwnerVault()
      : NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }
  return (
    (await currentVault()) ??
    NextResponse.json({ error: accountsEnabled() ? "Signed out" : "Locked" }, { status: 401 })
  );
}

export function checkAdminPassword(candidate: string): boolean {
  const expected = adminPassword();
  if (!expected) return false;
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
