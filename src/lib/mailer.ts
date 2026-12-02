import "server-only";
import type { Locale } from "../i18n/config";
import { translateMessage } from "../i18n/runtime";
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

async function send(to: string, { subject, lines, action }: Message, locale: Locale) {
  const text = [...lines, ...(action ? [action.url] : [])].join("\n\n");
  const body = [
    ...lines.map((l) => `<p>${escapeHtml(l)}</p>`),
    ...(action ? [`<p><a href="${escapeHtml(action.url)}">${escapeHtml(action.label)}</a></p>`] : []),
  ].join("\n");
  // Arabic reads right to left; English stays exactly as it was.
  const html = locale === "ar" ? `<div dir="rtl" lang="ar">\n${body}\n</div>` : body;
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

/** The account emails, in each language. Links and codes are the same in all of them. */
const COPY = {
  en: {
    ignore: "If you didn't ask for this, you can ignore this email.",
    signUp: {
      subject: "Confirm your email for Byeletter",
      line: "Confirm your email address to finish creating your Byeletter account. The link works for 30 minutes.",
      label: "Confirm email",
    },
    alreadySignedUp: {
      subject: "You already have a Byeletter account",
      line: "Someone tried to sign up for Byeletter with this email address, which already has an account.",
      label: "Sign in",
    },
    reset: {
      subject: "Reset your Byeletter password",
      line: "Choose a new password for Byeletter. The link works once, for 30 minutes. Have your recovery code ready.",
      label: "Reset password",
    },
    notice: {
      subject: "Your Byeletter account changed",
      line: "If this wasn't you, reset your password now.",
      label: "Reset password",
    },
  },
  ar: {
    ignore: "إن لم تطلب ذلك، يمكنك تجاهل هذه الرسالة.",
    signUp: {
      subject: "أكّد بريدك الإلكتروني في Byeletter",
      line: "أكّد عنوان بريدك الإلكتروني لإكمال إنشاء حسابك في Byeletter. يعمل الرابط لمدة 30 دقيقة.",
      label: "تأكيد البريد الإلكتروني",
    },
    alreadySignedUp: {
      subject: "لديك حساب في Byeletter بالفعل",
      line: "حاول أحدهم إنشاء حساب في Byeletter بعنوان البريد الإلكتروني هذا، وله حساب بالفعل.",
      label: "تسجيل الدخول",
    },
    reset: {
      subject: "إعادة تعيين كلمة المرور في Byeletter",
      line: "اختر كلمة مرور جديدة لحسابك في Byeletter. يعمل الرابط مرة واحدة فقط، ولمدة 30 دقيقة. جهّز رمز الاسترداد.",
      label: "إعادة تعيين كلمة المرور",
    },
    notice: {
      subject: "تغيّر حسابك في Byeletter",
      line: "إن لم تكن أنت من فعل ذلك، فأعد تعيين كلمة المرور الآن.",
      label: "إعادة تعيين كلمة المرور",
    },
  },
} satisfies Record<Locale, unknown>;

export const sendSignUp = (to: string, token: string, locale: Locale) => {
  const c = COPY[locale];
  return send(
    to,
    {
      subject: c.signUp.subject,
      lines: [c.signUp.line, c.ignore],
      action: { label: c.signUp.label, url: `${appOrigin()}/signup/finish#${token}` },
    },
    locale,
  );
};

export const sendAlreadySignedUp = (to: string, locale: Locale) => {
  const c = COPY[locale];
  return send(
    to,
    {
      subject: c.alreadySignedUp.subject,
      lines: [c.alreadySignedUp.line, c.ignore],
      action: { label: c.alreadySignedUp.label, url: `${appOrigin()}/signin` },
    },
    locale,
  );
};

export const sendReset = (to: string, token: string, locale: Locale) => {
  const c = COPY[locale];
  return send(
    to,
    {
      subject: c.reset.subject,
      lines: [c.reset.line, c.ignore],
      action: { label: c.reset.label, url: `${appOrigin()}/reset#${token}` },
    },
    locale,
  );
};

/** `what` is the English sentence the API also answers with; it is translated from the runtime catalog. */
export const sendSecurityNotice = (to: string, what: string, locale: Locale) => {
  const c = COPY[locale];
  return send(
    to,
    {
      subject: c.notice.subject,
      lines: [translateMessage(locale, what), c.notice.line],
      action: { label: c.notice.label, url: `${appOrigin()}/forgot` },
    },
    locale,
  ).catch(() => {});
};
