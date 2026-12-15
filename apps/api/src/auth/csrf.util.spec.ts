import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertValidCsrf,
  generateCsrfToken,
  verifyCsrfToken,
} from './csrf.util';

describe('CSRF double-submit protection', () => {
  it('generates a 48-character hex token and verifies exact match', () => {
    const token = generateCsrfToken();
    expect(token).toMatch(/^[a-f0-9]{48}$/);
    expect(verifyCsrfToken(token, token)).toBe(true);
    expect(() => assertValidCsrf(token, token)).not.toThrow();
  });

  it('rejects missing cookie or header tokens', () => {
    const token = generateCsrfToken();
    expect(verifyCsrfToken(undefined, token)).toBe(false);
    expect(verifyCsrfToken(token, undefined)).toBe(false);
    expect(() => assertValidCsrf(token, undefined)).toThrow(ForbiddenException);
  });

  it('rejects mismatched or different-length tokens', () => {
    const t1 = generateCsrfToken();
    const t2 = generateCsrfToken();
    expect(verifyCsrfToken(t1, t2)).toBe(false);
    expect(verifyCsrfToken(t1, `${t1}00`)).toBe(false);
    expect(() => assertValidCsrf(t1, t2)).toThrow(ForbiddenException);
  });
});
