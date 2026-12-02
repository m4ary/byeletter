import "server-only";
import { describeError, scanAccount } from "./mail";
import { accountsEnabled } from "./auth-config";
import type { Vault } from "./crypto";
import { count } from "./metrics";
import { getAccount, saveRefreshToken, saveScanError, saveScanResult } from "./store";
import type { ScanProgress, ScanScope } from "./types";

/** Scans run in the background; several mailboxes at once, one connection each. */
const CONCURRENCY = 3;

interface Job {
  /** Holds the user's key in memory until their scan is done */
  vault: Vault;
  accountId: string;
  scope: ScanScope;
  limit: number;
}

interface ScannerState {
  progress: Map<string, ScanProgress>;
  queue: Job[];
  running: number;
  /** Scans running per user */
  perUser: Map<string, number>;
}

// Kept on globalThis so every route bundle in this process sees the same scanner.
const g = globalThis as unknown as { byeletterScanner?: ScannerState };
const state: ScannerState = (g.byeletterScanner ??= { progress: new Map(), queue: [], running: 0, perUser: new Map() });

/** Progress of the given mailboxes only; ids come from the user's own list. */
export function scanProgress(accountIds: string[]): Record<string, ScanProgress> {
  return Object.fromEntries(accountIds.flatMap((id) => (state.progress.has(id) ? [[id, state.progress.get(id)!]] : [])));
}

export function isBusy(accountId: string): boolean {
  const p = state.progress.get(accountId);
  return p?.state === "queued" || p?.state === "scanning";
}

/** Queue scans; mailboxes already queued or scanning are skipped. Returns the ids that were queued. */
export function startScans(vault: Vault, accountIds: string[], scope: ScanScope, limit: number): string[] {
  const queued: string[] = [];
  for (const accountId of accountIds) {
    if (isBusy(accountId)) continue;
    state.progress.set(accountId, { state: "queued", scope, scanned: 0 });
    state.queue.push({ vault, accountId, scope, limit });
    queued.push(accountId);
  }
  pump();
  return queued;
}

export function forgetProgress(accountId: string) {
  state.queue = state.queue.filter((j) => j.accountId !== accountId);
  state.progress.delete(accountId);
}

function pump() {
  // With several users, one of them mustn't keep the others waiting.
  const perUser = accountsEnabled() ? 1 : CONCURRENCY;
  const count = (uid: string) => state.perUser.get(uid) ?? 0;
  while (state.running < CONCURRENCY) {
    const index = state.queue.findIndex((j) => count(j.vault.uid) < perUser);
    if (index === -1) return;
    const [job] = state.queue.splice(index, 1);
    const { uid } = job.vault;
    state.running++;
    state.perUser.set(uid, count(uid) + 1);
    run(job).finally(() => {
      state.running--;
      if (count(uid) <= 1) state.perUser.delete(uid);
      else state.perUser.set(uid, count(uid) - 1);
      pump();
    });
  }
}

async function run({ vault, accountId, scope: requestedScope, limit }: Job) {
  const progress: ScanProgress = { state: "scanning", scope: requestedScope, scanned: 0 };
  state.progress.set(accountId, progress);
  try {
    const account = getAccount(vault, accountId);
    if (!account) {
      state.progress.delete(accountId);
      return;
    }
    // POP3 only has an inbox, whatever was asked for.
    const scope: ScanScope = account.protocol === "pop3" ? "inbox" : requestedScope;
    progress.scope = scope;
    const result = await scanAccount(account, {
      scope,
      limit,
      onProgress: (u) => Object.assign(progress, u),
      save: (updated, replaces) => saveRefreshToken(vault, accountId, updated, replaces),
    });
    // The mailbox may have been removed while scanning.
    if (!state.progress.has(accountId)) return;
    count("scan:done");
    saveScanResult(vault, accountId, scope, result.scanned, result.newsletters);
    state.progress.set(accountId, { ...progress, state: "done", scanned: result.scanned, folder: undefined });
  } catch (err) {
    const message = err instanceof Error && err.message.startsWith("Saved credentials") ? err.message : describeError(err);
    if (!state.progress.has(accountId)) return;
    count("scan:failed");
    try {
      saveScanError(vault, accountId, message);
    } catch {
      // account was deleted
    }
    state.progress.set(accountId, { ...progress, state: "error", error: message });
  }
}
