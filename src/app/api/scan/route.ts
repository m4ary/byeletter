import { NextResponse } from "next/server";
import { MAX_PER_FOLDER } from "@/lib/mail";
import { resumeScans, scanProgress, startScans } from "@/lib/scanner";
import { requireVault } from "@/lib/session";
import { accountIds } from "@/lib/store";

export async function GET() {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;
  resumeScans(vault);
  return NextResponse.json({ progress: scanProgress(accountIds(vault.uid)) });
}

/**
 * Start background scans. Body: { accountIds?: string[] (default: every mailbox),
 * scope: "inbox" | "all", limit?: number (newest messages per folder), full?: boolean }.
 * A mailbox scanned before with the same scope and at least this depth only reads newer mail,
 * unless `full` is set.
 */
export async function POST(request: Request) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const known = new Set(accountIds(vault.uid));
  const requested = Array.isArray(body.accountIds)
    ? body.accountIds.filter((id): id is string => typeof id === "string" && known.has(id))
    : [...known];
  const scope = body.scope === "all" ? "all" : "inbox";
  const limit = Math.min(Math.max(Number(body.limit) || 500, 1), MAX_PER_FOLDER);

  if (requested.length === 0) return NextResponse.json({ error: "No mailboxes to scan" }, { status: 400 });

  const queued = startScans(vault, requested, { scope, limit, full: body.full === true });
  return NextResponse.json({ queued, progress: scanProgress(accountIds(vault.uid)) }, { status: 202 });
}
