import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { DesktopTrackingService } from './desktop-tracking.service';

function createService(segmentModel: Record<string, unknown>) {
  const noop = {};
  return new DesktopTrackingService(
    noop as never,
    noop as never,
    segmentModel as never,
    noop as never,
    noop as never,
    noop as never,
    noop as never,
    noop as never,
  );
}

describe('DesktopTrackingService manual time correction', () => {
  const userId = new Types.ObjectId().toString();

  it('rejects manual segment when endedAt <= startedAt', async () => {
    const service = createService({ create: vi.fn() });
    await expect(
      service.createManualSegment(userId, {
        appName: 'VS Code',
        classification: 'productive',
        startedAt: '2026-12-15T10:00:00.000Z',
        endedAt: '2026-12-15T09:50:00.000Z',
      }),
    ).rejects.toThrow(/endedAt must be after startedAt/);
  });

  it('splits a segment accurately into two contiguous segments', async () => {
    const segId = new Types.ObjectId();
    const original = {
      _id: segId,
      userId: new Types.ObjectId(userId),
      segmentId: 'orig-1',
      source: 'desktop',
      appName: 'VS Code',
      classification: 'productive',
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2026-12-15T08:00:00.000Z'),
      endedAt: new Date('2026-12-15T09:00:00.000Z'),
      durationSeconds: 3600,
    };

    const segmentModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => original }) }),
      findOneAndUpdate: vi.fn().mockReturnValue({
        lean: () => ({
          exec: async () => ({
            ...original,
            endedAt: new Date('2026-12-15T08:30:00.000Z'),
            durationSeconds: 1800,
          }),
        }),
      }),
      create: vi.fn(async (doc) => ({ toObject: () => doc })),
    };

    const service = createService(segmentModel);
    const res = await service.splitSegment(
      userId,
      segId.toString(),
      '2026-12-15T08:30:00.000Z',
    );

    expect(res.first?.durationSeconds).toBe(1800);
    expect(res.second.durationSeconds).toBe(1800);
    expect(res.original._id).toEqual(segId);
  });

  it('merges 2+ segments into a single combined segment and returns originals for undo', async () => {
    const id1 = new Types.ObjectId();
    const id2 = new Types.ObjectId();
    const originals = [
      {
        _id: id1,
        source: 'desktop',
        appName: 'VS Code',
        classification: 'productive',
        startedAt: new Date('2026-12-15T08:00:00.000Z'),
        endedAt: new Date('2026-12-15T08:20:00.000Z'),
        durationSeconds: 1200,
      },
      {
        _id: id2,
        source: 'desktop',
        appName: 'VS Code',
        classification: 'productive',
        startedAt: new Date('2026-12-15T08:20:00.000Z'),
        endedAt: new Date('2026-12-15T08:45:00.000Z'),
        durationSeconds: 1500,
      },
    ];

    const segmentModel = {
      find: vi.fn().mockReturnValue({
        sort: () => ({ lean: () => ({ exec: async () => originals }) }),
      }),
      create: vi.fn(async (doc) => ({ toObject: () => doc })),
      deleteMany: vi.fn().mockResolvedValue({ deletedCount: 2 }),
    };

    const service = createService(segmentModel);
    const res = await service.mergeSegments(userId, [id1.toString(), id2.toString()]);

    expect(res.merged.durationSeconds).toBe(2700);
    expect(res.originals).toHaveLength(2);
    expect(segmentModel.deleteMany).toHaveBeenCalledTimes(1);
  });
});
