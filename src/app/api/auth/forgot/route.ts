import { NextResponse } from "next/server";
import { getLocale } from "@/i18n/server";
import { mayTry } from "@/lib/client-limit";
import { normalizeEmail } from "@/lib/crypto";
import { mayEmail, sendReset } from "@/lib/mailer";
import { accountRoute, errorResponse } from "@/lib/request";
import { resetToken } from "@/lib/tokens";
import { findUser } from "@/lib/users";

/** Email a reset link, if there is such an account. The answer and its timing don't reveal that. */
export const POST = accountRoute(async (body) => {
  const email = normalizeEmail(body.email);
  if (!email) return errorResponse("Enter a valid email address.", 400);
  if (!(await mayTry("mail", 10))) return errorResponse("Too many emails sent. Try again in an hour.", 429);
  // Read before the lookup, so the timing stays the same with or without an account.
  const locale = await getLocale();
  const user = findUser(email);
  if (user && mayEmail("reset", email)) {
    const token = await resetToken({ uid: user.id, email, version: user.version });
    void sendReset(email, token, locale).catch(() => {}); // already logged, and waiting would reveal the account
  }
  return NextResponse.json({ ok: true });
});
