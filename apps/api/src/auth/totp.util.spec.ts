import { describe, expect, it } from 'vitest';
import {
  buildTotpOtpAuthUrl,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from './totp.util';

describe('totp.util (RFC 6238 TOTP & recovery codes)', () => {
  it('generates valid Base32 secret, otpauth URL, and verifies current/adjacent window codes', () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);

    const url = buildTotpOtpAuthUrl('dev@example.com', secret);
    expect(url).toContain('otpauth://totp/DevTrack%3Adev%40example.com');
    expect(url).toContain(`secret=${secret}`);

    const now = 1_700_000_000_000;
    const code = generateTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);

    expect(verifyTotpCode(secret, code, now)).toBe(true);
    // Adjacent 30s step still accepted
    expect(verifyTotpCode(secret, code, now + 30_000)).toBe(true);
    // Two steps away rejected
    expect(verifyTotpCode(secret, code, now + 90_000)).toBe(false);
    expect(verifyTotpCode(secret, '000000', now)).toBe(false);
  });

  it('generates formatted single-use recovery codes and normalizes hashes', () => {
    const codes = generateRecoveryCodes(8);
    expect(codes).toHaveLength(8);
    expect(codes[0]).toMatch(/^[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(hashRecoveryCode(codes[0])).toBe(
      hashRecoveryCode(codes[0].toLowerCase().replace('-', '')),
    );
  });
});
