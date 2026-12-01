import { NextResponse } from "next/server";
import { saveFlow } from "@/lib/google-flow";
import { beginGoogleSignIn, googleConfig } from "@/lib/google-oauth";
import { denyUnlessAdmin } from "@/lib/session";
import { listAccounts } from "@/lib/store";

/** Start a Google sign-in. Body: optional `label`, `email` (hint), or `accountId` to reconnect. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const config = googleConfig();
  if (!config) return NextResponse.json({ error: "Google sign-in is not set up on the server." }, { status: 501 });

  // Google returns to APP_URL; the cookie that finishes the sign-in must be set on that same host.
  if (request.headers.get("origin") !== config.origin) {
    return NextResponse.json({ error: `Open Byeletter at ${config.origin} to sign in with Google.` }, { status: 400 });
  }

  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 80) || undefined : undefined;
  let hint = typeof body.email === "string" ? body.email.trim().slice(0, 254) || undefined : undefined;
  let accountId: string | undefined;
  if (typeof body.accountId === "string") {
    const account = listAccounts().find((a) => a.id === body.accountId);
    if (account?.auth !== "google") {
      return NextResponse.json({ error: "This mailbox can't be reconnected with Google." }, { status: 404 });
    }
    accountId = account.id;
    hint = account.email;
  }

  const { url, state, verifier } = beginGoogleSignIn(hint);
  await saveFlow({ state, verifier, label, accountId });
  return NextResponse.json({ url });
}
