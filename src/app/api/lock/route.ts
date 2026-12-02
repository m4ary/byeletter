import { NextResponse } from "next/server";
import { clearFlow } from "@/lib/oauth-flow";
import { getSession } from "@/lib/session";

/** Lock the app: forgets the admin unlock and any signed-in mailbox. */
export async function POST() {
  const session = await getSession();
  session.destroy();
  await clearFlow();
  return NextResponse.json({ ok: true });
}
