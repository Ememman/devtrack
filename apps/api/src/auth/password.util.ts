import * as bcrypt from 'bcryptjs';
import { randomBytes, scrypt, timingSafeEqual } from 'crypto';

const SCRYPT_PREFIX = 'scrypt';
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

function scryptAsync(
  password: string,
  salt: string,
  keylen: number,
  options: { N: number; r: number; p: number },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

/**
 * Hashes a password with Node's built-in memory-hard scrypt (N=16384, r=8, p=1).
 * Format: scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `${SCRYPT_PREFIX}$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString('hex')}`;
}

/**
 * Verifies both new scrypt$ hashes and legacy bcryptjs ($2a$/$2b$) hashes.
 * Returns `needsRehash: true` when a legacy bcrypt hash succeeds so callers can transparently upgrade it.
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const parts = storedHash.split('$');
    if (parts.length !== 6) return { valid: false, needsRehash: false };
    const [, nStr, rStr, pStr, salt, expectedHex] = parts;
    const N = Number(nStr);
    const r = Number(rStr);
    const p = Number(pStr);
    if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p) || !salt || !expectedHex) {
      return { valid: false, needsRehash: false };
    }
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derived = await scryptAsync(password, salt, expectedBuf.length, { N, r, p });
    const valid =
      derived.length === expectedBuf.length && timingSafeEqual(derived, expectedBuf);
    return { valid, needsRehash: false };
  }

  // Legacy bcryptjs compatibility with transparent upgrade path
  const valid = await bcrypt.compare(password, storedHash);
  return { valid, needsRehash: valid };
}
