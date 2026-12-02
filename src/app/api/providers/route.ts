import { NextResponse } from "next/server";
import { accountsEnabled } from "@/lib/auth-config";
import { availableProviders } from "@/lib/providers";
import { requireVault } from "@/lib/session";

/** Provider presets for `providerId` when adding a mailbox through the API. */
export async function GET() {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;

  return NextResponse.json({
    providers: availableProviders(accountsEnabled()).map((p) => ({
      id: p.id,
      name: p.name,
      domains: p.domains,
      protocols: p.id === "custom" ? ["imap", "pop3"] : (["imap", "pop3"] as const).filter((proto) => p[proto]),
      smtp: p.id === "custom" ? "optional" : Boolean(p.smtp),
      note: p.note ?? null,
    })),
  });
}
