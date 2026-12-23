import { UnauthorizedException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController SEC-03 (metrics fails closed in production)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('rejects /health/metrics in production when neither METRICS_SECRET nor CRON_SYNC_SECRET is set', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.METRICS_SECRET;
    delete process.env.CRON_SYNC_SECRET;

    const healthService = {
      getHealth: vi.fn().mockResolvedValue({
        status: 'ok',
        database: { status: 'connected', latencyMs: 1 },
        timestamp: new Date().toISOString(),
      }),
    };
    const controller = new HealthController(healthService as never);

    await expect(controller.metrics(undefined)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('allows /health/metrics in production when X-Metrics-Secret matches METRICS_SECRET', async () => {
    process.env.NODE_ENV = 'production';
    process.env.METRICS_SECRET = 'super-secret-metrics-key';

    const healthService = {
      getHealth: vi.fn().mockResolvedValue({
        status: 'ok',
        database: { status: 'connected', latencyMs: 1 },
        timestamp: new Date().toISOString(),
      }),
    };
    const controller = new HealthController(healthService as never);

    const res = await controller.metrics('super-secret-metrics-key');
    expect(res.databaseStatus).toBe('connected');
  });
});
