import { NextResponse } from "next/server";
import { count } from "@/lib/metrics";
import { rememberDevice } from "@/lib/password-limit";
import { accountRoute, errorResponse } from "@/lib/request";
import { startSession } from "@/lib/session";
import { openSignUpToken } from "@/lib/tokens";
import { createUser, findUser, parsePassword } from "@/lib/users";

const TAKEN = "This email already has an account. Sign in instead.";

/** Create the account. The token proves the person choosing the password reads that mailbox. */
export const POST = accountRoute(async (body) => {
  const token = await openSignUpToken(body.token);
  if (!token) return errorResponse("This link has expired. Sign up again to get a new one.", 400);
  if (body.agree !== true) return errorResponse("Agree to the Terms of Service and Privacy Policy to continue.", 400);
  const password = parsePassword(body.password);
  if (typeof password !== "string") return errorResponse(password.error, 400);
  if (findUser(token.email)) return errorResponse(TAKEN, 409);

  const user = await createUser(token.email, password);
  if (!user) return errorResponse(TAKEN, 409);
  count("sign-up:completed");
  await startSession(user);
  await rememberDevice(user.vault.uid);
  return NextResponse.json({ recoveryCode: user.recoveryCode }, { status: 201 });
});
