import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'crypto';

export interface EncryptionKeyring {
  activeKid: string;
  keys: Record<string, string>;
}

function deriveKey(rawKey: string): Buffer {
  if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
    return Buffer.from(rawKey, 'hex');
  }
  return createHash('sha256').update(rawKey).digest();
}

/**
 * Builds an encryption keyring from env vars:
 * - activeKid: ENCRYPTION_KEY_ID (default 'k1')
 * - activeKey: ENCRYPTION_KEY (or fallback secret)
 * - previousKeysRaw: ENCRYPTION_KEY_PREVIOUS (comma-separated 'kid:key' pairs or a single raw key)
 */
export function buildEncryptionKeyring(
  activeKey: string,
  activeKid = 'k1',
  previousKeysRaw?: string,
): EncryptionKeyring {
  const cleanActiveKid = activeKid.trim() || 'k1';
  const keys: Record<string, string> = {
    [cleanActiveKid]: activeKey,
  };

  if (previousKeysRaw) {
    const entries = previousKeysRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    entries.forEach((entry, idx) => {
      const colonIdx = entry.indexOf(':');
      if (colonIdx > 0) {
        const kid = entry.slice(0, colonIdx).trim();
        const keyVal = entry.slice(colonIdx + 1).trim();
        if (kid && keyVal && !keys[kid]) {
          keys[kid] = keyVal;
        }
      } else if (!keys[`prev${idx}`]) {
        keys[`prev${idx}`] = entry;
      }
    });
  }

  return { activeKid: cleanActiveKid, keys };
}

/**
 * Encrypts plaintext with AES-256-GCM using the active key ID (`kid`), binding `kid` as AAD.
 * Output format: `v1:<kid>:<ivHex>:<tagHex>:<dataHex>`
 */
export function encryptSecretVersioned(
  plaintext: string,
  keyring: EncryptionKeyring,
): string {
  const rawKey = keyring.keys[keyring.activeKid];
  if (!rawKey) {
    throw new Error(`Active encryption key "${keyring.activeKid}" is missing from keyring`);
  }
  const key = deriveKey(rawKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(keyring.activeKid, 'utf8'));
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${keyring.activeKid}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts both versioned (`v1:<kid>:<iv>:<tag>:<data>`) and legacy (`<iv>:<tag>:<data>`) payloads.
 * Flags `needsReencrypt: true` when decrypted with a non-active key or legacy format so callers can lazily re-encrypt.
 */
export function decryptSecretVersioned(
  ciphertext: string,
  keyring: EncryptionKeyring,
): { plaintext: string; kid: string; needsReencrypt: boolean } {
  const parts = ciphertext.split(':');

  // Versioned format: v1:<kid>:<ivHex>:<tagHex>:<dataHex>
  if (parts.length === 5 && parts[0] === 'v1') {
    const [, kid, ivHex, tagHex, dataHex] = parts;
    const rawKey = keyring.keys[kid];
    if (!rawKey) {
      throw new Error(`Encryption key "${kid}" not found in keyring`);
    }
    const key = deriveKey(rawKey);
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAAD(Buffer.from(kid, 'utf8'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return {
      plaintext: decrypted.toString('utf8'),
      kid,
      needsReencrypt: kid !== keyring.activeKid,
    };
  }

  // Legacy 3-part format: <ivHex>:<tagHex>:<dataHex> — try active key first, then previous keys
  if (parts.length === 3) {
    const [ivHex, tagHex, dataHex] = parts;
    const candidateKids = [
      keyring.activeKid,
      ...Object.keys(keyring.keys).filter((k) => k !== keyring.activeKid),
    ];

    for (const kid of candidateKids) {
      try {
        const key = deriveKey(keyring.keys[kid]);
        const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
        decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
        const decrypted = Buffer.concat([
          decipher.update(Buffer.from(dataHex, 'hex')),
          decipher.final(),
        ]);
        return {
          plaintext: decrypted.toString('utf8'),
          kid: 'legacy',
          needsReencrypt: true,
        };
      } catch {
        // Try next key in keyring
      }
    }
    throw new Error('Unable to decrypt legacy payload with configured keyring');
  }

  throw new Error('Invalid encrypted payload format');
}

export function encryptSecret(plaintext: string, rawKey: string): string {
  return encryptSecretVersioned(plaintext, buildEncryptionKeyring(rawKey, 'k1'));
}

export function decryptSecret(ciphertext: string, rawKey: string): string {
  return decryptSecretVersioned(ciphertext, buildEncryptionKeyring(rawKey, 'k1')).plaintext;
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function verifyGitHubWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  secret: string,
): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signatureHeader, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
