import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { MigrationRunner, type DbMigration } from '../../database/migrations/migration-runner';
import { HealthController } from '../../health/health.controller';
import { DataLifecycleService } from '../../productivity/data-lifecycle.service';
import { scrubSensitiveObject, scrubSensitiveString } from './log-scrubber.util';

describe('Observability & Operational Safety', () => {
  it('scrubs PII, secrets, JWTs, DevTrack PATs, and MongoDB URIs from logs', () => {
    const rawStr =
      'Failed for mongodb+srv://user:pass@cluster0.mongodb.net token=dt_pat_abcdef1234567890';
    const scrubbed = scrubSensitiveString(rawStr);
    expect(scrubbed).not.toContain('pass');
    expect(scrubbed).not.toContain('dt_pat_abcdef1234567890');
    expect(scrubbed).toContain('[REDACTED]');

    const obj = scrubSensitiveObject({
      requestId: 'req-123',
      password: 'secret',
      windowTitle: 'Private DM',
      nested: { authorization: 'Bearer xyz', ok: true },
    });
    expect(obj).toEqual({
      requestId: 'req-123',
      password: '[REDACTED]',
      windowTitle: '[REDACTED]',
      nested: { authorization: '[REDACTED]', ok: true },
    });
  });

  it('returns 503 ServiceUnavailableException on /health/ready when DB is degraded', async () => {
    const controller = new HealthController({
      getHealth: vi.fn().mockResolvedValue({
        status: 'degraded',
        database: { status: 'disconnected' },
        timestamp: new Date().toISOString(),
      }),
    } as never);

    await expect(controller.ready()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('supports dry-run compaction without mutating rollups or deleting segments', async () => {
    const configService = { get: vi.fn(() => 'false') } as unknown as ConfigService;
    const seg = {
      _id: new Types.ObjectId(),
      appName: 'VS Code',
      classification: 'productive',
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2025-01-10T02:00:00.000Z'),
      endedAt: new Date('2025-01-10T02:30:00.000Z'),
      durationSeconds: 1800,
    };

    const segmentModel = {
      find: vi.fn().mockReturnValue({
        sort: () => ({ limit: () => ({ lean: () => ({ exec: async () => [seg] }) }) }),
      }),
      deleteMany: vi.fn(),
      updateMany: vi.fn(),
    };
    const rollupModel = { findOne: vi.fn(), findOneAndUpdate: vi.fn() };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ rawSegmentRetentionDays: 90, timezone: 'Asia/Manila' }) }),
      }),
    };

    const syncLock = {
      acquireLease: vi.fn(async () => 'owner-test'),
      renewLease: vi.fn(async () => true),
      releaseLease: vi.fn(async () => undefined),
    };

    const service = new DataLifecycleService(
      configService,
      segmentModel as never,
      rollupModel as never,
      prefModel as never,
      syncLock as never,
    );

    const res = await service.compactUserSegments(
      new Types.ObjectId().toString(),
      new Date('2026-12-15T00:00:00.000Z'),
      { dryRun: true },
    );

    expect(res.dryRun).toBe(true);
    expect(res.rolledUpDays).toBe(1);
    expect(res.deletedSegments).toBe(1);
    expect(rollupModel.findOneAndUpdate).not.toHaveBeenCalled();
    expect(segmentModel.deleteMany).not.toHaveBeenCalled();
  });

  it('runs MongoDB migrations up idempotently and supports reversible down', async () => {
    const appliedDocs: Array<{ id: string }> = [];
    const col = {
      find: () => ({ project: () => ({ toArray: async () => [...appliedDocs] }) }),
      insertOne: vi.fn(async (doc: { id: string }) => {
        appliedDocs.push({ id: doc.id });
      }),
      deleteOne: vi.fn(async (q: { id: string }) => {
        const idx = appliedDocs.findIndex((d) => d.id === q.id);
        if (idx >= 0) appliedDocs.splice(idx, 1);
      }),
    };
    const connection = { collection: () => col };
    const runner = new MigrationRunner(connection as never);

    const m1: DbMigration = {
      id: '001-test',
      description: 'test migration',
      up: vi.fn().mockResolvedValue(undefined),
      down: vi.fn().mockResolvedValue(undefined),
    };

    const first = await runner.runUp([m1]);
    expect(first).toEqual({ applied: ['001-test'], skipped: [] });

    const second = await runner.runUp([m1]);
    expect(second).toEqual({ applied: [], skipped: ['001-test'] });

    const reverted = await runner.runDown(m1);
    expect(reverted).toEqual({ reverted: true });
    expect(m1.down).toHaveBeenCalledTimes(1);
  });
});
