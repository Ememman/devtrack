import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { DataLifecycleService } from './data-lifecycle.service';

describe('DataLifecycleService', () => {
  const userId = new Types.ObjectId().toString();
  const configService = { get: vi.fn(() => 'false') } as unknown as ConfigService;
  const noopLock = {
    acquireLease: vi.fn(async () => 'owner-noop'),
    renewLease: vi.fn(async () => true),
    releaseLease: vi.fn(async () => undefined),
  };

  it('skips compaction when rawSegmentRetentionDays is 0 (forever)', async () => {
    const segmentModel = { find: vi.fn(), deleteMany: vi.fn() };
    const rollupModel = { findOne: vi.fn(), findOneAndUpdate: vi.fn() };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ rawSegmentRetentionDays: 0, timezone: 'Asia/Manila' }) }),
      }),
    };

    const service = new DataLifecycleService(
      configService,
      segmentModel as never,
      rollupModel as never,
      prefModel as never,
      noopLock as never,
    );

    const res = await service.compactUserSegments(userId);
    expect(res).toEqual({
      skipped: true,
      retentionDays: 0,
      rolledUpDays: 0,
      deletedSegments: 0,
    });
    expect(segmentModel.find).not.toHaveBeenCalled();
  });

  it('rolls up expired raw segments into DailyProductivityRollup before deleting them', async () => {
    const seg1 = {
      _id: new Types.ObjectId(),
      appName: 'VS Code',
      classification: 'productive',
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2025-01-10T02:00:00.000Z'),
      durationSeconds: 1800,
    };
    const seg2 = {
      _id: new Types.ObjectId(),
      appName: 'Chrome',
      domain: 'facebook.com',
      classification: 'distracting',
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2025-01-10T03:00:00.000Z'),
      durationSeconds: 600,
    };

    const callOrder: string[] = [];

    const segmentModel = {
      find: vi.fn().mockReturnValue({
        sort: () => ({
          limit: () => ({
            lean: () => ({ exec: async () => [seg1, seg2] }),
          }),
        }),
      }),
      deleteMany: vi.fn(async () => {
        callOrder.push('delete');
        return { deletedCount: 2 };
      }),
    };

    const rollupModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => null }),
      }),
      findOneAndUpdate: vi.fn(async () => {
        callOrder.push('rollup');
        return {};
      }),
    };

    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ rawSegmentRetentionDays: 90, timezone: 'Asia/Manila' }) }),
      }),
    };

    const service = new DataLifecycleService(
      configService,
      segmentModel as never,
      rollupModel as never,
      prefModel as never,
      noopLock as never,
    );

    const res = await service.compactUserSegments(userId, new Date('2026-12-15T00:00:00.000Z'));
    expect(res).toEqual({
      skipped: false,
      retentionDays: 90,
      rolledUpDays: 1,
      deletedSegments: 2,
    });
    expect(callOrder).toEqual(['rollup', 'delete']);
    expect(rollupModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ dateKey: '2025-01-10' }),
      expect.objectContaining({
        $inc: expect.objectContaining({
          productiveSeconds: 1800,
          distractingSeconds: 600,
          totalSwitches: 1,
          distractionSessionsCount: 1,
          segmentCount: 2,
        }),
      }),
      expect.anything(),
    );
  });

  it('DATA-02: compactAllUsers uses a 7-day soft-delete grace window instead of immediate hard delete', async () => {
    const segId = new Types.ObjectId();
    const expiredSeg = {
      _id: segId,
      appName: 'VS Code',
      classification: 'productive',
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2025-01-10T02:00:00.000Z'),
      durationSeconds: 900,
    };

    const segmentModel = {
      find: vi.fn().mockReturnValue({
        sort: () => ({
          limit: () => ({
            lean: () => ({ exec: async () => [expiredSeg] }),
          }),
        }),
      }),
      updateMany: vi.fn(async (_filter?: Record<string, unknown>, _update?: Record<string, unknown>) => ({ modifiedCount: 1 })),
      deleteMany: vi.fn(async (_filter?: Record<string, unknown>) => ({ deletedCount: 0 })),
    };

    const rollupModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => null }),
      }),
      findOneAndUpdate: vi.fn(async () => ({})),
    };

    const prefModel = {
      find: vi.fn().mockReturnValue({
        select: () => ({
          lean: () => ({ exec: async () => [{ userId: new Types.ObjectId(userId) }] }),
        }),
      }),
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ rawSegmentRetentionDays: 90, timezone: 'Asia/Manila' }) }),
      }),
    };

    const syncLock = {
      acquireLease: vi.fn(async () => 'owner-1'),
      releaseLease: vi.fn(async () => undefined),
    };

    const service = new DataLifecycleService(
      configService,
      segmentModel as never,
      rollupModel as never,
      prefModel as never,
      syncLock as never,
    );

    const res = await service.compactAllUsers();

    // Must soft-delete via updateMany, NOT immediately hard-delete expired segment IDs
    expect(segmentModel.updateMany).toHaveBeenCalledWith(
      { _id: { $in: [segId] } },
      expect.objectContaining({ $set: expect.objectContaining({ softDeletedAt: expect.any(Date) }) }),
    );
    // deleteMany should only ever be called for purging previously soft-deleted segments past 7d grace
    for (const call of segmentModel.deleteMany.mock.calls) {
      expect(call[0]).toHaveProperty('softDeletedAt');
    }
    expect(res).toEqual(
      expect.objectContaining({
        usersProcessed: 1,
        softDeletedSegments: 1,
        skippedDueToLock: false,
      }),
    );
    expect(syncLock.acquireLease).toHaveBeenCalledWith('compaction:global', expect.any(Number));
    expect(syncLock.releaseLease).toHaveBeenCalledWith('compaction:global', 'owner-1');
  });

  it('DATA-02: compactAllUsers skips execution when distributed SyncLock is already held', async () => {
    const segmentModel = { find: vi.fn(), deleteMany: vi.fn(), updateMany: vi.fn() };
    const rollupModel = { findOne: vi.fn(), findOneAndUpdate: vi.fn() };
    const prefModel = {
      find: vi.fn().mockReturnValue({
        select: () => ({
          lean: () => ({ exec: async () => [{ userId: new Types.ObjectId(userId) }] }),
        }),
      }),
    };
    const syncLock = {
      acquireLease: vi.fn(async () => null),
      releaseLease: vi.fn(async () => undefined),
    };

    const service = new DataLifecycleService(
      configService,
      segmentModel as never,
      rollupModel as never,
      prefModel as never,
      syncLock as never,
    );

    const res = await service.compactAllUsers();

    expect(res).toEqual({
      usersProcessed: 0,
      deletedSegments: 0,
      softDeletedSegments: 0,
      skippedDueToLock: true,
    });
    expect(prefModel.find).not.toHaveBeenCalled();
    expect(syncLock.releaseLease).not.toHaveBeenCalled();
  });

  it('PHASE 0.5: compactAllUsers renews compaction lock lease via heartbeat during a long run', async () => {
    vi.useFakeTimers();
    try {
      const segmentModel = {
        find: vi.fn().mockReturnValue({
          sort: () => ({
            limit: () => ({
              lean: () => ({
                exec: async () => {
                  // Simulate slow DB work taking longer than one heartbeat interval (6 min)
                  await new Promise((resolve) => setTimeout(resolve, 6 * 60_000));
                  return [];
                },
              }),
            }),
          }),
        }),
        deleteMany: vi.fn(async () => ({ deletedCount: 0 })),
        updateMany: vi.fn(async () => ({ modifiedCount: 0 })),
      };
      const rollupModel = { findOne: vi.fn(), findOneAndUpdate: vi.fn() };
      const prefModel = {
        find: vi.fn().mockReturnValue({
          select: () => ({
            lean: () => ({ exec: async () => [{ userId: new Types.ObjectId(userId) }] }),
          }),
        }),
        findOne: vi.fn().mockReturnValue({
          lean: () => ({ exec: async () => ({ rawSegmentRetentionDays: 90, timezone: 'Asia/Manila' }) }),
        }),
      };
      const syncLock = {
        acquireLease: vi.fn(async () => 'owner-long'),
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

      const promise = service.compactAllUsers();
      await vi.advanceTimersByTimeAsync(6 * 60_000 + 50);
      await promise;

      expect(syncLock.renewLease).toHaveBeenCalledWith('compaction:global', 'owner-long', expect.any(Number));
      expect(syncLock.releaseLease).toHaveBeenCalledWith('compaction:global', 'owner-long');

      // Ensure heartbeat timer was cleared after completion
      const renewCallsAfterFinish = syncLock.renewLease.mock.calls.length;
      await vi.advanceTimersByTimeAsync(10 * 60_000);
      expect(syncLock.renewLease.mock.calls.length).toBe(renewCallsAfterFinish);
    } finally {
      vi.useRealTimers();
    }
  });

  it('PHASE 0.5: soft-deleted segments are never re-added to rollups on subsequent runs', async () => {
    const seg = {
      _id: new Types.ObjectId(),
      appName: 'VS Code',
      classification: 'productive' as const,
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2025-01-10T02:00:00.000Z'),
      durationSeconds: 1800,
      softDeletedAt: null as Date | null,
    };

    const segmentModel = {
      find: vi.fn((query: { $or?: Array<Record<string, unknown>> }) => ({
        sort: () => ({
          limit: () => ({
            lean: () => ({
              exec: async () => {
                // Simulate MongoDB filtering $or: [{ softDeletedAt: null }, { softDeletedAt: { $exists: false } }]
                if (query.$or?.some((c) => 'softDeletedAt' in c)) {
                  return seg.softDeletedAt == null ? [seg] : [];
                }
                return [seg];
              },
            }),
          }),
        }),
      })),
      updateMany: vi.fn(async (_filter: unknown, update: { $set: { softDeletedAt: Date } }) => {
        seg.softDeletedAt = update.$set.softDeletedAt;
        return { modifiedCount: 1 };
      }),
      deleteMany: vi.fn(async () => ({ deletedCount: 0 })),
    };

    const rollupModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
      findOneAndUpdate: vi.fn(async () => ({})),
    };

    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ rawSegmentRetentionDays: 90, timezone: 'Asia/Manila' }) }),
      }),
    };

    const syncLock = {
      acquireLease: vi.fn(async () => 'owner-1'),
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

    const day1 = new Date('2026-12-15T00:00:00.000Z');
    const day2 = new Date('2026-12-16T00:00:00.000Z');

    const run1 = await service.compactUserSegments(userId, day1, { softDeleteGraceDays: 7 });
    expect(run1.rolledUpDays).toBe(1);
    expect(run1.softDeletedSegments).toBe(1);
    expect(rollupModel.findOneAndUpdate).toHaveBeenCalledTimes(1);

    const run2 = await service.compactUserSegments(userId, day2, { softDeleteGraceDays: 7 });
    expect(run2.rolledUpDays).toBe(0);
    expect(rollupModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
  });
});
