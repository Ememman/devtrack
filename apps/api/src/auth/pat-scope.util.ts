import type { ApiKeyScope } from '../schemas';

/**
 * Verifies that a Personal API Key satisfies the required least-privilege scope,
 * is not revoked, and has not expired.
 */
export function validatePatAccess(
  key: { scopes: ApiKeyScope[]; revokedAt: Date | null; expiresAt: Date | null },
  requiredScope: ApiKeyScope,
  now: Date = new Date(),
): { allowed: boolean; reason?: string } {
  if (key.revokedAt) {
    return { allowed: false, reason: 'API key has been revoked' };
  }
  if (key.expiresAt && new Date(key.expiresAt).getTime() <= now.getTime()) {
    return { allowed: false, reason: 'API key has expired' };
  }
  if (!key.scopes.includes(requiredScope)) {
    return { allowed: false, reason: `Missing required scope: ${requiredScope}` };
  }
  return { allowed: true };
}

/**
 * In-memory per-key fixed-window rate limiter (default: 60 requests / minute per PAT).
 */
export class PatRateLimiter {
  private readonly windows = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly limit = 60,
    private readonly windowMs = 60_000,
  ) {}

  consume(keyId: string, nowMs: number = Date.now()): { allowed: boolean; remaining: number } {
    const existing = this.windows.get(keyId);
    if (!existing || nowMs >= existing.resetAt) {
      this.windows.set(keyId, { count: 1, resetAt: nowMs + this.windowMs });
      return { allowed: true, remaining: this.limit - 1 };
    }
    if (existing.count >= this.limit) {
      return { allowed: false, remaining: 0 };
    }
    existing.count += 1;
    return { allowed: true, remaining: this.limit - existing.count };
  }
}
