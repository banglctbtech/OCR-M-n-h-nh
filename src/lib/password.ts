import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const KEYLEN = 64;
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

/** Format: `<saltHex>.<hashHex>` using Node crypto.scryptSync. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEYLEN, SCRYPT_OPTS);
  return `${salt.toString("hex")}.${hash.toString("hex")}`;
}

export function verifyPasswordHash(
  password: string,
  stored: string,
): boolean {
  const [saltHex, hashHex] = stored.split(".");
  if (!saltHex || !hashHex) {
    timingSafeEqual(Buffer.alloc(KEYLEN), Buffer.alloc(KEYLEN));
    return false;
  }
  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(saltHex, "hex");
    expected = Buffer.from(hashHex, "hex");
  } catch {
    timingSafeEqual(Buffer.alloc(KEYLEN), Buffer.alloc(KEYLEN));
    return false;
  }
  if (salt.length !== 16 || expected.length !== KEYLEN) {
    timingSafeEqual(Buffer.alloc(KEYLEN), Buffer.alloc(KEYLEN));
    return false;
  }
  const actual = scryptSync(password, salt, KEYLEN, SCRYPT_OPTS);
  if (actual.length !== expected.length) {
    timingSafeEqual(Buffer.alloc(KEYLEN), Buffer.alloc(KEYLEN));
    return false;
  }
  return timingSafeEqual(actual, expected);
}

export const MIN_PASSWORD_LENGTH = 8;

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;
  }
  return null;
}
