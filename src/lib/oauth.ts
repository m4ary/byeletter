import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { appOrigin } from "./auth-config";
import { getProvider, type Provider } from "./providers";
import type { MailAccount, OAuthProvider } from "./types";

const TIMEOUT_MS = 20_000;

/** A sign-in problem whose message is already fit to show to the user. */
export class OAuthError extends Error {
  constructor(
    message: string,
    /** OAuth error code from the provider, when there is one */
    readonly code?: string,
  ) {
    super(message);
  }
}

interface Claims {
  iss?: string;
  aud?: string;
  exp?: number;
  email?: string;
  email_verified?: boolean;
  preferred_username?: string;
  tid?: string;
}

interface Definition {
  name: string;
  presetId: string;
  authUrl: () => string;
  tokenUrl: () => string;
  scopes: string[];
  /** The scope the app can't work without; people can refuse it on some consent screens */
  mailScope: string;
  /** Scopes to send when renewing; only Microsoft wants them */
  refreshScopes?: (account: MailAccount) => string[];
  authParams: Record<string, string>;
  issuerOk: (claims: Claims) => boolean;
  /** Mailbox address and IMAP username, if the claims identify one */
  mailbox: (claims: Claims) => string | undefined;
  /** How the mailbox is read once signed in */
  mailboxAccess: (preset: Provider) => Pick<MailAccount, "protocol" | "incoming" | "smtp">;
  refused: string;
}

// Directory Microsoft uses for personal accounts (outlook.com, hotmail.com, live.com).
const MICROSOFT_PERSONAL = "9188040d-6c67-4c5b-b112-36a304b66dad";

const GRAPH_SCOPES = ["https://graph.microsoft.com/Mail.Read", "https://graph.microsoft.com/Mail.Send"];
// outlook.office.com (not office365.com) also covers personal accounts.
const OUTLOOK_IMAP_SCOPES = [
  "https://outlook.office.com/IMAP.AccessAsUser.All",
  "https://outlook.office.com/SMTP.Send",
];

function microsoftUrl(endpoint: string) {
  const tenant = process.env.MICROSOFT_TENANT?.trim() || "common";
  return `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/${endpoint}`;
}

const DEFINITIONS: Record<OAuthProvider, Definition> = {
  google: {
    name: "Google",
    presetId: "gmail",
    authUrl: () => "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: () => "https://oauth2.googleapis.com/token",
    // The last one is the only Google scope that allows IMAP and SMTP.
    scopes: ["openid", "email", "https://mail.google.com/"],
    mailScope: "https://mail.google.com/",
    // Both are needed to get a refresh token every time, including when reconnecting.
    authParams: { access_type: "offline", prompt: "consent" },
    issuerOk: (c) => c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com",
    mailbox: (c) => (c.email_verified === true ? c.email : undefined),
    mailboxAccess: (preset) => ({ protocol: "imap", incoming: preset.imap!, smtp: preset.smtp }),
    refused:
      "Gmail refused the Google sign-in. Reconnect this mailbox with Google, and for Workspace accounts check that your admin allows IMAP.",
  },
  microsoft: {
    name: "Microsoft",
    presetId: "outlook",
    authUrl: () => microsoftUrl("authorize"),
    tokenUrl: () => microsoftUrl("token"),
    // Graph needs no IMAP setting. Mail.Read because Microsoft doesn't say whether the narrower
    // Mail.ReadBasic returns message headers; only headers are ever requested.
    scopes: ["openid", "email", "profile", "offline_access", ...GRAPH_SCOPES],
    mailScope: "https://graph.microsoft.com/Mail.Read",
    // Mailboxes added with 1.5 read Outlook over IMAP, and their sign-in only covers that.
    refreshScopes: (account) => ["offline_access", ...(account.protocol === "graph" ? GRAPH_SCOPES : OUTLOOK_IMAP_SCOPES)],
    authParams: { response_mode: "query", prompt: "select_account" },
    issuerOk: (c) => Boolean(c.tid) && c.iss === `https://login.microsoftonline.com/${c.tid}/v2.0`,
    // Only used as the mailbox to open. Microsoft then checks that the token may open it, so a
    // misleading claim gets nothing but a failed login.
    mailbox: (c) => (c.tid === MICROSOFT_PERSONAL ? (c.email ?? c.preferred_username) : c.preferred_username),
    mailboxAccess: () => ({ protocol: "graph", incoming: { host: "graph.microsoft.com", port: 443, secure: true } }),
    // Only mailboxes added with 1.5 still use IMAP and can get this.
    refused:
      "Outlook refused the Microsoft sign-in. For outlook.com and hotmail.com, turn on IMAP in Outlook.com under Settings, Mail, Forwarding and IMAP. For work accounts, check that your admin allows IMAP. Then reconnect this mailbox with Microsoft.",
  },
};

