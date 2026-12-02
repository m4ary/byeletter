import { NextResponse } from "next/server";
import { clearFlow } from "@/lib/oauth-flow";
import { accountRoute } from "@/lib/request";
import { stopSession } from "@/lib/session";

export const POST = accountRoute(async () => {
  await stopSession();
  await clearFlow();
  return NextResponse.json({ ok: true });
});
