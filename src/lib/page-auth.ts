import "server-only";
import { notFound, redirect } from "next/navigation";
import { accountsEnabled } from "./auth-config";
import type { Vault } from "./crypto";
import { currentVault } from "./session";

/** For pages that show a user's data: their vault, or off to sign in. */
export async function requireVaultPage(): Promise<Vault> {
  const vault = await currentVault();
  if (!vault) redirect(accountsEnabled() ? "/signin" : "/unlock");
  return vault;
}

/** For the public account pages, which only exist in accounts mode. */
export function accountsModeOnly() {
  if (!accountsEnabled()) notFound();
}
