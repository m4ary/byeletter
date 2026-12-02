import { NextResponse } from "next/server";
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
  const user = findUser(email);
  if (user && mayEmail("reset", email)) {
    const token = await resetToken({ uid: user.id, email, version: user.version });
    void sendReset(email, token).catch(() => {}); // already logged, and waiting would reveal the account
  }
  return NextResponse.json({ ok: true });
});
