import { describe, expect, it, vi } from 'vitest';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns ok with DB ping latency and fresh sync status', async () => {
    const ping = vi.fn().mockResolvedValue({ ok: 1 });
    const connection = {
      readyState: 1,
      db: { admin: () => ({ ping }) },
    };
    const ghAccountModel = {
      findOne: vi.fn().mockReturnValue({
        sort: () => ({
          select: () => ({
            lean: () => ({
              exec: async () => ({ lastSyncedAt: new Date(Date.now() - 10 * 60_000) }),
            }),
          }),
        }),
      }),
    };

    const service = new HealthService(connection as never, ghAccountModel as never);
    const res = await service.getHealth();

    expect(res.status).toBe('ok');
    expect(res.database.status).toBe('connected');
    expect(typeof res.database.latencyMs).toBe('number');
    expect(res.sync?.stale).toBe(false);
    expect(ping).toHaveBeenCalledTimes(1);
  });

  it('marks status degraded when DB ping fails', async () => {
    const connection = {
      readyState: 1,
      db: { admin: () => ({ ping: vi.fn().mockRejectedValue(new Error('timeout')) }) },
    };
    const ghAccountModel = { findOne: vi.fn() };

    const service = new HealthService(connection as never, ghAccountModel as never);
    const res = await service.getHealth();

    expect(res.status).toBe('degraded');
    expect(res.database.status).toBe('disconnected');
  });

  it('flags sync.stale when lastSyncedAt exceeds 120 minutes', async () => {
    const connection = {
      readyState: 1,
      db: { admin: () => ({ ping: vi.fn().mockResolvedValue({ ok: 1 }) }) },
    };
    const ghAccountModel = {
      findOne: vi.fn().mockReturnValue({
        sort: () => ({
          select: () => ({
            lean: () => ({
              exec: async () => ({ lastSyncedAt: new Date(Date.now() - 180 * 60_000) }),
            }),
          }),
        }),
      }),
    };

    const service = new HealthService(connection as never, ghAccountModel as never);
    const res = await service.getHealth();

    expect(res.status).toBe('ok');
    expect(res.sync?.stale).toBe(true);
  });
});
