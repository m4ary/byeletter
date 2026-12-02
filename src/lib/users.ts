import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import {
  emailHash,
  keyCheck,
  newRecoveryCode,
  openBox,
  pretendToCheckPassword,
  sealBox,
  unwrapWithPassword,
  unwrapWithRecovery,
  wrapWithPassword,
  wrapWithRecovery,
  type Lane,
  type Vault,
} from "./crypto";
import { db, scrub, transaction } from "./db";
import { forgetUserOutbox } from "./outbox";
import { forgetUserScans } from "./scanner";
import { deleteAllBoxes, dropGrants, rekeyBoxes } from "./store";

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 256;

interface UserRow {
  id: string;
  email_box: Uint8Array;
  salt: Uint8Array;
  key_box: Uint8Array;
  recovery_box: Uint8Array;
  version: number;
}

export interface SignedIn {
  vault: Vault;
  version: number;
}

export type NewKeys = SignedIn & { recoveryCode: string };

export function parsePassword(value: unknown): string | { error: string } {
  if (typeof value !== "string" || value.length < MIN_PASSWORD_LENGTH) {
    return { error: `Use a password of at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (value.length > MAX_PASSWORD_LENGTH) return { error: "That password is too long." };
  return value;
}

const byId = (id: string) => db().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;

export function findUser(email: string): { id: string; version: number } | null {
  const row = db().prepare("SELECT id, version FROM users WHERE email_hash = ?").get(emailHash(email));
  return row ? { id: String(row.id), version: Number(row.version) } : null;
}

export function userVersion(id: string): number | null {
  const row = db().prepare("SELECT version FROM users WHERE id = ?").get(id);
  return row ? Number(row.version) : null;
}

/** Create a user whose email has been verified. Null if the email was taken in the meantime. */
export async function createUser(email: string, password: string): Promise<NewKeys | null> {
  const vault: Vault = { uid: randomUUID(), key: randomBytes(32) };
  const recoveryCode = newRecoveryCode();
  const { salt, box } = await wrapWithPassword(vault, password);
  const result = db()
    .prepare(
      `INSERT OR IGNORE INTO users (id, email_hash, email_box, salt, key_check, key_box, recovery_box, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    )
    .run(
      vault.uid,
      emailHash(email),
      sealBox(vault, "email", vault.uid, email),
      salt,
      keyCheck(vault),
      box,
      wrapWithRecovery(vault, recoveryCode),
    );
  return result.changes === 1 ? { vault, version: 1, recoveryCode } : null;
}

/** Null when the email has no account or the password is wrong; both take equally long. */
export async function signIn(email: string, password: string, lane: Lane): Promise<SignedIn | null> {
  const row = db().prepare("SELECT * FROM users WHERE email_hash = ?").get(emailHash(email)) as UserRow | undefined;
  if (!row) {
    await pretendToCheckPassword(password, lane);
    return null;
  }
  const vault = await unwrapWithPassword(row.id, password, row.salt, row.key_box, lane);
  // The password may have been changed while this one was being checked.
  return vault && userVersion(row.id) === Number(row.version) ? { vault, version: Number(row.version) } : null;
}

/** For someone signed in. False too when their session ended while the password was being checked. */
export async function checkPassword(id: string, password: string, version: number): Promise<boolean> {
  const row = byId(id);
  if (!row || Number(row.version) !== version) return false;
  const vault = await unwrapWithPassword(id, password, row.salt, row.key_box, "trusted");
  return vault !== null && userVersion(id) === version;
}

export function userEmail(vault: Vault): string {
  const row = byId(vault.uid);
  return row ? openBox<string>(vault, "email", vault.uid, row.email_box) : "";
}

/**
 * Give a user a new data key, password and recovery code. With `from`, everything saved is
 * re-encrypted; without it (password and recovery code both lost) nothing can open the old data, so
 * it is deleted. A new key every time means an old password or code plus an old backup never opens
 * newer data. All other sessions and reset links end. Null if the account has changed since `version`.
 */
export async function replaceKeys(
  id: string,
  version: number,
  email: string,
  password: string,
  from: Vault | null,
): Promise<NewKeys | null> {
  const vault: Vault = { uid: id, key: randomBytes(32) };
  const recoveryCode = newRecoveryCode();
  const { salt, box } = await wrapWithPassword(vault, password);
  const done = transaction(() => {
    const { changes } = db()
      .prepare(
        `UPDATE users SET email_box = ?, salt = ?, key_check = ?, key_box = ?, recovery_box = ?, version = version + 1
         WHERE id = ? AND version = ?`,
      )
      .run(
        sealBox(vault, "email", id, email),
        salt,
        keyCheck(vault),
        box,
        wrapWithRecovery(vault, recoveryCode),
        id,
        version,
      );
    if (changes !== 1) return false;
    if (from) rekeyBoxes(from, vault);
    else deleteAllBoxes(id);
    return true;
  });
  if (!done) return null;
  forgetUserScans(id);
  forgetUserOutbox(id);
  dropGrants(id);
  scrub();
  return { vault, version: version + 1, recoveryCode };
}

export function endSessions(id: string) {
  db().prepare("UPDATE users SET version = version + 1 WHERE id = ?").run(id);
  dropGrants(id);
}

/** Remember that one session was signed out, until it would have expired anyway. */
export function endSession(sessionId: string, ttlSeconds: number) {
  const now = Math.floor(Date.now() / 1000);
  db().prepare("DELETE FROM ended_sessions WHERE expires < ?").run(now);
  db().prepare("INSERT OR IGNORE INTO ended_sessions (id, expires) VALUES (?, ?)").run(sessionId, now + ttlSeconds + 60);
}

export function sessionEnded(sessionId: string): boolean {
  return Boolean(db().prepare("SELECT 1 FROM ended_sessions WHERE id = ?").get(sessionId));
}

/** Open a vault with the recovery code. Null when the code is wrong. */
export function recover(id: string, code: string): Vault | null {
  const row = byId(id);
  return row ? unwrapWithRecovery(id, code, row.recovery_box) : null;
}

export function deleteUser(id: string) {
  forgetUserScans(id);
  forgetUserOutbox(id, true);
  dropGrants(id);
  transaction(() => {
    deleteAllBoxes(id);
    db().prepare("DELETE FROM users WHERE id = ?").run(id);
  });
  scrub();
}
