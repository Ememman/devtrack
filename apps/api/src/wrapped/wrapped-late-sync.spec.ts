import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { WrappedService } from './wrapped.service';

describe('WrappedService late-sync snapshot handling & share link bounds', () => {
  const userId = new Types.ObjectId().toString();

  function buildService(overrides: Record<string, unknown> = {}) {
    const emptyFind = {
      find: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => [] }),
        sort: () => ({ lean: () => ({ exec: async () => [] }) }),
      }),
      countDocuments: vi.fn().mockReturnValue({ exec: async () => 0 }),
      exists: vi.fn().mockReturnValue({ exec: async () => null }),
    };

    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ timezone: 'UTC' }) }),
      }),
    };

    const monthlyModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
      findOneAndUpdate: vi.fn(async (_filter, update) => ({
        _id: new Types.ObjectId(),
        ...update.$set,
      })),
    };

    const yearlyModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
      findOneAndUpdate: vi.fn(async (_filter, update) => ({
        _id: new Types.ObjectId(),
        ...update.$set,
      })),
    };

    const shareLinkModel = {
      create: vi.fn(async (doc) => ({ _id: new Types.ObjectId(), ...doc })),
    };

    return {
      monthlyModel,
      yearlyModel,
      shareLinkModel,
      service: new WrappedService(
        (overrides.monthlyModel ?? monthlyModel) as never,
        (overrides.yearlyModel ?? yearlyModel) as never,
        emptyFind as never,
        (overrides.commitModel ?? emptyFind) as never,
        emptyFind as never,
        emptyFind as never,
        emptyFind as never,
        (overrides.segmentModel ?? emptyFind) as never,
        emptyFind as never,
        emptyFind as never,
        emptyFind as never,
        emptyFind as never,
        (overrides.shareLinkModel ?? shareLinkModel) as never,
        prefModel as never,
      ),
    };
  }

  it('flags hasLateData=true on a locked past snapshot when newer commits arrive and refreshes on forceRegenerate', async () => {
    const existingId = new Types.ObjectId();
    const existingDoc = {
      _id: existingId,
      snapshotLocked: true,
      snapshotGeneratedAt: new Date('2026-02-01T00:00:00.000Z'),
      revision: 1,
      snapshot: {
        id: existingId.toString(),
        periodType: 'monthly',
        year: 2026,
        month: 1,
        label: 'January 2026',
        generatedAt: '2026-02-01T00:00:00.000Z',
        snapshotLocked: true,
        developerHighlights: {
          mostActiveRepository: 'devtrack',
          topRepositories: [{ name: 'devtrack', commits: 10, visibility: 'public' }],
        },
      },
    };

    const monthlyModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => existingDoc }) }),
      findOneAndUpdate: vi.fn(async (_filter, update) => ({
        _id: existingId,
        ...update.$set,
      })),
    };
    const commitModel = {
      find: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => [] }),
        sort: () => ({ lean: () => ({ exec: async () => [] }) }),
      }),
      countDocuments: vi.fn().mockReturnValue({ exec: async () => 0 }),
      exists: vi.fn().mockReturnValue({ exec: async () => ({ _id: new Types.ObjectId() }) }),
    };

    const { service } = buildService({ monthlyModel, commitModel });

    // Without forceRegenerate: returns locked snapshot flagged with hasLateData=true
    const readOnly = await service.getOrGenerateMonthly(userId, 2026, 1, false);
    expect(readOnly.hasLateData).toBe(true);
    expect(readOnly.revision).toBe(1);
    expect(monthlyModel.findOneAndUpdate).not.toHaveBeenCalled();

    // With forceRegenerate=true and late data detected: regenerates and bumps revision to 2
    const refreshed = await service.getOrGenerateMonthly(userId, 2026, 1, true);
    expect(refreshed.hasLateData).toBe(false);
    expect(refreshed.revision).toBe(2);
    expect(monthlyModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  it('keeps locked snapshot immutable on forceRegenerate when no late data arrived', async () => {
    const existingId = new Types.ObjectId();
    const existingDoc = {
      _id: existingId,
      snapshotLocked: true,
      snapshotGeneratedAt: new Date('2026-02-01T00:00:00.000Z'),
      revision: 1,
      snapshot: {
        id: existingId.toString(),
        periodType: 'monthly',
        year: 2026,
        month: 1,
        label: 'January 2026',
        generatedAt: '2026-02-01T00:00:00.000Z',
        snapshotLocked: true,
        developerHighlights: {
          mostActiveRepository: 'devtrack',
          topRepositories: [{ name: 'devtrack', commits: 10, visibility: 'public' }],
        },
      },
    };

    const monthlyModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => existingDoc }) }),
      findOneAndUpdate: vi.fn(),
    };

    const { service } = buildService({ monthlyModel });
    const res = await service.getOrGenerateMonthly(userId, 2026, 1, true);
    expect(res.hasLateData).toBe(false);
    expect(monthlyModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('clamps invalid or out-of-range share link expiresInDays safely to 1-90 days', async () => {
    const reportId = new Types.ObjectId();
    const monthlyModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({
          exec: async () => ({ _id: reportId, snapshot: { label: 'Jan 2026' } }),
        }),
      }),
    };
    const { service, shareLinkModel } = buildService({ monthlyModel });

    await service.createShareLink(userId, {
      reportId: reportId.toString(),
      periodType: 'monthly',
      expiresInDays: Number.NaN,
    });

    const createdDoc = shareLinkModel.create.mock.calls[0]?.[0] as { expiresAt: Date };
    const diffDays = Math.round((createdDoc.expiresAt.getTime() - Date.now()) / 86_400_000);
    expect(diffDays).toBeGreaterThanOrEqual(13);
    expect(diffDays).toBeLessThanOrEqual(15);
  });
});
