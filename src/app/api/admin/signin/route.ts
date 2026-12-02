import { NextResponse } from "next/server";
import { adminPageEnabled, startAdmin } from "@/lib/admin";
import { mayTry } from "@/lib/client-limit";
import { passwordBucket, refundAttempt, rememberDevice, takeAttempt } from "@/lib/password-limit";
import { accountRoute, errorResponse } from "@/lib/request";
import { checkAdminPassword } from "@/lib/session";

const WHO = "admin";

export const POST = accountRoute(async (body) => {
  if (!adminPageEnabled()) return errorResponse("Not found", 404);
  const { bucket, known } = await passwordBucket(WHO, "admin");
  if ((!known && !(await mayTry("admin", 30))) || !takeAttempt(bucket)) {
    return errorResponse("Too many attempts. Try again in a few minutes.", 429);
  }
  if (!checkAdminPassword(typeof body.password === "string" ? body.password : "")) {
    await new Promise((r) => setTimeout(r, 500));
    return errorResponse("Wrong password.", 401);
  }
  refundAttempt(bucket);
  await startAdmin();
  await rememberDevice(WHO, "admin");
  return NextResponse.json({ ok: true });
});
