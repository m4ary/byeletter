import "server-only";
import { sealData, unsealData } from "iron-session";
import { sealPassword } from "./crypto";

const TTL_SECONDS = 30 * 60;

/**
 * Links in emails carry a sealed token after the #, which browsers never send to servers, so it
 * stays out of access logs. Nothing about a pending sign-up is stored.
 */
export interface SignUpToken {
  email: string;
}

export interface ResetToken {
  uid: string;
  email: string;
  /** Makes the link work once: every reset raises the user's version */
  version: number;
}

/** base64url on top, because sealed data contains * and ~, where some mail apps end a link. */
async function seal(kind: string, data: object): Promise<string> {
  const sealed = await sealData(data, { password: sealPassword(`token:${kind}`), ttl: TTL_SECONDS });
  return Buffer.from(sealed).toString("base64url");
}

async function open<T extends object>(kind: string, token: unknown): Promise<Partial<T>> {
  if (typeof token !== "string" || token.length > 4096) return {};
  const sealed = Buffer.from(token, "base64url").toString("utf8");
  return unsealData<Partial<T>>(sealed, { password: sealPassword(`token:${kind}`), ttl: TTL_SECONDS }).catch(() => ({}));
}

export const signUpToken = (email: string) => seal("sign-up", { email } satisfies SignUpToken);
export const resetToken = (data: ResetToken) => seal("reset", data);

export async function openSignUpToken(token: unknown): Promise<SignUpToken | null> {
  const { email } = await open<SignUpToken>("sign-up", token);
  return email ? { email } : null;
}

export async function openResetToken(token: unknown): Promise<ResetToken | null> {
  const { uid, email, version } = await open<ResetToken>("reset", token);
  return uid && email && version ? { uid, email, version } : null;
}
