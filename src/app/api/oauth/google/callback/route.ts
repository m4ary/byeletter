import type { NextRequest } from "next/server";
import { takeFlow } from "@/lib/google-flow";
import { finishGoogleSignIn, GoogleAuthError } from "@/lib/google-oauth";
import { verifyAccount } from "@/lib/mail";
import { getProvider } from "@/lib/providers";
import { startScans } from "@/lib/scanner";
import { accountExists, createAccount, listAccounts, updateCredentials } from "@/lib/store";
import type { MailAccount } from "@/lib/types";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * A page rather than a redirect: a redirect would still count as coming from Google, so the
 * SameSite=Strict session cookie would be withheld and the user would land on /unlock.
 */
function page(message: string, opts: { status: number; href: string; link: string; go?: boolean }) {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Byeletter</title>${opts.go ? `<meta http-equiv="refresh" content="0;url=${opts.href}">` : ""}
<style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:28rem;margin:20vh auto;padding:0 1rem}</style>
</head><body><p>${escapeHtml(message)}</p><p><a href="${opts.href}">${opts.link}</a></p></body></html>`;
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
 * Google sends the browser here. Not behind the proxy: the cookie from POST /api/oauth/google
 * takes the place of the session cookie (see google-flow.ts).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const flow = await takeFlow(params.get("state"));
  const back = flow?.accountId ? "/mailboxes" : "/mailboxes/new";
  const fail = (message: string, status = 400) => page(message, { status, href: back, link: "Back to Byeletter" });

  if (!flow) return fail("This sign-in has expired or was started in another browser. Start again from Byeletter.");
  if (params.get("error") === "access_denied") return fail("Google sign-in was cancelled.");
  const code = params.get("code");
  if (!code) return fail("Google sign-in failed. Start again from Byeletter.");

  try {
    const { email, refreshToken } = await finishGoogleSignIn(code, flow.verifier);
    const gmail = getProvider("gmail")!;
    const account: MailAccount = {
      providerId: gmail.id,
      protocol: "imap",
      email,
      username: email,
      oauth: { provider: "google", refreshToken },
      incoming: gmail.imap!,
      smtp: gmail.smtp,
    };

    const existing = flow.accountId ? listAccounts().find((a) => a.id === flow.accountId) : undefined;
    if (flow.accountId && !existing) return fail("That mailbox has been removed.", 404);
    if (existing && existing.email.toLowerCase() !== email.toLowerCase()) {
      return fail(`You signed in as ${email}, but this mailbox is ${existing.email}.`, 409);
    }
    if (!existing && accountExists(email, "imap")) return fail(`${email} is already added.`, 409);

    await verifyAccount(account);

    if (existing) {
      updateCredentials(existing.id, account);
    } else {
      const id = createAccount(account, flow.label);
      startScans([id], "inbox", 500);
    }
    return page(existing ? "Mailbox reconnected." : "Mailbox added.", {
      status: 200,
      href: "/mailboxes",
      link: "Continue",
      go: true,
    });
  } catch (err) {
    if (!(err instanceof GoogleAuthError)) console.error("Google sign-in failed:", (err as Error).message);
    return fail((err as Error).message, 422);
  }
}
