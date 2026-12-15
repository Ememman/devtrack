import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { DataLifecycleService } from './data-lifecycle.service';

describe('DataLifecycleService', () => {
  const userId = new Types.ObjectId().toString();
  const configService = { get: vi.fn(() => 'false') } as unknown as ConfigService;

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
      startedAt: new Date('2025-01-10T02:00:00.000Z'), // 2025-01-10 Asia/Manila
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
});
