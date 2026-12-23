import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { DesktopTrackingService } from './desktop-tracking.service';

describe('DesktopTrackingService PRIV-02 (explicit tracking opt-in required)', () => {
  const userId = new Types.ObjectId().toString();

  function buildService(prefDoc: Record<string, unknown> | null) {
    const segmentModel = {
      updateOne: vi.fn().mockResolvedValue({ upsertedCount: 1 }),
    };
    const trackedAppModel = {
      countDocuments: vi.fn(async () => 1),
      find: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => [] }),
      }),
      insertMany: vi.fn().mockResolvedValue([]),
    };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        select: () => ({ lean: () => ({ exec: async () => prefDoc }) }),
        lean: () => ({ exec: async () => prefDoc }),
      }),
    };
    const rollupModel = {
      deleteMany: vi.fn().mockResolvedValue({ deletedCount: 0 }),
      updateMany: vi.fn().mockResolvedValue({ modifiedCount: 0 }),
    };
    const noop = {
      countDocuments: vi.fn(async () => 1),
      updateOne: vi.fn().mockResolvedValue({}),
      create: vi.fn().mockResolvedValue({}),
      find: vi.fn().mockReturnValue({
        sort: () => ({ lean: () => ({ exec: async () => [] }) }),
        lean: () => ({ exec: async () => [] }),
      }),
    };

    const service = new DesktopTrackingService(
      noop as never,
      trackedAppModel as never,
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

    return { service, segmentModel };
  }

  const sampleSegments = [
    {
      segmentId: 'seg-desk-1',
      source: 'desktop' as const,
      appName: 'VS Code',
      startedAt: '2026-12-23T01:00:00.000Z',
      endedAt: '2026-12-23T01:10:00.000Z',
      durationSeconds: 600,
    },
    {
      segmentId: 'seg-ext-1',
      source: 'browser' as const,
      appName: 'Chrome',
      domain: 'github.com',
      startedAt: '2026-12-23T01:10:00.000Z',
      endedAt: '2026-12-23T01:20:00.000Z',
      durationSeconds: 600,
    },
  ];

  it('drops both desktop and browser segments when user has not explicitly accepted consent and opted in', async () => {
    const { service, segmentModel } = buildService({
      trackingConsentAcceptedAt: null,
      optInDesktopTracking: false,
      optInBrowserExtension: false,
    });

    const res = await service.ingestBatch(userId, sampleSegments);
    expect(res.inserted).toBe(0);
    expect(segmentModel.updateOne).not.toHaveBeenCalled();
  });

  it('ingests only the explicitly opted-in source (desktop opted in, browser opted out)', async () => {
    const { service, segmentModel } = buildService({
      trackingConsentAcceptedAt: new Date('2026-12-20T00:00:00.000Z'),
      optInDesktopTracking: true,
      optInBrowserExtension: false,
    });

    const res = await service.ingestBatch(userId, sampleSegments);
    expect(res.inserted).toBe(1);
    expect(segmentModel.updateOne).toHaveBeenCalledTimes(1);
  });
});
