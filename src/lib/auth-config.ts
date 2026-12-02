// Shared by the proxy and route handlers, so it must not import "server-only".
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** Shortest API_KEY accepted; shorter values are ignored so a weak key can't open the API. */
export const MIN_API_KEY_LENGTH = 32;

/** The API key from API_KEY, if one of at least MIN_API_KEY_LENGTH characters is set. */
export function apiKey(): string | undefined {
  const key = process.env.API_KEY;
  return key && key.length >= MIN_API_KEY_LENGTH ? key : undefined;
}

/** True when an `Authorization: Bearer <key>` header matches API_KEY (constant-time). */
export function isValidApiKey(authorization: string | null): boolean {
  const expected = apiKey();
  const given = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!expected || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export interface SessionData {
  /** Single-user mode: set once the ADMIN_PASSWORD has been entered on /unlock */
  admin?: boolean;
  /** Accounts mode: the signed-in user, the session version they signed in with, their data key (base64), and the session's own id */
  uid?: string;
  v?: number;
  k?: string;
  s?: string;
}

/** With HTTPS, accounts mode uses the __Host- prefix: other sites on the same domain can't set that cookie. */
export function sessionCookie(): string {
  return accountsEnabled() && cookieSecure() ? "__Host-byeletter_session" : "byeletter_session";
}

export const SESSION_TTL_SECONDS = 60 * 60 * 8;

export function adminPassword(): string | undefined {
  return process.env.ADMIN_PASSWORD || undefined;
}

let fallbackSecret: string | undefined;

/**
 * Key for the encrypted session cookie. SESSION_SECRET is preferred; otherwise
 * it is derived from ADMIN_PASSWORD so the proxy and route handlers (which may
 * be separate module instances) always agree on it.
 */
export function sessionPassword(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;

  const admin = adminPassword();
  if (admin) return createHash("sha256").update(`byeletter-session:${admin}`).digest("hex");

  // No admin password means nobody can unlock the app, so sessions never matter.
  fallbackSecret ??= randomBytes(32).toString("hex");
  return fallbackSecret;
}

/** Origin of APP_URL, e.g. https://byeletter.example.com, or null if it isn't a valid http(s) URL. */
export function appOrigin(): string | null {
  const appUrl = process.env.APP_URL?.trim();
  if (!appUrl || !URL.canParse(appUrl)) return null;
  const { origin, protocol } = new URL(appUrl);
  return protocol === "https:" || protocol === "http:" ? origin : null;
}

/** Passwords and keys must not cross a network in the clear, so only this machine may do without HTTPS. */
function secureOrigin(): boolean {
  const origin = appOrigin();
  return Boolean(origin && (origin.startsWith("https:") || new URL(origin).hostname === "localhost"));
}

export type Mode = "accounts" | "single" | "auto";

/** BYELETTER_MODE, or null if it is set to something else. Unset means "auto". */
export function configuredMode(): Mode | null {
  const value = (process.env.BYELETTER_MODE ?? "").trim().toLowerCase() || "auto";
  return value === "accounts" || value === "single" || value === "auto" ? value : null;
}

/** What accounts mode is missing, in words an operator can act on. Empty when it can run. */
function accountsMissing(): string[] {
  const missing: string[] = [];
  if (!process.env.RESEND_API_KEY?.trim()) missing.push("RESEND_API_KEY is not set");
  if (!process.env.MAIL_FROM?.trim()) missing.push("MAIL_FROM is not set");
  if (!appOrigin()) missing.push("APP_URL is not set to a valid http(s) address");
  else if (!secureOrigin()) missing.push("APP_URL must use https (http is only allowed for localhost)");
  if ((process.env.SESSION_SECRET?.length ?? 0) < 32) missing.push("SESSION_SECRET must be at least 32 characters");
  return missing;
}

/** Reasons the server must not start with this configuration. Empty when it can. */
export function startupProblems(): string[] {
  const mode = configuredMode();
  if (!mode) return [`BYELETTER_MODE must be "accounts", "single" or "auto", not "${process.env.BYELETTER_MODE}"`];
  return mode === "accounts" ? accountsMissing().map((m) => `BYELETTER_MODE=accounts, but ${m}`) : [];
}

/**
 * Accounts mode: people sign up with their email and get their own encrypted data. It needs
 * RESEND_API_KEY, MAIL_FROM, an https APP_URL and a SESSION_SECRET of 32+ characters.
 *
 * BYELETTER_MODE picks the mode. "accounts" never falls back to single-user mode: the server
 * refuses to start (see instrumentation.ts), and this throws rather than answering false.
 * "single" is single-user mode behind ADMIN_PASSWORD whatever else is set. "auto" (the default)
 * uses accounts mode when everything it needs is set, and single-user mode otherwise.
 */
export function accountsEnabled(): boolean {
  const mode = configuredMode();
  if (mode === "single") return false;
  const problems = startupProblems();
  if (problems.length) throw new Error(`Byeletter is misconfigured: ${problems.join("; ")}`);
  return mode === "accounts" || accountsMissing().length === 0;
}

export function cookieSecure(): boolean {
  // Accounts mode is only used on APP_URL, so its scheme decides.
  if (accountsEnabled()) return appOrigin()!.startsWith("https:");
  if (process.env.COOKIE_SECURE) return process.env.COOKIE_SECURE === "true";
  return process.env.NODE_ENV === "production";
}
