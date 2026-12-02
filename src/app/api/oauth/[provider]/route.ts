import { NextResponse } from "next/server";
import { appOrigin } from "@/lib/auth-config";
import { saveFlow } from "@/lib/oauth-flow";
import { beginOAuth, isOAuthProvider, oauthConfig, oauthName } from "@/lib/oauth";
import { getSession, requireVault } from "@/lib/session";
import { listAccounts } from "@/lib/store";

/** Start signing in at a mail provider. Body: optional `label`, `email` (hint), or `accountId` to reconnect. */
export async function POST(request: Request, ctx: RouteContext<"/api/oauth/[provider]">) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;

  const { provider } = await ctx.params;
  if (!isOAuthProvider(provider)) return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  const name = oauthName(provider);
  if (!oauthConfig(provider)) {
    return NextResponse.json({ error: `${name} sign-in is not set up on the server.` }, { status: 501 });
  }

  // The provider returns to APP_URL; the cookie that finishes the sign-in must be set on that same host.
  if (request.headers.get("origin") !== appOrigin()) {
    return NextResponse.json({ error: `Open Byeletter at ${appOrigin()} to sign in with ${name}.` }, { status: 400 });
  }

  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 80) || undefined : undefined;
  let hint = typeof body.email === "string" ? body.email.trim().slice(0, 254) || undefined : undefined;
  let accountId: string | undefined;
  if (typeof body.accountId === "string") {
    const account = listAccounts(vault).find((a) => a.id === body.accountId);
    if (account?.auth !== provider) {
      return NextResponse.json({ error: `This mailbox can't be reconnected with ${name}.` }, { status: 404 });
    }
    accountId = account.id;
    hint = account.email;
  }

  const { url, state, verifier } = beginOAuth(provider, hint);
  const { uid, v, k, s } = await getSession();
  await saveFlow({ provider, state, verifier, label, accountId, uid, v, k, s });
  return NextResponse.json({ url });
}
