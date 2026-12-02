import { NextResponse } from "next/server";
import { requireVault } from "@/lib/session";
import { getNewsletterMethods, setKept } from "@/lib/store";

/**
 * Mark a newsletter as one to stay subscribed to, or undo that.
 * Body: { accountId, address, keep?: boolean (default true) }.
 */
export async function POST(request: Request) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const accountId = typeof body?.accountId === "string" ? body.accountId : "";
  const address = typeof body?.address === "string" ? body.address : "";
  // Only senders from the saved scan, so the list can't be filled with anything else.
  if (!accountId || !address || !getNewsletterMethods(vault, accountId, address)) {
    return NextResponse.json({ error: "Newsletter not found" }, { status: 404 });
  }
  const keep = body?.keep !== false;
  setKept(vault, accountId, address, keep);
  return NextResponse.json({ ok: true, kept: keep });
}
