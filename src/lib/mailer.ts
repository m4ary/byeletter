import "server-only";
import { appOrigin } from "./auth-config";
import { emailHash } from "./crypto";
import { count } from "./metrics";
import { bin, take } from "./rate-limit";

const HOUR = 60 * 60 * 1000;
const PER_ADDRESS = 3;
const IN_TOTAL = 60;

export class MailError extends Error {}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

interface Message {
  subject: string;
  lines: string[];
  action?: { label: string; url: string };
}

async function send(to: string, { subject, lines, action }: Message) {
  const text = [...lines, ...(action ? [action.url] : [])].join("\n\n");
  const html = [
    ...lines.map((l) => `<p>${escapeHtml(l)}</p>`),
    ...(action ? [`<p><a href="${escapeHtml(action.url)}">${escapeHtml(action.label)}</a></p>`] : []),
  ].join("\n");
  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM!.trim(), to: [to], subject, text, html }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch {
    count("email:failed");
    throw new MailError("The email could not be sent. Try again in a moment.");
  }
  if (!res.ok) {
    // Never log the address; Resend's error name is enough to diagnose.
    const { name } = (await res.json().catch(() => ({}))) as { name?: string };
    count("email:failed");
    console.error(`Resend refused an email: HTTP ${res.status} ${name ?? ""}`);
    throw new MailError("The email could not be sent. Try again later.");
  }
  count("email:sent");
}

/**
 * Keeps the app from being used to flood someone's inbox or use up the sending quota. Sign-ups and
 * resets have separate limits, so flooding one doesn't block the other.
 */
export function mayEmail(kind: "sign-up" | "reset", to: string): boolean {
  // me+anything@ is the same inbox as me@.
  const inbox = to.replace(/\+[^@]*@/, "@");
  return take(bin(`mail:${kind}`, emailHash(inbox)), PER_ADDRESS, HOUR) && take(`mail:${kind}:total`, IN_TOTAL, HOUR);
}

const IGNORE = "If you didn't ask for this, you can ignore this email.";

export const sendSignUp = (to: string, token: string) =>
  send(to, {
    subject: "Confirm your email for Byeletter",
    lines: ["Confirm your email address to finish creating your Byeletter account. The link works for 30 minutes.", IGNORE],
    action: { label: "Confirm email", url: `${appOrigin()}/signup/finish#${token}` },
  });

export const sendAlreadySignedUp = (to: string) =>
  send(to, {
    subject: "You already have a Byeletter account",
    lines: ["Someone tried to sign up for Byeletter with this email address, which already has an account.", IGNORE],
    action: { label: "Sign in", url: `${appOrigin()}/signin` },
  });

export const sendReset = (to: string, token: string) =>
  send(to, {
    subject: "Reset your Byeletter password",
    lines: ["Choose a new password for Byeletter. The link works once, for 30 minutes. Have your recovery code ready.", IGNORE],
    action: { label: "Reset password", url: `${appOrigin()}/reset#${token}` },
  });

export const sendSecurityNotice = (to: string, what: string) =>
  send(to, {
    subject: "Your Byeletter account changed",
    lines: [what, "If this wasn't you, reset your password now."],
    action: { label: "Reset password", url: `${appOrigin()}/forgot` },
  }).catch(() => {});
