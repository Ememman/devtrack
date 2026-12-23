import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { ProductivityService } from './productivity.service';
import { WrappedService } from '../wrapped/wrapped.service';

interface SegmentRow {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  source: 'desktop' | 'browser';
  appName: string;
  classification: 'productive' | 'distracting' | 'neutral' | 'idle' | 'unclassified';
  startedAt: Date;
  endedAt: Date;
  durationSeconds: number;
  isBackgroundAudio: boolean;
  isIdle: boolean;
  isManual?: boolean;
  softDeletedAt?: Date | null;
}

function matchesSoftDeleteFilter(doc: SegmentRow, query: Record<string, unknown>): boolean {
  if ('softDeletedAt' in query && query.softDeletedAt === null) {
    return doc.softDeletedAt == null;
  }
  if (Array.isArray(query.$or)) {
    const hasSoftDeleteClause = query.$or.some(
      (clause: Record<string, unknown>) => 'softDeletedAt' in clause,
    );
    if (hasSoftDeleteClause) {
      return doc.softDeletedAt == null;
    }
  }
  // If query does not filter softDeletedAt, MongoDB returns soft-deleted docs too
  return true;
}

describe('Soft-deleted segments exclusion (Analytics & Wrapped)', () => {
  const userId = new Types.ObjectId().toString();
  const userObjId = new Types.ObjectId(userId);

  const activeSeg: SegmentRow = {
    _id: new Types.ObjectId(),
    userId: userObjId,
    source: 'desktop',
    appName: 'VS Code',
    classification: 'productive',
    startedAt: new Date('2026-06-10T02:00:00.000Z'),
    endedAt: new Date('2026-06-10T03:00:00.000Z'),
    durationSeconds: 3600,
    isBackgroundAudio: false,
    isIdle: false,
    softDeletedAt: null,
  };

  const softDeletedSeg: SegmentRow = {
    _id: new Types.ObjectId(),
    userId: userObjId,
    source: 'desktop',
    appName: 'VS Code',
    classification: 'productive',
    startedAt: new Date('2026-06-10T04:00:00.000Z'),
    endedAt: new Date('2026-06-10T05:00:00.000Z'),
    durationSeconds: 3600,
    isBackgroundAudio: false,
    isIdle: false,
    softDeletedAt: new Date('2026-12-20T00:00:00.000Z'),
  };

  const allSegments = [activeSeg, softDeletedSeg];

  it('ProductivityService.getProductivitySummary excludes soft-deleted segments so they do not double-count with rollups', async () => {
    const segmentModel = {
      find: vi.fn((query: Record<string, unknown>) => ({
        sort: () => ({
          lean: () => ({
            exec: async () => allSegments.filter((s) => matchesSoftDeleteFilter(s, query)),
          }),
        }),
      })),
    };

    const rollupModel = {
      find: vi.fn().mockReturnValue({
        lean: () => ({
          exec: async () => [
            {
              dateKey: '2026-06-10',
              productiveSeconds: 3600, // already rolled up from softDeletedSeg
              distractingSeconds: 0,
              neutralSeconds: 0,
              idleSeconds: 0,
              unclassifiedSeconds: 0,
              backgroundAudioSeconds: 0,
              totalSwitches: 0,
              distractionSessionsCount: 0,
              topApps: [{ name: 'VS Code', seconds: 3600 }],
            },
          ],
        }),
      }),
    };

    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ timezone: 'Asia/Manila' }) }),
      }),
    };

    const emptyModel = { find: vi.fn().mockReturnValue({ sort: () => ({ lean: () => ({ exec: async () => [] }) }) }) };

    const service = new ProductivityService(
      segmentModel as never,
      rollupModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      prefModel as never,
    );

    const summary = await service.getProductivitySummary(userId, 'daily', '2026-06-10');
    // 3600 (activeSeg) + 3600 (rollup) = 7200; must NOT be 10800 (double-counted softDeletedSeg)
    expect(summary.productiveSeconds).toBe(7200);
  });

  it('WrappedService.getOrGenerateYearly excludes soft-deleted segments', async () => {
    const yearlyModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
      findOneAndUpdate: vi.fn(async (_f: unknown, u: { $set: { snapshot: unknown } }) => ({
        _id: new Types.ObjectId(),
        snapshot: u.$set.snapshot,
      })),
    };

    const segmentModel = {
      find: vi.fn((query: Record<string, unknown>) => ({
        lean: () => ({
          exec: async () => allSegments.filter((s) => matchesSoftDeleteFilter(s, query)),
        }),
      })),
    };

    const emptyFind = () => ({
      sort: () => ({ lean: () => ({ exec: async () => [] }) }),
      lean: () => ({ exec: async () => [] }),
    });
    const emptyModel = { find: vi.fn(emptyFind), countDocuments: vi.fn(async () => 0) };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ timezone: 'Asia/Manila' }) }),
      }),
    };

    const service = new WrappedService(
      yearlyModel as never,
      yearlyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      segmentModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      undefined,
      prefModel as never,
    );

    const report = await service.getOrGenerateYearly(userId, 2026, true);
    // Only activeSeg (1.0h) should be counted, NOT softDeletedSeg (which would make it 2.0h)
    expect(report.productivityHighlights.totalProductiveHours).toBe(1);
  });
});
