import "server-only";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { sealData, unsealData } from "iron-session";
import { accountsEnabled, appOrigin } from "./auth-config";
import { OWNER, ownerVault, sealPassword, type Vault } from "./crypto";
import { db } from "./db";
import { dropGrant, readGrant, saveGrant, type GrantRecord } from "./store";
import { userVersion } from "./users";

/**
 * OAuth 2.1 for AI apps that connect over MCP (Claude and others). Each user's data is encrypted
 * with their own key, which the server only has while they use Byeletter. So the tokens an AI app
 * gets carry that key, sealed with the server's secret, like the session cookie does. A token stops
 * working when the connection is removed in Settings, the password changes, or the user signs out
 * everywhere (the user's version changes).
 */

export const ACCESS_TTL = 60 * 60;
const CODE_TTL = 2 * 60;
/** A connection that isn't used for this long ends. */
const REFRESH_TTL = 30 * 24 * 60 * 60;
export const SCOPE = "byeletter";

/** On wherever APP_URL is https (or localhost), since tokens carry keys. */
export function mcpEnabled(): boolean {
  const origin = appOrigin();
  return Boolean(origin && (origin.startsWith("https:") || new URL(origin).hostname === "localhost"));
}

export const issuer = () => appOrigin()!;
export const mcpUrl = () => `${appOrigin()}/mcp`;
export const resourceMetadataUrl = () => `${appOrigin()}/.well-known/oauth-protected-resource`;

/** iron seals contain * and ~, which aren't allowed in a bearer token; base64url on top. */
async function seal(kind: string, data: object, ttl: number): Promise<string> {
  return Buffer.from(await sealData(data, { password: sealPassword(`ai:${kind}`), ttl })).toString("base64url");
}

async function open<T extends object>(kind: string, value: unknown, ttl: number): Promise<Partial<T>> {
  if (typeof value !== "string" || value.length > 8192 || !/^[A-Za-z0-9_-]+$/.test(value)) return {};
  return unsealData<Partial<T>>(Buffer.from(value, "base64url").toString("utf8"), {
    password: sealPassword(`ai:${kind}`),
    ttl,
  }).catch(() => ({}));
}

// --- clients: registered without storing anything; the client id is the sealed registration

export interface Client {
  name: string;
  redirectUris: string[];
}

const MAX_REDIRECTS = 5;

/** https anywhere, http only on this machine, or an app's own scheme (RFC 8252). */
export function redirectAllowed(uri: string): boolean {
  if (uri.length > 500 || !URL.canParse(uri)) return false;
  const url = new URL(uri);
  if (url.hash || url.username || url.password) return false;
  if (url.protocol === "https:") return true;
  if (url.protocol === "http:") return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // A desktop app's own scheme, e.g. cursor:// or com.example.app:/
  const scheme = url.protocol.slice(0, -1);
  return /^[a-z][a-z0-9+.-]{2,}$/.test(scheme) && !BLOCKED_SCHEMES.has(scheme);
}

const BLOCKED_SCHEMES = new Set(["javascript", "data", "file", "vbscript", "blob", "about", "ftp", "ws", "wss", "chrome", "view-source"]);

export function cleanClientName(value: unknown): string {
  const name = typeof value === "string" ? value.replace(/[\p{C}]/gu, "").trim().slice(0, 60) : "";
  return name || "An AI app";
}

export async function registerClient(name: string, redirectUris: string[]): Promise<string> {
  return seal("client", { n: name, r: redirectUris }, 0);
}

export async function openClient(clientId: unknown): Promise<Client | null> {
  const { n, r } = await open<{ n: string; r: string[] }>("client", clientId, 0);
  return typeof n === "string" && Array.isArray(r) && r.length > 0 && r.length <= MAX_REDIRECTS
    ? { name: n, redirectUris: r }
    : null;
}

export { MAX_REDIRECTS };

// --- authorization requests

export interface AuthorizeRequest {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}

export type CheckedRequest =
  | { ok: true; client: Client; request: AuthorizeRequest }
  /** Can't send the user back to the app: show the error instead. */
  | { ok: false; show: string }
  /** Tell the app, at its redirect URI. */
  | { ok: false; redirect: string };

export function redirectWith(uri: string, params: Record<string, string>): string {
  const url = new URL(uri);
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
  url.searchParams.set("iss", issuer());
  return url.toString();
}

