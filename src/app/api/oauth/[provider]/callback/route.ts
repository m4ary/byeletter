import type { NextRequest } from "next/server";
import { dirOf, type Locale } from "@/i18n/config";
import { translateMessage } from "@/i18n/runtime";
import { requestLocale } from "@/i18n/server";
import { accountsEnabled } from "@/lib/auth-config";
import { ownerVault } from "@/lib/crypto";
import { takeFlow } from "@/lib/oauth-flow";
import { finishOAuth, isOAuthProvider, oauthName, OAuthError } from "@/lib/oauth";
import { verifyAccount } from "@/lib/mail";
import { count } from "@/lib/metrics";
import { startScans } from "@/lib/scanner";
import { vaultFromSession } from "@/lib/session";
import { accountRefusal, createAccount, listAccounts, updateCredentials } from "@/lib/store";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * A page rather than a redirect: a redirect would still count as coming from the provider, so the
 * SameSite=Strict session cookie would be withheld and the user would land on the sign-in page.
 */
function page(locale: Locale, message: string, opts: { status: number; href: string; link: string; go?: boolean }) {
  const tr = (text: string) => escapeHtml(translateMessage(locale, text));
  const html = `<!doctype html>
<html lang="${locale}" dir="${dirOf(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Byeletter</title>${opts.go ? `<meta http-equiv="refresh" content="0;url=${opts.href}">` : ""}
<style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:28rem;margin:20vh auto;padding:0 1rem}</style>
</head><body><p>${tr(message)}</p><p><a href="${opts.href}">${tr(opts.link)}</a></p></body></html>`;
  return new Response(html, {
    status: opts.status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}

/**
 * The provider sends the browser here. Not behind the proxy: the cookie from POST /api/oauth/[provider]
 * takes the place of the session cookie (see oauth-flow.ts).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/oauth/[provider]/callback">) {
  const { provider } = await ctx.params;
  const params = request.nextUrl.searchParams;
  const flow = isOAuthProvider(provider) ? await takeFlow(provider, params.get("state")) : null;
  const back = flow?.accountId ? "/mailboxes" : "/mailboxes/new";
  const locale = requestLocale(request);
  const fail = (message: string, status = 400) => page(locale, message, { status, href: back, link: "Back to Byeletter" });

  if (!flow) return fail("This sign-in has expired or was started in another browser. Start again from Byeletter.");
  const name = oauthName(flow.provider);
  const vault = accountsEnabled() ? vaultFromSession(flow) : ownerVault();
  if (!vault) return fail("You have been signed out. Sign in to Byeletter and try again.", 401);
  if (params.get("error") === "access_denied") return fail(`${name} sign-in was cancelled.`);
  const code = params.get("code");
  if (!code) return fail(`${name} sign-in failed. Start again from Byeletter.`);

  try {
    const account = await finishOAuth(flow.provider, code, flow.verifier);
    const { email } = account;
    const accounts = listAccounts(vault);
    const existing = flow.accountId ? accounts.find((a) => a.id === flow.accountId) : undefined;
    if (flow.accountId && !existing) return fail("That mailbox has been removed.", 404);
    if (existing && existing.email.toLowerCase() !== email.toLowerCase()) {
      return fail(`You signed in as ${email}, but this mailbox is ${existing.email}.`, 409);
    }
    const refusal = existing ? null : accountRefusal(vault, account);
    if (refusal) return fail(refusal, 409);

    await verifyAccount(account);

    if (existing) {
      updateCredentials(vault, existing.id, account);
    } else {
      const created = createAccount(vault, account, flow.label);
      if ("error" in created) return fail(created.error, 409);
      count(`mailbox:added:${flow.provider}`);
      startScans(vault, [created.id], { scope: "inbox", limit: 500 });
    }
    return page(locale, existing ? "Mailbox reconnected." : "Mailbox added.", {
      status: 200,
      href: "/mailboxes",
      link: "Continue",
      go: true,
    });
  } catch (err) {
    if (!(err instanceof OAuthError)) console.error(`${name} sign-in failed:`, (err as Error).message);
    return fail((err as Error).message, 422);
  }
}
