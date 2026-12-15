import { createCipheriv, createHash, createHmac, randomBytes } from 'crypto';
import { describe, expect, it } from 'vitest';
import {
  buildEncryptionKeyring,
  decryptSecret,
  decryptSecretVersioned,
  encryptSecret,
  encryptSecretVersioned,
  verifyGitHubWebhookSignature,
} from './crypto.util';

describe('crypto.util', () => {
  const key1 = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const key2 = 'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210';

  it('encrypts and decrypts GitHub tokens using versioned AES-256-GCM', () => {
    const token = 'ghp_exampleSensitiveToken123456';
    const cipher = encryptSecret(token, key1);
    expect(cipher.startsWith('v1:k1:')).toBe(true);
    expect(cipher).not.toContain(token);
    expect(decryptSecret(cipher, key1)).toBe(token);
  });

  it('supports key rotation (k1 -> k2) and flags needsReencrypt for lazy re-encryption', () => {
    const ring1 = buildEncryptionKeyring(key1, 'k1');
    const cipherK1 = encryptSecretVersioned('gho_secret_token', ring1);

    const ring2 = buildEncryptionKeyring(key2, 'k2', `k1:${key1}`);
    const dec = decryptSecretVersioned(cipherK1, ring2);
    expect(dec.plaintext).toBe('gho_secret_token');
    expect(dec.kid).toBe('k1');
    expect(dec.needsReencrypt).toBe(true);

    const reencrypted = encryptSecretVersioned(dec.plaintext, ring2);
    expect(reencrypted.startsWith('v1:k2:')).toBe(true);
    const dec2 = decryptSecretVersioned(reencrypted, ring2);
    expect(dec2.plaintext).toBe('gho_secret_token');
    expect(dec2.needsReencrypt).toBe(false);
  });

  it('decrypts legacy 3-part payloads and flags needsReencrypt = true', () => {
    const iv = randomBytes(12);
    const keyBuf = Buffer.from(key1, 'hex');
    const cipher = createCipheriv('aes-256-gcm', keyBuf, iv);
    const enc = Buffer.concat([cipher.update('legacy-secret', 'utf8'), cipher.final()]);
    const legacyPayload = `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${enc.toString('hex')}`;

    const ring = buildEncryptionKeyring(key1, 'k1');
    const dec = decryptSecretVersioned(legacyPayload, ring);
    expect(dec.plaintext).toBe('legacy-secret');
    expect(dec.kid).toBe('legacy');
    expect(dec.needsReencrypt).toBe(true);
  });

  it('rejects tampered kid AAD on versioned ciphertexts', () => {
    const ring = buildEncryptionKeyring(key2, 'k2', `k1:${key1}`);
    const cipherK1 = encryptSecretVersioned('sensitive', buildEncryptionKeyring(key1, 'k1'));
    const tampered = cipherK1.replace('v1:k1:', 'v1:k2:');
    expect(() => decryptSecretVersioned(tampered, ring)).toThrow();
  });

  it('verifies valid and rejects invalid GitHub webhook signatures', () => {
    const body = JSON.stringify({ ref: 'refs/heads/main' });
    const secret = 'my-webhook-secret';
    const validSig = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;

    expect(verifyGitHubWebhookSignature(body, validSig, secret)).toBe(true);
    expect(verifyGitHubWebhookSignature(body, 'sha256=deadbeef', secret)).toBe(false);
    expect(verifyGitHubWebhookSignature(body, undefined, secret)).toBe(false);
  });
});