/** Check an authorization request (query parameters or the consent form). */
export async function checkAuthorize(params: Record<string, unknown>): Promise<CheckedRequest> {
  const str = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
  const client = await openClient(str("client_id"));
  if (!client) return { ok: false, show: "This app isn't registered with Byeletter. Try connecting again from the app." };
  const redirectUri = str("redirect_uri") || (client.redirectUris.length === 1 ? client.redirectUris[0] : "");
  if (!client.redirectUris.includes(redirectUri)) {
    return { ok: false, show: "The app asked to send you somewhere it didn't register. Try connecting again from the app." };
  }
  const state = str("state").slice(0, 500);
  const fail = (error: string, description: string): CheckedRequest => ({
    ok: false,
    redirect: redirectWith(redirectUri, { error, error_description: description, state }),
  });
  if (str("response_type") !== "code") return fail("unsupported_response_type", "Only response_type=code is supported.");
  const challenge = str("code_challenge");
  if (str("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) {
    return fail("invalid_request", "PKCE with code_challenge_method=S256 is required.");
  }
  const resource = str("resource");
  if (resource && resource.replace(/\/$/, "") !== mcpUrl() && resource.replace(/\/$/, "") !== issuer()) {
    return fail("invalid_target", `This server only issues tokens for ${mcpUrl()}.`);
  }
  return { ok: true, client, request: { clientId: str("client_id"), redirectUri, state, codeChallenge: challenge } };
}

// --- grants

interface Grant {
  id: string;
  user_id: string;
  code: string | null;
  refresh: string | null;
  expires: number;
}

const now = () => Math.floor(Date.now() / 1000);

function grantRow(id: unknown): Grant | null {
  if (typeof id !== "string") return null;
  const row = db().prepare("SELECT * FROM ai_grants WHERE id = ?").get(id) as Grant | undefined;
  return row && row.expires > now() ? row : null;
}

/** Most connections one user can have; the oldest unused ones make way. */
const MAX_GRANTS = 20;

/** The user allowed the app: remember the connection and give the app a one-time code. */
export async function approve(vault: Vault, version: number, client: Client, request: AuthorizeRequest): Promise<string | null> {
  const id = randomUUID();
  const code = randomUUID();
  const record: GrantRecord = {
    client: client.name,
    redirectHost: new URL(request.redirectUri).host || request.redirectUri.split(":")[0],
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
  };
  const conn = db();
  conn.prepare("DELETE FROM ai_grants WHERE expires <= ?").run(now());
  const extra = conn
    .prepare("SELECT id FROM ai_grants WHERE user_id = ? ORDER BY expires DESC LIMIT -1 OFFSET ?")
    .all(vault.uid, MAX_GRANTS - 1);
  for (const row of extra) dropGrant(vault.uid, String(row.id));
  if (!saveGrant(vault, id, record)) return null;
  conn.prepare("INSERT INTO ai_grants (id, user_id, code, refresh, expires) VALUES (?, ?, ?, NULL, ?)").run(
    id,
    vault.uid,
    code,
    now() + CODE_TTL + 60,
  );
  return seal(
    "code",
    {
      g: id,
      c: code,
      u: vault.uid,
      k: vault.uid === OWNER ? "" : vault.key.toString("base64"),
      v: version,
      cid: hash(request.clientId),
      ru: request.redirectUri,
      cc: request.codeChallenge,
    },
    CODE_TTL,
  );
}

const hash = (value: string) => createHash("sha256").update(value).digest("base64url");

interface TokenData {
  g: string;
  u: string;
  k: string;
  v: number;
}

/** The vault a token's holder may use, if its connection and user are still current. */
function vaultFor(data: Partial<TokenData>): Vault | null {
  if (!data.g || !data.u || typeof data.v !== "number") return null;
  if (accountsEnabled()) {
    if (data.u === OWNER || !data.k || userVersion(data.u) !== data.v) return null;
    return { uid: data.u, key: Buffer.from(data.k, "base64") };
  }
  return data.u === OWNER ? ownerVault() : null;
}

export interface Tokens {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token: string;
  scope: string;
}

async function issue(data: TokenData, refreshId: string): Promise<Tokens> {
  return {
    access_token: await seal("access", data, ACCESS_TTL),
    token_type: "Bearer",
    expires_in: ACCESS_TTL,
    refresh_token: await seal("refresh", { ...data, r: refreshId }, REFRESH_TTL),
    scope: SCOPE,
  };
}

function touch(vault: Vault, grantId: string) {
  const record = readGrant(vault, grantId);
  if (record) saveGrant(vault, grantId, { ...record, lastUsedAt: new Date().toISOString() });
}

export class TokenError extends Error {
  constructor(
    readonly code: "invalid_grant" | "invalid_request" | "invalid_client",
    message: string,
  ) {
    super(message);
  }
}

/** Exchange a one-time code (with its PKCE verifier) for tokens. */
export async function exchangeCode(params: Record<string, string>): Promise<Tokens> {
  const data = await open<TokenData & { c: string; cid: string; ru: string; cc: string }>("code", params.code, CODE_TTL);
  if (!data.c || !data.cc) throw new TokenError("invalid_grant", "The code is wrong or has expired.");
  if (!params.client_id || hash(params.client_id) !== data.cid) throw new TokenError("invalid_grant", "The code was issued to another app.");
  if (params.redirect_uri && params.redirect_uri !== data.ru) throw new TokenError("invalid_grant", "redirect_uri doesn't match.");
  const verifier = params.code_verifier ?? "";
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) throw new TokenError("invalid_request", "A valid code_verifier is required.");
  const expected = Buffer.from(data.cc);
  const actual = Buffer.from(hash(verifier));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    throw new TokenError("invalid_grant", "code_verifier doesn't match.");
  }
  const vault = vaultFor(data);
  if (!vault) throw new TokenError("invalid_grant", "You have been signed out since. Connect again.");
  const refreshId = randomUUID();
  // One use only: the code is cleared as the connection starts.
  const { changes } = db()
    .prepare("UPDATE ai_grants SET code = NULL, refresh = ?, expires = ? WHERE id = ? AND user_id = ? AND code = ? AND expires > ?")
    .run(refreshId, now() + REFRESH_TTL, data.g!, vault.uid, data.c, now());
  if (changes !== 1) {
    // A code used twice may have been stolen; end the connection it started.
    if (grantRow(data.g)?.code === null) dropGrant(vault.uid, data.g!);
    throw new TokenError("invalid_grant", "The code has already been used.");
  }
  touch(vault, data.g!);
  return issue({ g: data.g!, u: data.u!, k: data.k ?? "", v: data.v! }, refreshId);
}

