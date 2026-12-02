import { NextResponse } from "next/server";
import { accountsEnabled, adminPassword } from "@/lib/auth-config";
import { checkAdminPassword, getSession } from "@/lib/session";
import { OWNER } from "@/lib/crypto";
import { passwordBucket, refundAttempt, rememberDevice, takeAttempt } from "@/lib/password-limit";

export async function POST(request: Request) {
  if (accountsEnabled()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!adminPassword()) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not set on the server. Set it and restart the app." },
      { status: 503 },
    );
  }

  const { bucket } = await passwordBucket(OWNER);
  const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";

  if (!takeAttempt(bucket)) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  if (!checkAdminPassword(password)) {
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  refundAttempt(bucket);
  const session = await getSession();
  session.admin = true;
  await session.save();
  await rememberDevice(OWNER);
  return NextResponse.json({ ok: true });
}
