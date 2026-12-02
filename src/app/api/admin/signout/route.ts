import { NextResponse } from "next/server";
import { stopAdmin } from "@/lib/admin";
import { accountRoute } from "@/lib/request";

export const POST = accountRoute(async () => {
  await stopAdmin();
  return NextResponse.json({ ok: true });
});