export const isOAuthProvider = (id: string): id is OAuthProvider => Object.hasOwn(DEFINITIONS, id);
export const oauthName = (id: OAuthProvider) => DEFINITIONS[id].name;

interface Config {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

/** Settings for a provider, or null unless its client id and secret and APP_URL are all set. */
export function oauthConfig(id: OAuthProvider): Config | null {
  const prefix = id.toUpperCase();
  const clientId = process.env[`${prefix}_CLIENT_ID`]?.trim();
  const clientSecret = process.env[`${prefix}_CLIENT_SECRET`]?.trim();
  const origin = appOrigin();
  if (!clientId || !clientSecret || !origin) return null;
  return { clientId, clientSecret, redirectUri: `${origin}/api/oauth/${id}/callback` };
}

/** Provider presets that can be added by signing in, e.g. { gmail: "google" }. */
export function oauthPresets(): Record<string, OAuthProvider> {
  const ids = (Object.keys(DEFINITIONS) as OAuthProvider[]).filter((id) => oauthConfig(id));
  return Object.fromEntries(ids.map((id) => [DEFINITIONS[id].presetId, id]));
}

function requireConfig(id: OAuthProvider): Config {
  const config = oauthConfig(id);
  if (!config) throw new OAuthError(`${oauthName(id)} sign-in is not set up on the server.`);
  return config;
}

/** Where to send the browser, plus the values the callback needs to finish this sign-in. */
export function beginOAuth(id: OAuthProvider, loginHint?: string): { url: string; state: string; verifier: string } {
  const config = requireConfig(id);
  const def = DEFINITIONS[id];
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const url = new URL(def.authUrl());
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: def.scopes.join(" "),
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    ...def.authParams,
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

async function tokenRequest(id: OAuthProvider, params: Record<string, string>): Promise<TokenResponse> {
  const { clientId, clientSecret } = requireConfig(id);
  const def = DEFINITIONS[id];
  let data: TokenResponse;
  try {
    const res = await fetch(def.tokenUrl(), {
      method: "POST",
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    data = (await res.json()) as TokenResponse;
  } catch {
    throw new OAuthError(`Could not reach ${def.name}. Try again in a moment.`);
  }
  switch (data.error) {
    case undefined:
      return data;
    case "invalid_grant":
    case "interaction_required":
    case "consent_required":
      throw new OAuthError(
        `${def.name} sign-in has expired or was revoked. Reconnect this mailbox with ${def.name}.`,
        "invalid_grant",
      );
    case "invalid_client":
    case "unauthorized_client":
      console.error(`${def.name} rejected the configured OAuth client (${data.error}).`);
      throw new OAuthError(`${def.name} sign-in is not set up correctly on the server.`, data.error);
    default:
      throw new OAuthError(`${def.name} sign-in failed (${data.error}).`, data.error);
  }
}

/**
 * The ID token comes straight from the provider's token endpoint over TLS, so per OpenID Connect
 * its signature doesn't need checking; the claims still do.
 */
function readClaims(id: OAuthProvider, idToken: string | undefined, clientId: string): Claims {
  let claims: Claims = {};
  try {
    claims = JSON.parse(Buffer.from((idToken ?? "").split(".")[1] ?? "", "base64url").toString("utf8")) as Claims;
  } catch {
    // rejected below
  }
  const current = typeof claims.exp === "number" && claims.exp * 1000 > Date.now();
  if (!DEFINITIONS[id].issuerOk(claims) || !current || claims.aud !== clientId) {
    throw new OAuthError(`${oauthName(id)} did not return a valid sign-in.`);
  }
  return claims;
}

/** Swap the code from the callback for a mailbox that signs in with a long-lived refresh token. */
export async function finishOAuth(id: OAuthProvider, code: string, verifier: string): Promise<MailAccount> {
  const config = requireConfig(id);
  const def = DEFINITIONS[id];
  const data = await tokenRequest(id, {
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: config.redirectUri,
  }).catch((err: OAuthError) => {
    // Here an invalid grant means a stale or reused code, not a revoked mailbox.
    throw err.code === "invalid_grant" ? new OAuthError("This sign-in has expired. Start again from Byeletter.") : err;
  });
  // Microsoft gives Graph scopes without their prefix, e.g. "Mail.Read".
  const granted = data.scope?.toLowerCase().split(" ") ?? [];
  const mailScope = def.mailScope.toLowerCase();
  if (!granted.includes(mailScope) && !granted.includes(mailScope.split("/").pop()!)) {
    throw new OAuthError(`Byeletter was not given access to your mail. Sign in with ${def.name} again and allow it.`);
  }
  const claims = readClaims(id, data.id_token, config.clientId);
  const email = def.mailbox(claims);
  if (!email?.includes("@")) throw new OAuthError(`${def.name} did not return a valid email address.`);
  if (!data.refresh_token) throw new OAuthError(`${def.name} did not return a refresh token. Sign in again.`);
  const preset = getProvider(def.presetId)!;
  return {
    providerId: preset.id,
    email,
    username: email,
    oauth: { provider: id, refreshToken: data.refresh_token },
    ...def.mailboxAccess(preset),
  };
}

interface CachedToken {
  token: string;
  expiresAt: number;
}

// Access tokens last about an hour and only ever live in memory. Kept on globalThis because
// route bundles don't share module state.
const g = globalThis as unknown as { byeletterTokens?: Map<string, CachedToken> };
const tokens = (g.byeletterTokens ??= new Map());

const cacheKey = (refreshToken: string) => createHash("sha256").update(refreshToken).digest("hex");

/** Called when the provider replaces a mailbox's refresh token, to save the new one. */
export type SaveTokens = (account: MailAccount, replaces: string) => void;

/** A current access token for an account added by signing in; undefined for password accounts. */
export async function accessTokenFor(
  account: MailAccount,
  save?: SaveTokens,
): Promise<{ token: string; fromCache: boolean } | undefined> {
  if (!account.oauth) return undefined;
  const { provider, refreshToken } = account.oauth;
  const def = DEFINITIONS[provider];
  const cached = tokens.get(cacheKey(refreshToken));
  if (cached && cached.expiresAt > Date.now()) return { token: cached.token, fromCache: true };

  for (const [key, t] of tokens) if (t.expiresAt <= Date.now()) tokens.delete(key);
  const data = await tokenRequest(provider, {
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    ...(def.refreshScopes && { scope: def.refreshScopes(account).join(" ") }),
  });
  if (!data.access_token) throw new OAuthError(`${def.name} did not return an access token.`);
  if (data.refresh_token && data.refresh_token !== refreshToken) {
    // Microsoft issues a new refresh token each time, and the old one eventually stops working.
    account.oauth = { provider, refreshToken: data.refresh_token };
    save?.(account, refreshToken);
  }
  // Renew a minute early so a token never expires mid-login.
  tokens.set(cacheKey(account.oauth.refreshToken), {
    token: data.access_token,
    expiresAt: Date.now() + ((data.expires_in ?? 3600) - 60) * 1000,
  });
  return { token: data.access_token, fromCache: false };
}

export function forgetAccessToken(account: MailAccount) {
  if (account.oauth) tokens.delete(cacheKey(account.oauth.refreshToken));
}

/** The mail server turned down a fresh access token. */
export function refusedError(account: MailAccount): OAuthError {
  return new OAuthError(DEFINITIONS[account.oauth!.provider].refused);
}
