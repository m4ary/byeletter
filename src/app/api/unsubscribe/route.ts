import { NextResponse } from "next/server";
import { markSender, unsubscribeSender } from "@/lib/actions";
import { requireVault } from "@/lib/session";

/**
 * Body: { accountId, address, action?: "unsubscribe" | "mark-done" | "reset" }.
 * Unsubscribe links are read from the saved scan, never taken from the client.
 */
export async function POST(request: Request) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const accountId = typeof body?.accountId === "string" ? body.accountId : "";
  const address = typeof body?.address === "string" ? body.address : "";
  const action = body?.action ?? "unsubscribe";

  if (action === "reset" || action === "mark-done") {
    if (!markSender(vault, accountId, address, action)) return NextResponse.json({ error: "Newsletter not found" }, { status: 404 });
    return NextResponse.json(
      action === "reset" ? { ok: true } : { status: "done", method: "manual", detail: "Marked as unsubscribed." },
    );
  }
  const result = await unsubscribeSender(vault, accountId, address);
  return result.ok ? NextResponse.json(result.outcome) : NextResponse.json({ error: result.error }, { status: result.status });
}
