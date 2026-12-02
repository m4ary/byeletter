import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  scrypt,
  type ScryptOptions,
} from "node:crypto";
import { sessionPassword } from "./auth-config";
import { Gate } from "./limits";

/**
 * Whose data is being read or written, and the key that opens it.
 *
 * In accounts mode the key is random per user. The server only stores it wrapped by a key derived
 * from the user's password (and again by their recovery code), so neither the database nor the
 * server's secrets are enough to read anything. The unwrapped key travels in the user's own
 * encrypted session cookie and is in server memory only while handling their requests and scans.
 *
 * In single-user mode there is one vault, whose key is derived from the server's secret.
 */
export interface Vault {
  uid: string;
  key: Buffer;
}

const VERSION = 1;
const PAD = 1024;

function encrypt(key: Buffer, aad: string, plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad));
  const data = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), data]);
}

/** Throws if the key is wrong or the data was changed or moved. */
function decrypt(key: Buffer, aad: string, box: Uint8Array): Buffer {
  const raw = Buffer.from(box);
  if (raw.length < 29 || raw[0] !== VERSION) throw new Error("Unknown encryption format");
  const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(1, 13), { authTagLength: 16 });
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(raw.subarray(13, 29));
  return Buffer.concat([decipher.update(raw.subarray(29)), decipher.final()]);
}

/** The owner, kind and id are authenticated, so a box can't be swapped for another one. */
const boxAad = (vault: Vault, kind: string, id: string) => `byeletter:1:${vault.uid}:${kind}:${id}`;

export function sealBox(vault: Vault, kind: string, id: string, value: unknown): Buffer {
  const json = Buffer.from(JSON.stringify(value));
  // Pad with spaces, which JSON ignores, so sizes say little about the contents.
  const padded = Buffer.alloc(Math.ceil((json.length + 1) / PAD) * PAD, " ");
  json.copy(padded);
  return encrypt(vault.key, boxAad(vault, kind, id), padded);
}

export function openBox<T>(vault: Vault, kind: string, id: string, box: Uint8Array): T {
  return JSON.parse(decrypt(vault.key, boxAad(vault, kind, id), box).toString("utf8")) as T;
}

/** Independent keys from the server's secret, one per use. */
function serverKey(use: string): Buffer {
  return Buffer.from(hkdfSync("sha256", sessionPassword(), "", `byeletter:${use}`, 32));
}

/** Password for sealing tokens and cookies of one kind, so one kind never opens as another. */
export function sealPassword(use: string): string {
  return serverKey(`seal:${use}`).toString("hex");
}

/** Identifies a key without revealing it, so data is never saved under a key that has been replaced. */
export function keyCheck(vault: Vault): string {
  return createHmac("sha256", vault.key).update(`byeletter:check:${vault.uid}`).digest("hex");
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase().normalize("NFC");
  return email.length <= 254 && /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(email) ? email : null;
}

/** How users are looked up: keyed, so the database alone doesn't reveal who has an account. */
export function emailHash(email: string): string {
  return createHmac("sha256", serverKey("email")).update(email).digest("hex");
}

// 128 MB and roughly a quarter of a second per guess (OWASP's first choice for scrypt).
const SCRYPT: ScryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
export class BusyError extends Error {
  constructor() {
    super("The server is busy. Try again in a moment.");
  }
}

/**
 * Password hashing is expensive on purpose, so only a few run at once. People who already proved
 * something (a known browser, a session or an emailed link) have their own lane, so a flood of
 * sign-in attempts by strangers can't keep them out.
 */
const lanes = { trusted: new Gate(1, 20), stranger: new Gate(1, 20) };
export type Lane = keyof typeof lanes;

async function hashPassword(password: string, salt: Uint8Array, lane: Lane): Promise<Buffer> {
  const hash = await lanes[lane].run(
    () =>
      new Promise<Buffer>((resolve, reject) =>
        scrypt(password.normalize("NFKC"), salt, 32, SCRYPT, (err, key) => (err ? reject(err) : resolve(key))),
      ),
  );
  if (!hash) throw new BusyError();
  return hash;
}

/** The server's secret is mixed in, so a stolen database alone can't be used to guess passwords. */
const wrappingKey = (secret: Uint8Array, salt: Uint8Array, use: string) =>
  Buffer.from(hkdfSync("sha256", Buffer.concat([secret, serverKey("pepper")]), salt, `byeletter:wrap:${use}`, 32));

const wrapAad = (uid: string, use: string) => `byeletter:1:${uid}:wrap:${use}`;

export async function wrapWithPassword(vault: Vault, password: string): Promise<{ salt: Buffer; box: Buffer }> {
  const salt = randomBytes(16);
  const kek = wrappingKey(await hashPassword(password, salt, "trusted"), salt, "password");
  return { salt, box: encrypt(kek, wrapAad(vault.uid, "password"), vault.key) };
}

/** The user's key, or null when the password is wrong. This is also how passwords are checked. */
export async function unwrapWithPassword(
  uid: string,
  password: string,
  salt: Uint8Array,
  box: Uint8Array,
  lane: Lane,
): Promise<Vault | null> {
  const kek = wrappingKey(await hashPassword(password, salt, lane), salt, "password");
  try {
    return { uid, key: decrypt(kek, wrapAad(uid, "password"), box) };
  } catch {
    return null;
  }
}

/** Takes as long as a real check, so response times don't reveal which emails have accounts. */
export async function pretendToCheckPassword(password: string, lane: Lane): Promise<void> {
  await hashPassword(password, randomBytes(16), lane);
}

// Crockford base32: no I, L, O or U.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 32;

/** 160 random bits, e.g. 7K2M-… in 8 groups of 4. */
export function newRecoveryCode(): string {
  const code = Array.from(randomBytes(CODE_LENGTH), (b) => ALPHABET[b & 31]).join("");
  return code.match(/.{4}/g)!.join("-");
}

function recoverySecret(code: string): Buffer | null {
  const text = code.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const valid = text.length === CODE_LENGTH && [...text].every((c) => ALPHABET.includes(c));
  return valid ? createHash("sha256").update(text).digest() : null;
}

/** The code is already 160 random bits, so it needs no slow hashing. */
export function wrapWithRecovery(vault: Vault, code: string): Buffer {
  const kek = wrappingKey(recoverySecret(code)!, Buffer.from(vault.uid), "recovery");
  return encrypt(kek, wrapAad(vault.uid, "recovery"), vault.key);
}

export function unwrapWithRecovery(uid: string, code: string, box: Uint8Array): Vault | null {
  const secret = recoverySecret(code);
  if (!secret) return null;
  try {
    return { uid, key: decrypt(wrappingKey(secret, Buffer.from(uid), "recovery"), wrapAad(uid, "recovery"), box) };
  } catch {
    return null;
  }
}

export const OWNER = "owner";

/** Key of single-user mode. Changing SESSION_SECRET (or ADMIN_PASSWORD without one) changes it. */
function ownerKey(): Buffer {
  return createHash("sha256").update(`byeletter-data:${sessionPassword()}`).digest();
}

export function ownerVault(): Vault {
  return { uid: OWNER, key: ownerKey() };
}

/** Reads credentials saved by Byeletter 1.4 and older. */
export function decryptLegacy<T>(payload: string): T {
  const raw = Buffer.from(payload, "base64");
  const decipher = createDecipheriv("aes-256-gcm", ownerKey(), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8")) as T;
}
