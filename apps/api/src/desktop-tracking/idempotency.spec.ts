import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { DesktopTrackingService } from './desktop-tracking.service';

describe('DesktopTrackingService server-side X-Idempotency-Key & rollup invalidation', () => {
  const userId = new Types.ObjectId().toString();

  it('deduplicates repeated batches with the same X-Idempotency-Key (Mongo 11000)', async () => {
    const idempotencyModel = {
      create: vi.fn().mockRejectedValue({ code: 11000 }),
      updateOne: vi.fn(),
    };
    const segmentModel = { updateOne: vi.fn() };
    const noop = {};

    const service = new DesktopTrackingService(
      noop as never,
      noop as never,
      segmentModel as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      idempotencyModel as never,
      noop as never,
      noop as never,
    );

    const res = await service.ingestBatch(
      userId,
      [
        {
          segmentId: 'seg-1',
          source: 'desktop',
          appName: 'VS Code',
          startedAt: '2026-12-15T08:00:00.000Z',
          endedAt: '2026-12-15T08:10:00.000Z',
          durationSeconds: 600,
        },
      ],
      undefined,
      'tracking_active',
      'batch-key-123',
    );

    expect(res.deduplicated).toBe(true);
    expect(res.inserted).toBe(0);
    expect(segmentModel.updateOne).not.toHaveBeenCalled();
  });

  it('invalidates DailyProductivityRollup on manual segment creation', async () => {
    const segmentModel = {
      create: vi.fn(async (doc) => ({ toObject: () => ({ _id: new Types.ObjectId(), ...doc }) })),
    };
    const rollupModel = {
      deleteMany: vi.fn().mockResolvedValue({ deletedCount: 0 }),
      updateMany: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ timezone: 'Asia/Manila' }) }),
      }),
    };
    const noop = {};

    const service = new DesktopTrackingService(
      noop as never,
      noop as never,
      segmentModel as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      rollupModel as never,
      prefModel as never,
    );

    await service.createManualSegment(userId, {
      appName: 'Design Review',
      classification: 'productive',
      startedAt: '2026-12-15T02:00:00.000Z',
      endedAt: '2026-12-15T03:00:00.000Z',
    });

    expect(rollupModel.deleteMany).toHaveBeenCalledWith(
      expect.objectContaining({ dateKey: { $in: ['2026-12-15'] }, compactedFromRaw: false }),
    );
    expect(rollupModel.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ dateKey: { $in: ['2026-12-15'] } }),
      { $set: { stale: true } },
    );
  });
});
