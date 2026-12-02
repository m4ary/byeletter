import "server-only";
import { randomUUID } from "node:crypto";
import { usableCursor } from "./cursor";
import { describeError, scanAccount } from "./mail";
import { accountsEnabled } from "./auth-config";
import type { Vault } from "./crypto";
import { db } from "./db";
import { count } from "./metrics";
import { accountIds, getScanState, saveRefreshToken, saveScanError, saveScanResult } from "./store";
import type { ScanProgress, ScanScope } from "./types";

/** Scans run in the background; several mailboxes at once, one connection each. */
const CONCURRENCY = 3;

/** A scan its owner hasn't come back for after a restart is dropped after this long. */
const FORGET_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export interface ScanRequest {
  scope: ScanScope;
  limit: number;
  /** Read the newest messages again even if the last scan left a cursor */
  full?: boolean;
}

interface Job extends ScanRequest {
  /** Holds the user's key in memory until their scan is done */
  vault: Vault;
  accountId: string;
  job: string;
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

function enqueue(vault: Vault, accountId: string, request: ScanRequest, job: string, resumed = false) {
  state.progress.set(accountId, { state: "queued", scope: request.scope, limit: request.limit, scanned: 0, resumed });
  state.queue.push({ vault, accountId, job, ...request });
}

/** Queue scans; mailboxes already queued or scanning are skipped. Returns the ids that were queued. */
export function startScans(vault: Vault, accountIds: string[], request: ScanRequest): string[] {
  const queued: string[] = [];
  const save = db().prepare(
    `INSERT OR REPLACE INTO scan_jobs (account_id, user_id, job, all_folders, depth, full, queued_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const accountId of accountIds) {
    if (isBusy(accountId)) continue;
    const job = randomUUID();
    save.run(accountId, vault.uid, job, request.scope === "all" ? 1 : 0, request.limit, request.full ? 1 : 0, Date.now());
    enqueue(vault, accountId, request, job);
    queued.push(accountId);
  }
  pump();
  return queued;
}

/**
 * Start again the scans a restart interrupted. Their owner's key is only in memory, so this
 * waits until the owner opens Byeletter again.
 */
export function resumeScans(vault: Vault) {
  const conn = db();
  conn.prepare("DELETE FROM scan_jobs WHERE queued_at < ?").run(Date.now() - FORGET_AFTER_MS);
  const rows = conn.prepare("SELECT * FROM scan_jobs WHERE user_id = ?").all(vault.uid);
  if (rows.length === 0) return;
  const owned = new Set(accountIds(vault.uid));
  let added = false;
  for (const row of rows) {
    const accountId = String(row.account_id);
    if (!owned.has(accountId)) {
      conn.prepare("DELETE FROM scan_jobs WHERE account_id = ?").run(accountId);
      continue;
    }
    // Queued or running in this process already, or finished since.
    if (state.progress.has(accountId)) continue;
    const request: ScanRequest = {
      scope: Number(row.all_folders) === 1 ? "all" : "inbox",
      limit: Number(row.depth),
      full: Number(row.full) === 1,
    };
    enqueue(vault, accountId, request, String(row.job), true);
    added = true;
  }
  if (added) pump();
}

function finished(accountId: string, job: string) {
  db().prepare("DELETE FROM scan_jobs WHERE account_id = ? AND job = ?").run(accountId, job);
}

export function forgetProgress(accountId: string) {
  state.queue = state.queue.filter((j) => j.accountId !== accountId);
  state.progress.delete(accountId);
  db().prepare("DELETE FROM scan_jobs WHERE account_id = ?").run(accountId);
}

/** Drop every scan of a user, e.g. when their key changes. */
export function forgetUserScans(uid: string) {
  for (const accountId of accountIds(uid)) forgetProgress(accountId);
  db().prepare("DELETE FROM scan_jobs WHERE user_id = ?").run(uid);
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

async function run({ vault, accountId, job, scope: requestedScope, limit, full }: Job) {
  const queued = state.progress.get(accountId);
  const progress: ScanProgress = { state: "scanning", scope: requestedScope, limit, scanned: 0, resumed: queued?.resumed };
  state.progress.set(accountId, progress);
  try {
    const saved = getScanState(vault, accountId);
    if (!saved) {
      state.progress.delete(accountId);
      finished(accountId, job);
      return;
    }
    const { credentials: account, cursor } = saved;
    // POP3 only has an inbox, whatever was asked for.
    const scope: ScanScope = account.protocol === "pop3" ? "inbox" : requestedScope;
    progress.scope = scope;
    const from = full || account.protocol === "pop3" ? null : usableCursor(cursor, account.protocol, scope, limit);
    progress.kind = from ? "new" : "full";
    const result = await scanAccount(account, {
      scope,
      limit,
      cursor: from,
      onProgress: (u) => Object.assign(progress, u),
      save: (updated, replaces) => saveRefreshToken(vault, accountId, updated, replaces),
    });
    // The mailbox may have been removed while scanning.
    if (state.progress.get(accountId) !== progress) return;
    count("scan:done");
    saveScanResult(vault, accountId, { scope, limit, ...result });
    state.progress.set(accountId, {
      ...progress,
      state: "done",
      kind: result.kind,
      scanned: result.scanned,
      folder: undefined,
    });
  } catch (err) {
    const message = err instanceof Error && err.message.startsWith("Saved credentials") ? err.message : describeError(err);
    if (state.progress.get(accountId) !== progress) return;
    count("scan:failed");
    try {
      saveScanError(vault, accountId, message);
    } catch {
      // account was deleted
    }
    state.progress.set(accountId, { ...progress, state: "error", error: message });
  } finally {
    finished(accountId, job);
  }
}
