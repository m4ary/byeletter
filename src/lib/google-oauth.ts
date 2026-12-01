import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { MailAccount } from "./types";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
/** The only Google scope that allows IMAP and SMTP. */
const MAIL_SCOPE = "https://mail.google.com/";
const SCOPES = `openid email ${MAIL_SCOPE}`;
const TIMEOUT_MS = 20_000;

export const GOOGLE_CALLBACK_PATH = "/api/oauth/google/callback";

/** A Google sign-in problem whose message is already fit to show to the user. */
export class GoogleAuthError extends Error {
  constructor(
    message: string,
    /** OAuth error code from Google, when there is one */
    readonly code?: string,
  ) {
    super(message);
  }
}

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  /** Origin users open Byeletter on, e.g. https://byeletter.example.com */
  origin: string;
  redirectUri: string;
}

/** Google sign-in settings, or null unless GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and APP_URL are all set. */
export function googleConfig(): GoogleConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const appUrl = process.env.APP_URL?.trim();
  if (!clientId || !clientSecret || !appUrl || !URL.canParse(appUrl)) return null;
  const { origin, protocol } = new URL(appUrl);
  if (protocol !== "https:" && protocol !== "http:") return null;
  return { clientId, clientSecret, origin, redirectUri: origin + GOOGLE_CALLBACK_PATH };
}

function requireConfig(): GoogleConfig {
  const config = googleConfig();
  if (!config) {
    throw new GoogleAuthError(
      "Google sign-in is not set up. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and APP_URL on the server.",
    );
  }
  return config;
}

/** Where to send the browser, plus the values the callback needs to finish this sign-in. */
export function beginGoogleSignIn(loginHint?: string): { url: string; state: string; verifier: string } {
  const config = requireConfig();
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: SCOPES,
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    // Both are needed to get a refresh token every time, including when reconnecting.
    access_type: "offline",
    prompt: "consent",
    ...(loginHint && { login_hint: loginHint }),
  }).toString();
  return { url: url.toString(), state, verifier };
}

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
  id_token?: string;
  error?: string;
}

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const { clientId, clientSecret } = requireConfig();
  let data: TokenResponse;
  try {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    data = (await res.json()) as TokenResponse;
  } catch {
    throw new GoogleAuthError("Could not reach Google. Try again in a moment.");
  }
  switch (data.error) {
    case undefined:
      return data;
    case "invalid_grant":
      throw new GoogleAuthError("Google sign-in has expired or was revoked. Reconnect this mailbox with Google.", data.error);
    case "invalid_client":
    case "unauthorized_client":
      throw new GoogleAuthError("Google rejected GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET.");
    case "redirect_uri_mismatch":
      throw new GoogleAuthError("The redirect address is not registered for this Google OAuth client.");
    default:
      throw new GoogleAuthError(`Google sign-in failed (${data.error}).`);
  }
}

/**
 * The ID token comes straight from Google's token endpoint over TLS, so per OpenID Connect
 * its signature doesn't need checking; the claims still do.
 */
function emailFromIdToken(idToken: string | undefined, clientId: string): string {
  let claims: { iss?: string; aud?: string; exp?: number; email?: string; email_verified?: boolean } = {};
  try {
    claims = JSON.parse(Buffer.from((idToken ?? "").split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    // rejected below
  }
  const issuerOk = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  const current = typeof claims.exp === "number" && claims.exp * 1000 > Date.now();
  if (!issuerOk || !current || claims.aud !== clientId || !claims.email || claims.email_verified !== true) {
    throw new GoogleAuthError("Google did not return a valid email address.");
  }
  return claims.email;
}

/** Swap the code from the callback for the mailbox address and a long-lived refresh token. */
export async function finishGoogleSignIn(
  code: string,
  verifier: string,
): Promise<{ email: string; refreshToken: string }> {
  const config = requireConfig();
  const data = await tokenRequest({
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: config.redirectUri,
  }).catch((err: GoogleAuthError) => {
    // Here an invalid grant means a stale or reused code, not a revoked mailbox.
    throw err.code === "invalid_grant"
      ? new GoogleAuthError("This sign-in has expired. Start again from Byeletter.")
      : err;
  });
  // Google lets people untick individual permissions on the consent screen.
  if (!data.scope?.split(" ").includes(MAIL_SCOPE)) {
    throw new GoogleAuthError("Byeletter was not given access to Gmail. Sign in again and tick the Gmail permission.");
  }
  const email = emailFromIdToken(data.id_token, config.clientId);
  if (!data.refresh_token) throw new GoogleAuthError("Google did not return a refresh token. Sign in again.");
  return { email, refreshToken: data.refresh_token };
}

interface CachedToken {
  token: string;
  expiresAt: number;
}

// Access tokens last about an hour and only ever live in memory. Kept on globalThis because
// route bundles don't share module state.
const g = globalThis as unknown as { byeletterGoogleTokens?: Map<string, CachedToken> };
const tokens = (g.byeletterGoogleTokens ??= new Map());

const cacheKey = (refreshToken: string) => createHash("sha256").update(refreshToken).digest("hex");

/** A current access token for an account added with Google; undefined for password accounts. */
export async function accessTokenFor(
  account: MailAccount,
): Promise<{ token: string; fromCache: boolean } | undefined> {
  if (!account.oauth) return undefined;
  const { refreshToken } = account.oauth;
  const key = cacheKey(refreshToken);
  const cached = tokens.get(key);
  if (cached && cached.expiresAt > Date.now()) return { token: cached.token, fromCache: true };

  tokens.delete(key);
  const data = await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
  if (!data.access_token) throw new GoogleAuthError("Google did not return an access token.");
  // Renew a minute early so a token never expires mid-login.
  tokens.set(key, { token: data.access_token, expiresAt: Date.now() + ((data.expires_in ?? 3600) - 60) * 1000 });
  return { token: data.access_token, fromCache: false };
}

export function forgetAccessToken(account: MailAccount) {
  if (account.oauth) tokens.delete(cacheKey(account.oauth.refreshToken));
}
