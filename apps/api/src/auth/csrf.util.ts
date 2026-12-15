import { ForbiddenException } from '@nestjs/common';
import { randomBytes, timingSafeEqual } from 'crypto';

export const REFRESH_TOKEN_COOKIE = 'devtrack_refresh_token';
export const CSRF_TOKEN_COOKIE = 'devtrack_csrf_token';
export const CSRF_TOKEN_HEADER = 'x-csrf-token';

export function generateCsrfToken(): string {
  return randomBytes(24).toString('hex');
}

export function verifyCsrfToken(
  cookieToken: string | undefined,
  headerToken: string | undefined,
): boolean {
  if (!cookieToken || !headerToken) return false;
  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function assertValidCsrf(
  cookieToken: string | undefined,
  headerToken: string | undefined,
): void {
  if (!verifyCsrfToken(cookieToken, headerToken)) {
    throw new ForbiddenException('Invalid or missing CSRF token');
  }
}
