import { NextResponse } from "next/server";
import { listConnections, mcpEnabled, mcpUrl } from "@/lib/ai-auth";
import { requireVault } from "@/lib/session";

/** AI apps connected to this account, and the address to connect new ones. */
export async function GET() {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;
  if (!mcpEnabled()) return NextResponse.json({ enabled: false, url: null, connections: [] });
  return NextResponse.json({ enabled: true, url: mcpUrl(), connections: listConnections(vault) });
}
