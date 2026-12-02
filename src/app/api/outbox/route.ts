import { NextResponse } from "next/server";
import { cancelQueued, resumeNow } from "@/lib/outbox";
import { requireVault } from "@/lib/session";
import { accountIds } from "@/lib/store";

/**
 * Unsubscribe emails waiting to go out from one mailbox.
 * Body: { accountId, action: "resume" (try the next one within a minute, e.g. after unblocking the mailbox)
 *   | "cancel" (give up every waiting one; those senders go back to review) }.
 */
export async function POST(request: Request) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const accountId = typeof body?.accountId === "string" ? body.accountId : "";
  if (!accountIds(vault.uid).includes(accountId)) return NextResponse.json({ error: "Mailbox not found" }, { status: 404 });
  if (body?.action === "resume") {
    resumeNow(vault, accountId);
    return NextResponse.json({ ok: true });
  }
  if (body?.action === "cancel") return NextResponse.json({ ok: true, cancelled: cancelQueued(vault, accountId) });
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
