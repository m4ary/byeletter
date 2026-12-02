import "server-only";
import nodemailer from "nodemailer";
import { accountsEnabled } from "./auth-config";
import { SEND_DEADLINE_MS, withDeadline } from "./limits";
import { sendGraphMail } from "./graph";
import { dialTarget } from "./net-guard";
import { accessTokenFor, forgetAccessToken, OAuthError, refusedError, type SaveTokens } from "./oauth";
import { safePost } from "./safe-fetch";
import { classify, type SendProblem } from "./send-pace";
import type { FinalOutcome, MailAccount, UnsubscribeMethods, UnsubscribeOutcome } from "./types";

interface MailtoTarget {
  to: string;
  subject: string;
  body: string;
}

export function parseMailto(mailto: string): MailtoTarget | null {
  try {
    const url = new URL(mailto);
    if (url.protocol !== "mailto:") return null;
    const to = decodeURIComponent(url.pathname).trim();
    if (!/^[^\s@,;]+@[^\s@,;]+$/.test(to)) return null;
    return {
      to,
      subject: url.searchParams.get("subject") || "unsubscribe",
      body: url.searchParams.get("body") || "unsubscribe",
    };
  } catch {
    return null;
  }
}

async function oneClick(url: string): Promise<UnsubscribeOutcome> {
  const res = await safePost(url, "List-Unsubscribe=One-Click");
  if (res.status >= 200 && res.status < 400) {
    return { status: "done", method: "one-click", detail: `Sender accepted the request (HTTP ${res.status}).` };
  }
  throw new Error(`Sender responded with HTTP ${res.status}`);
}

/** A failed send, with what it means for the mailbox's other waiting emails. */
export class SendFailure extends Error {
  constructor(
    message: string,
    readonly problem: SendProblem,
  ) {
    super(message);
  }
}

function failure(err: unknown): SendFailure {
  if (err instanceof SendFailure) return err;
  const message = (err as Error)?.message || String(err);
  // Sign-in errors that come before anything is sent.
  if (err instanceof OAuthError && !(err as { problem?: SendProblem }).problem) {
    return new SendFailure(message, /could not reach/i.test(message) ? "busy" : "login");
  }
  const e = err as { response?: string };
  return new SendFailure(e.response && !message.includes(e.response) ? `${message} (${e.response})` : message, classify(err));
}

async function sendMailto(account: MailAccount, mailto: string, save?: SaveTokens): Promise<FinalOutcome> {
  const target = parseMailto(mailto);
  if (!target) throw new SendFailure("Invalid mailto address", "sender");
  const message = { to: target.to, subject: target.subject.slice(0, 200), text: target.body.slice(0, 1000) };
  if (account.protocol === "graph") {
    await sendGraphMail(account, message, save);
    return { status: "done", method: "mailto", detail: `Unsubscribe email sent to ${target.to}.` };
  }
  if (!account.smtp) throw new SendFailure("No SMTP server configured", "login");

  const server = await dialTarget(account.smtp, "smtp");
  const access = await accessTokenFor(account, save);
  const transport = nodemailer.createTransport({
    host: server.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: access
      ? { type: "OAuth2", user: account.username, accessToken: access.token }
      : { user: account.username, pass: account.password },
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
    socketTimeout: 30_000,
    // Without this, a server that doesn't ask for a login would be used without one.
    forceAuth: true,
    // Never send a sign-in token unencrypted, nor any login where strangers pick the server.
    requireTLS: accountsEnabled() || Boolean(access) || undefined,
    tls: {
      ...(server.servername && { servername: server.servername }),
      ...(account.allowSelfSigned && { rejectUnauthorized: false }),
    },
  });
  try {
    await withDeadline(transport.sendMail({ from: account.email, ...message }), SEND_DEADLINE_MS, () => transport.close());
  } catch (err) {
    if (!access || (err as { code?: string }).code !== "EAUTH") throw err;
    forgetAccessToken(account);
    // A cached token can be revoked before it expires; try once more with a new one.
    if (access.fromCache) return sendMailto(account, mailto, save);
    throw new SendFailure(refusedError(account).message, "login");
  }
  return { status: "done", method: "mailto", detail: `Unsubscribe email sent to ${target.to}.` };
}

const httpsUrlOf = (methods: UnsubscribeMethods) => methods.urls.find((u) => u.toLowerCase().startsWith("https://"));

export const offersOneClick = (methods: UnsubscribeMethods) => methods.oneClick && Boolean(httpsUrlOf(methods));

/** RFC 8058 one-click POST, for senders that offer it over https. */
export async function tryOneClick(methods: UnsubscribeMethods): Promise<{ outcome: UnsubscribeOutcome } | { error: string }> {
  try {
    return { outcome: await oneClick(httpsUrlOf(methods)!) };
  } catch (err) {
    return { error: `One-click: ${(err as Error).message}` };
  }
}

export function canEmail(account: MailAccount, methods: UnsubscribeMethods): boolean {
  return methods.mailtos.length > 0 && (Boolean(account.smtp) || account.protocol === "graph");
}

/** Without a working automatic method, a link the user opens themselves. */
export function manualOutcome(methods: UnsubscribeMethods, errors: string[]): FinalOutcome {
  const manualUrl = httpsUrlOf(methods) ?? methods.urls[0] ?? methods.mailtos[0];
  if (manualUrl) {
    const where = manualUrl.startsWith("mailto:") ? "by sending the email" : "on the sender's website";
    return {
      status: "manual",
      url: manualUrl,
      detail: errors.length
        ? `${errors.join(" · ").replace(/\.$/, "")}. Finish unsubscribing ${where}.`
        : `Finish unsubscribing ${where}.`,
    };
  }
  return { status: "failed", detail: errors.join(" · ") || "No usable unsubscribe method." };
}

/**
 * Send the unsubscribe email from the user's own mailbox, trying each address the sender gave.
 * When the mailbox itself can't send right now (blocked, signed out, server busy) this throws a
 * SendFailure, so the caller can pause the mailbox and keep the email waiting.
 */
export async function sendUnsubscribeEmail(
  account: MailAccount,
  methods: UnsubscribeMethods,
  save?: SaveTokens,
  earlier: string[] = [],
): Promise<FinalOutcome> {
  const errors = [...earlier];
  for (const mailto of methods.mailtos) {
    try {
      return await sendMailto(account, mailto, save);
    } catch (err) {
      const f = failure(err);
      if (f.problem !== "sender") throw f;
      errors.push(`Email: ${f.message}`);
    }
  }
  return manualOutcome(methods, errors);
}
