import { NextResponse, type NextRequest } from "next/server";
import { count } from "@/lib/metrics";
import { forgetOutbox } from "@/lib/outbox";
import { forgetProgress } from "@/lib/scanner";
import { requireVault } from "@/lib/session";
import { accountIds, deleteAccount, renameAccount } from "@/lib/store";

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/accounts/[id]">) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as { label?: unknown } | null;
  const label = typeof body?.label === "string" ? body.label.trim().slice(0, 80) : "";
  if (!label) return NextResponse.json({ error: "Label is required" }, { status: 400 });
  renameAccount(vault, id, label);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/accounts/[id]">) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;
  const { id } = await ctx.params;
  // Only the owner of a mailbox may stop its scan.
  if (!accountIds(vault.uid).includes(id)) return NextResponse.json({ ok: true });
  forgetProgress(id);
  forgetOutbox(id);
  deleteAccount(vault, id);
  count("mailbox:removed");
  return NextResponse.json({ ok: true });
}
