import { NextResponse } from "next/server";
import { BusyError, normalizeEmail } from "@/lib/crypto";
import { mayTry } from "@/lib/client-limit";
import { count } from "@/lib/metrics";
import { passwordBucket, refundAttempt, rememberDevice, strangerId, takeAttempt } from "@/lib/password-limit";
import { accountRoute, errorResponse } from "@/lib/request";
import { startSession } from "@/lib/session";
import { findUser, MAX_PASSWORD_LENGTH, signIn } from "@/lib/users";

export const POST = accountRoute(async (body) => {
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password || password.length > MAX_PASSWORD_LENGTH) {
    return errorResponse("Wrong email or password.", 401);
  }

  const { bucket, known } = await passwordBucket(findUser(email)?.id ?? strangerId(email));
  if ((!known && !(await mayTry("sign-in", 60))) || !takeAttempt(bucket)) {
    return errorResponse("Too many attempts. Try again in a few minutes.", 429);
  }

  const user = await signIn(email, password, known ? "trusted" : "stranger").catch((err) => {
    if (err instanceof BusyError) refundAttempt(bucket);
    throw err;
  });
  if (!user) return errorResponse("Wrong email or password.", 401);

  refundAttempt(bucket);
  count("sign-in");
  await startSession(user);
  await rememberDevice(user.vault.uid);
  return NextResponse.json({ ok: true });
});
