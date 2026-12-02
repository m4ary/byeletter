import { NextResponse } from "next/server";
import { getLocale } from "@/i18n/server";
import { sendSecurityNotice } from "@/lib/mailer";
import { count } from "@/lib/metrics";
import { passwordBucket, refundAttempt, rememberDevice, takeAttempt } from "@/lib/password-limit";
import { accountRoute, errorResponse } from "@/lib/request";
import { startSession } from "@/lib/session";
import { openResetToken } from "@/lib/tokens";
import { parsePassword, recover, replaceKeys, userVersion } from "@/lib/users";

const EXPIRED = "This link has expired or was already used. Ask for a new one.";

/**
 * Choose a new password, with the recovery code to keep the data, or `erase: true` to start over.
 * Either way the key and recovery code are replaced and every other session ends.
 */
export const POST = accountRoute(async (body) => {
  const token = await openResetToken(body.token);
  if (!token || userVersion(token.uid) !== token.version) return errorResponse(EXPIRED, 400);
  const password = parsePassword(body.password);
  if (typeof password !== "string") return errorResponse(password.error, 400);

  const { bucket } = await passwordBucket(`recovery:${token.uid}`);
  if (!takeAttempt(bucket)) return errorResponse("Too many attempts. Try again in a few minutes.", 429);

  const erase = body.erase === true;
  const from = erase ? null : recover(token.uid, typeof body.recoveryCode === "string" ? body.recoveryCode : "");
  if (!erase && !from) return errorResponse("That recovery code isn't right.", 401);

  const user = await replaceKeys(token.uid, token.version, token.email, password, from);
  if (!user) return errorResponse(EXPIRED, 400);
  refundAttempt(bucket);
  count("password:reset");
  await startSession(user);
  await rememberDevice(token.uid);
  void sendSecurityNotice(
    token.email,
    erase
      ? "Your password was reset and your saved data was erased."
      : "Your password was reset with your recovery code, which has been replaced.",
    await getLocale(),
  );
  return NextResponse.json({ recoveryCode: user.recoveryCode });
});
