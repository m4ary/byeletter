import { NextResponse } from "next/server";
import { getLocale } from "@/i18n/server";
import { mayTry } from "@/lib/client-limit";
import { normalizeEmail } from "@/lib/crypto";
import { mayEmail, sendAlreadySignedUp, sendSignUp } from "@/lib/mailer";
import { count } from "@/lib/metrics";
import { accountRoute, errorResponse } from "@/lib/request";
import { signUpToken } from "@/lib/tokens";
import { findUser } from "@/lib/users";

/** Email a confirmation link. The answer is the same whether or not the address has an account. */
export const POST = accountRoute(async (body) => {
  const email = normalizeEmail(body.email);
  if (!email) return errorResponse("Enter a valid email address.", 400);
  if (!(await mayTry("mail", 10)) || !mayEmail("sign-up", email)) {
    return errorResponse("Too many emails sent. Try again in an hour.", 429);
  }
  // In the language of the page that asked for it.
  const locale = await getLocale();
  if (findUser(email)) await sendAlreadySignedUp(email, locale);
  else await sendSignUp(email, await signUpToken(email), locale);
  count("sign-up:requested");
  return NextResponse.json({ ok: true });
});
