import { NextResponse } from "next/server";
import { approve, checkAuthorize, mcpEnabled } from "@/lib/ai-auth";
import { accountsEnabled, appOrigin } from "@/lib/auth-config";
import { currentVault, getSession } from "@/lib/session";

/** The user allowed an AI app on the consent page: returns where to send the browser, with a code. */
export async function POST(request: Request) {
  if (!mcpEnabled()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // Also in single-user mode, only this site's own page may allow an app.
  if (request.headers.get("origin") !== appOrigin()) {
    return NextResponse.json({ error: `Open Byeletter at ${appOrigin()}.` }, { status: 403 });
  }
  const vault = await currentVault();
  if (!vault) return NextResponse.json({ error: "Signed out. Sign in and try again." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const checked = await checkAuthorize(body ?? {});
  if (!checked.ok) {
    return "redirect" in checked
      ? NextResponse.json({ redirect: checked.redirect })
      : NextResponse.json({ error: checked.show }, { status: 400 });
  }
  const version = accountsEnabled() ? ((await getSession()).v ?? 0) : 0;
  const code = await approve(vault, version, checked.client, checked.request);
  if (!code) return NextResponse.json({ error: "Signed out. Sign in and try again." }, { status: 401 });
  const url = new URL(checked.request.redirectUri);
  url.searchParams.set("code", code);
  if (checked.request.state) url.searchParams.set("state", checked.request.state);
  url.searchParams.set("iss", appOrigin()!);
  return NextResponse.json({ redirect: url.toString() });
}
