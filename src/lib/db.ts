import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Everything about a mailbox is an encrypted box (see crypto.ts). Outside the boxes the database
 * only holds random ids, the kind of each box, what's needed to sign a user in, which scans are
 * waiting (scope and depth only), and when unsubscribe emails went out from each mailbox (times only).
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id           TEXT PRIMARY KEY,
  email_hash   TEXT NOT NULL UNIQUE,    -- keyed hash; the address itself is only in email_box
  email_box    BLOB NOT NULL,
  salt         BLOB NOT NULL,
  key_check    TEXT NOT NULL,           -- fingerprint of the current data key
  key_box      BLOB NOT NULL,           -- data key, wrapped by the password
  recovery_box BLOB NOT NULL,           -- data key, wrapped by the recovery code
  version      INTEGER NOT NULL         -- raised to end every session and reset link
);

CREATE TABLE IF NOT EXISTS boxes (
  user_id TEXT NOT NULL,
  kind    TEXT NOT NULL,                -- account | newsletters | unsubscribes | kept | grant
  id      TEXT NOT NULL,                -- mailbox id
  box     BLOB NOT NULL,
  PRIMARY KEY (user_id, kind, id)
);

CREATE TABLE IF NOT EXISTS daily_counts (
  day   TEXT NOT NULL,
  name  TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (day, name)
);

-- Scans waiting or running, so a restart can start them again. No key is kept here: a scan
-- restarts the next time its owner opens Byeletter.
CREATE TABLE IF NOT EXISTS scan_jobs (
  account_id TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL,
  job        TEXT NOT NULL,             -- random, so a finished scan only removes its own row
  all_folders INTEGER NOT NULL,         -- 1 when every folder is scanned
  depth      INTEGER NOT NULL,
  full       INTEGER NOT NULL,
  queued_at  INTEGER NOT NULL
);

-- AI apps a user connected (MCP). What the app is called is in an encrypted "grant" box.
CREATE TABLE IF NOT EXISTS ai_grants (
  id       TEXT PRIMARY KEY,
  user_id  TEXT NOT NULL,
  code     TEXT,                       -- one-time authorization code, until it is exchanged
  refresh  TEXT,                       -- the only refresh token that still works
  expires  INTEGER NOT NULL            -- unix seconds; a connection unused this long ends
);

-- When unsubscribe emails went out from a mailbox in the last day, so a restart can't lift the
-- limit, and whether its provider stopped it sending. Times and a reason only; who the emails
-- went to stays in the user's encrypted boxes.
CREATE TABLE IF NOT EXISTS send_pace (
  account_id   TEXT PRIMARY KEY,
  sends        TEXT NOT NULL,           -- JSON array of unix milliseconds
  paused_until INTEGER,
  reason       TEXT                     -- blocked | login | busy
);

CREATE TABLE IF NOT EXISTS ended_sessions (
  id      TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
`;

const globalForDb = globalThis as unknown as { byeletterDb?: DatabaseSync };

/** One connection per process; kept on globalThis because route bundles don't share module state. */
export function db(): DatabaseSync {
  if (!globalForDb.byeletterDb) {
    // Runtime-only location; tell Turbopack not to trace it into the build output.
    const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR || "data");
    mkdirSync(dir, { recursive: true });
    const conn = new DatabaseSync(path.join(dir, "byeletter.db"));
    // secure_delete overwrites removed data instead of only unlinking it.
    conn.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;");
    conn.exec(SCHEMA);
    globalForDb.byeletterDb = conn;
  }
  return globalForDb.byeletterDb;
}

export function transaction<T>(fn: () => T): T {
  const conn = db();
  conn.exec("BEGIN");
  try {
    const result = fn();
    conn.exec("COMMIT");
    return result;
  } catch (err) {
    conn.exec("ROLLBACK");
    throw err;
  }
}

/** Empty the write-ahead log, which otherwise keeps old copies of removed data for a while. */
export function scrub() {
  db().exec("PRAGMA wal_checkpoint(TRUNCATE)");
}
