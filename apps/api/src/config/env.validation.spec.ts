import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const baseEnv = {
    MONGODB_URI: 'mongodb://127.0.0.1:27017/devtrack',
    JWT_ACCESS_SECRET: 'test-access-secret-at-least-16-chars',
    JWT_REFRESH_SECRET: 'test-refresh-secret-at-least-16-chars',
  };

  it('applies sensible defaults for optional variables', () => {
    const result = validateEnv(baseEnv);
    expect(result.API_PORT).toBe(4000);
    expect(result.API_PREFIX).toBe('api/v1');
    expect(result.DEFAULT_TIMEZONE).toBe('Asia/Manila');
    expect(result.MONGODB_DB_NAME).toBe('devtrack');
  });

  it('throws when required secrets or MongoDB URI are missing', () => {
    expect(() => validateEnv({})).toThrow(/Invalid environment configuration/);
  });

  it('throws when JWT secrets are too short', () => {
    expect(() =>
      validateEnv({
        ...baseEnv,
        JWT_ACCESS_SECRET: 'short',
      }),
    ).toThrow(/Invalid environment configuration/);
  });
});
