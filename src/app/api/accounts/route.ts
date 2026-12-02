import { NextResponse } from "next/server";
import { parseAccountInput } from "@/lib/account-input";
import { verifyAccount } from "@/lib/mail";
import { count } from "@/lib/metrics";
import { take } from "@/lib/rate-limit";
import { startScans } from "@/lib/scanner";
import { accountsEnabled } from "@/lib/auth-config";
import { requireVault } from "@/lib/session";
import { accountRefusal, createAccount, listAccounts } from "@/lib/store";

export async function GET() {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;
  return NextResponse.json({ accounts: listAccounts(vault) });
}

/**
 * Add a mailbox: verify the login, save it encrypted, and start a first scan.
 * Body: see parseAccountInput, plus optional `scan`: "inbox" (default), "all" or false.
 */
export async function POST(request: Request) {
  const vault = await requireVault();
  if (vault instanceof NextResponse) return vault;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const parsed = parseAccountInput(body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const refusal = accountRefusal(vault, parsed.account);
  if (refusal) return NextResponse.json({ error: refusal }, { status: 409 });

  // Every try is a login at someone's mail server, so it can't be used to guess passwords there.
  if (accountsEnabled() && !take(`add-mailbox:${vault.uid}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many tries. Wait an hour and try again." }, { status: 429 });
  }

  try {
    await verifyAccount(parsed.account);
  } catch (err) {
    // 422, not 401: the request was authorised but the mailbox login failed.
    return NextResponse.json({ error: (err as Error).message }, { status: 422 });
  }

  const created = createAccount(vault, parsed.account, parsed.label);
  if ("error" in created) return NextResponse.json({ error: created.error }, { status: 409 });
  const { id } = created;
  count("mailbox:added:password");
  const scan = body.scan === false ? null : body.scan === "all" ? "all" : "inbox";
  if (scan) startScans(vault, [id], { scope: scan, limit: 500 });
  const account = listAccounts(vault).find((a) => a.id === id);
  return NextResponse.json({ id, account, scanning: scan ?? false }, { status: 201 });
}
