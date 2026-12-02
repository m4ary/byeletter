import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { accountsEnabled, adminPassword, cookieSecure } from "./auth-config";
import { sealPassword } from "./crypto";

const TTL_SECONDS = 2 * 60 * 60;

/** In accounts mode the page is on the internet, so a short ADMIN_PASSWORD turns it off instead. */
export const MIN_ADMIN_PASSWORD_LENGTH = 12;

/** The admin page of accounts mode. It shows totals only; no password opens anyone's data. */
export function adminPageEnabled(): boolean {
  return accountsEnabled() && (adminPassword()?.length ?? 0) >= MIN_ADMIN_PASSWORD_LENGTH;
}

const cookieName = () => (cookieSecure() ? "__Host-byeletter_admin" : "byeletter_admin");

/** Ties a session to the password it was started with, so changing the password ends it. */
const passwordMark = () =>
  createHmac("sha256", sealPassword("admin-mark"))
    .update(adminPassword() ?? "")
    .digest("hex");

export async function startAdmin() {
  const sealed = await sealData({ mark: passwordMark() }, { password: sealPassword("admin"), ttl: TTL_SECONDS });
  (await cookies()).set(cookieName(), sealed, {
    httpOnly: true,
    sameSite: "strict",
    secure: cookieSecure(),
    path: "/",
    maxAge: TTL_SECONDS,
  });
}

export async function stopAdmin() {
  (await cookies()).set(cookieName(), "", { httpOnly: true, secure: cookieSecure(), path: "/", maxAge: 0 });
}

export async function isAdminSignedIn(): Promise<boolean> {
  const sealed = (await cookies()).get(cookieName())?.value;
  if (!adminPageEnabled() || !sealed) return false;
  const { mark } = await unsealData<{ mark?: string }>(sealed, {
    password: sealPassword("admin"),
    ttl: TTL_SECONDS,
  }).catch(() => ({ mark: undefined }));
  return mark === passwordMark();
}