/** Swap a refresh token for new tokens. Each refresh token works once. */
export async function refresh(params: Record<string, string>): Promise<Tokens> {
  const data = await open<TokenData & { r: string }>("refresh", params.refresh_token, REFRESH_TTL);
  const vault = vaultFor(data);
  const row = grantRow(data.g);
  if (!vault || !row || row.user_id !== vault.uid || !data.r) {
    throw new TokenError("invalid_grant", "This connection has ended. Connect Byeletter again.");
  }
  const refreshId = randomUUID();
  const { changes } = db()
    .prepare("UPDATE ai_grants SET refresh = ?, expires = ? WHERE id = ? AND refresh = ?")
    .run(refreshId, now() + REFRESH_TTL, row.id, data.r);
  if (changes !== 1) {
    // An old refresh token came back: someone else may have a copy, so the connection ends.
    dropGrant(vault.uid, row.id);
    throw new TokenError("invalid_grant", "This refresh token was already used. Connect Byeletter again.");
  }
  touch(vault, row.id);
  return issue({ g: row.id, u: data.u!, k: data.k ?? "", v: data.v! }, refreshId);
}

/** The vault for an MCP request's bearer token, or null. */
export async function vaultFromAccessToken(authorization: string | null): Promise<Vault | null> {
  const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return null;
  const data = await open<TokenData>("access", token, ACCESS_TTL);
  const vault = vaultFor(data);
  const row = grantRow(data.g);
  return vault && row && row.user_id === vault.uid && row.refresh ? vault : null;
}

/** End a connection from a token the app sends back (RFC 7009). Unknown tokens are ignored. */
export async function revokeToken(token: string) {
  for (const [kind, ttl] of [["refresh", REFRESH_TTL], ["access", ACCESS_TTL]] as const) {
    const data = await open<TokenData>(kind, token, ttl);
    if (data.g && data.u) {
      dropGrant(data.u, data.g);
      return;
    }
  }
}

// --- for Settings

export interface Connection extends GrantRecord {
  id: string;
}

export function listConnections(vault: Vault): Connection[] {
  const rows = db()
    .prepare("SELECT id FROM ai_grants WHERE user_id = ? AND refresh IS NOT NULL AND expires > ?")
    .all(vault.uid, now());
  return rows
    .flatMap((row) => {
      const record = readGrant(vault, String(row.id));
      return record ? [{ id: String(row.id), ...record }] : [];
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
