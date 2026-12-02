import { NextResponse } from "next/server";
import { Gate } from "@/lib/limits";
import { count } from "@/lib/metrics";
import { take } from "@/lib/rate-limit";
import { requireVault } from "@/lib/session";
import { clearUnsubscribe, getAccount, getNewsletterMethods, recordUnsubscribe, saveRefreshToken } from "@/lib/store";
import { unsubscribe } from "@/lib/unsubscribe";
import type { UnsubscribeOutcome } from "@/lib/types";

/** Unsubscribing makes the server contact others, so it is limited per user and overall. */
const PER_HOUR = 500;
const sending = new Gate(20, 200);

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

  const methods = accountId && address ? getNewsletterMethods(vault, accountId, address) : null;
  if (!methods) return NextResponse.json({ error: "Newsletter not found" }, { status: 404 });

  if (action === "reset") {
    clearUnsubscribe(vault, accountId, address);
    return NextResponse.json({ ok: true });
  }

  let outcome: UnsubscribeOutcome;
  if (action === "mark-done") {
    outcome = { status: "done", method: "manual", detail: "Marked as unsubscribed." };
  } else {
    if (!take(`unsubscribe:${vault.uid}`, PER_HOUR, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many at once. Try again in an hour." }, { status: 429 });
    }
    try {
      const account = getAccount(vault, accountId);
      if (!account) return NextResponse.json({ error: "Mailbox not found" }, { status: 404 });
      const result = await sending.run(() =>
        unsubscribe(account, methods, (a, replaces) => saveRefreshToken(vault, accountId, a, replaces)),
      );
      if (!result) return NextResponse.json({ error: "The server is busy. Try again in a moment." }, { status: 503 });
      outcome = result;
    } catch (err) {
      outcome = { status: "failed", detail: (err as Error).message };
    }
  }

  if (action !== "mark-done") count(`unsubscribe:${outcome.status}`);
  recordUnsubscribe(vault, accountId, address, outcome);
  return NextResponse.json(outcome);
}
