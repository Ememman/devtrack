import { createHmac } from 'crypto';
import { describe, expect, it } from 'vitest';
import {
  decryptSecret,
  encryptSecret,
  verifyGitHubWebhookSignature,
} from './crypto.util';

describe('crypto.util', () => {
  it('encrypts and decrypts GitHub tokens using AES-256-GCM', () => {
    const key = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const token = 'ghp_exampleSensitiveToken123456';
    const cipher = encryptSecret(token, key);
    expect(cipher).not.toContain(token);
    expect(decryptSecret(cipher, key)).toBe(token);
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
