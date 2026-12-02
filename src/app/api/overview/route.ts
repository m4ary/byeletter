import { NextResponse } from "next/server";
import { getOverview } from "@/lib/overview";
import { requireVault } from "@/lib/session";

export async function GET() {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;
  return NextResponse.json(getOverview(vault));
}
