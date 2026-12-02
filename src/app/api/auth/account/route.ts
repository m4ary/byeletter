import { NextResponse } from "next/server";
import { getLocale } from "@/i18n/server";
import { sendSecurityNotice } from "@/lib/mailer";
import { count } from "@/lib/metrics";
import { passwordBucket, refundAttempt, takeAttempt } from "@/lib/password-limit";
import { accountRoute, errorResponse } from "@/lib/request";
import { getSession, startSession, stopSession, vaultFromSession } from "@/lib/session";
import {
  checkPassword,
  deleteUser,
  endSessions,
  MAX_PASSWORD_LENGTH,
  parsePassword,
  replaceKeys,
  userEmail,
} from "@/lib/users";

/**
 * Account settings. Body: { action: "password" | "recovery" | "sign-out-everywhere" | "delete",
 * password, newPassword? }. The current password is required, so an unattended browser isn't enough.
 */
export const POST = accountRoute(async (body) => {
  const session = await getSession();
  const vault = vaultFromSession(session);
  if (!vault || !session.v) return errorResponse("Signed out", 401);
  const version = session.v;

  const password = typeof body.password === "string" ? body.password.slice(0, MAX_PASSWORD_LENGTH + 1) : "";
  const newPassword = body.action === "password" ? parsePassword(body.newPassword) : password;
  if (typeof newPassword !== "string") return errorResponse(newPassword.error, 400);

  const { bucket } = await passwordBucket(vault.uid);
  if (!takeAttempt(bucket)) return errorResponse("Too many attempts. Try again in a few minutes.", 429);
  if (password.length > MAX_PASSWORD_LENGTH || !(await checkPassword(vault.uid, password, version))) {
    return errorResponse("Wrong password.", 401);
  }
  refundAttempt(bucket);
  // checkPassword confirmed the session just now; nothing below may await before acting on that,
  // except replaceKeys, which checks the version again as it writes.

  switch (body.action) {
    case "password":
    case "recovery": {
      const email = userEmail(vault);
      const user = await replaceKeys(vault.uid, version, email, newPassword, vault);
      if (!user) return errorResponse("Signed out", 401);
      await startSession(user);
      void sendSecurityNotice(
        email,
        body.action === "password"
          ? "Your password was changed and your recovery code replaced. All other sessions were signed out."
          : "Your recovery code was replaced. All other sessions were signed out.",
        await getLocale(),
      );
      return NextResponse.json({ recoveryCode: user.recoveryCode });
    }
    case "sign-out-everywhere":
      endSessions(vault.uid);
      await stopSession();
      return NextResponse.json({ ok: true });
    case "delete":
      deleteUser(vault.uid);
      count("account:deleted");
      await stopSession();
      return NextResponse.json({ ok: true });
    default:
      return errorResponse("Unknown action", 400);
  }
});
