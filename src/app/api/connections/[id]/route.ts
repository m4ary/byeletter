import { NextResponse } from "next/server";
import { requireVault } from "@/lib/session";
import { dropGrant } from "@/lib/store";

/** Disconnect an AI app: its tokens stop working at once. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;
  dropGrant(vault.uid, (await params).id);
  return NextResponse.json({ ok: true });
}
