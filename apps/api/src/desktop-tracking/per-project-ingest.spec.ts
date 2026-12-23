import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { DesktopTrackingService } from './desktop-tracking.service';

describe('PROD-01: Per-project classification rules work on ingest', () => {
  const userId = new Types.ObjectId().toString();
  const projectAId = new Types.ObjectId();

  it('resolves projectId from workspace/domain match and applies per-project classification override on ingestBatch', async () => {
    const insertedDocs: Array<Record<string, unknown>> = [];
    const segmentModel = {
      updateOne: vi.fn(async (_filter: unknown, update: { $setOnInsert: Record<string, unknown> }) => {
        insertedDocs.push(update.$setOnInsert);
        return { upsertedCount: 1 };
      }),
    };

    const appRules = [
      {
        _id: new Types.ObjectId(),
        kind: 'domain',
        identifier: 'youtube.com',
        displayName: 'YouTube',
        classification: 'distracting',
        excluded: false,
        whitelisted: false,
        projectId: null,
      },
      {
        _id: new Types.ObjectId(),
        kind: 'domain',
        identifier: 'youtube.com',
        displayName: 'YouTube (Tutorial Research)',
        classification: 'productive',
        excluded: false,
        whitelisted: false,
        projectId: projectAId,
      },
    ];

    const appRuleModel = {
      countDocuments: vi.fn(async () => appRules.length),
      find: vi.fn().mockReturnValue({
        sort: () => ({ lean: () => ({ exec: async () => appRules }) }),
      }),
    };

    const projectModel = {
      find: vi.fn().mockReturnValue({
        lean: () => ({
          exec: async () => [
            {
              _id: projectAId,
              name: 'Learning Research',
              workspaceName: 'learning-research',
              repositoryIds: [],
              domains: ['youtube.com'],
            },
          ],
        }),
      }),
    };

    const repoModel = {
      find: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => [] }),
      }),
    };

    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: async () => ({
              trackingConsentAcceptedAt: new Date('2026-12-20T00:00:00.000Z'),
              optInDesktopTracking: true,
              optInBrowserExtension: true,
            }),
          }),
        }),
        lean: () => ({ exec: async () => ({ timezone: 'Asia/Manila' }) }),
      }),
    };

    const noop = {
      updateOne: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ modifiedCount: 0 }),
      create: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ deletedCount: 0 }),
      find: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => [] }) }),
    };

    const service = new DesktopTrackingService(
      noop as never,
      noop as never,
      segmentModel as never,
      noop as never,
      appRuleModel as never,
      noop as never,
      noop as never,
      noop as never,
      projectModel as never,
      repoModel as never,
      noop as never,
      noop as never,
      prefModel as never,
    );

    const res = await service.ingestBatch(userId, [
      {
        segmentId: 'seg-proj-1',
        source: 'browser',
        appName: 'Chrome',
        domain: 'youtube.com',
        startedAt: '2026-12-23T02:00:00.000Z',
        endedAt: '2026-12-23T02:15:00.000Z',
        durationSeconds: 900,
      },
    ]);

    expect(res.inserted).toBe(1);
    expect(insertedDocs).toHaveLength(1);
    expect(insertedDocs[0].classification).toBe('productive');
    expect(String(insertedDocs[0].projectId)).toBe(projectAId.toString());
  });
});
