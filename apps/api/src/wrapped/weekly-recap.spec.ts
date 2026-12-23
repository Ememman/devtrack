import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { WrappedService } from './wrapped.service';

describe('WrappedService.getWeeklyRecap (timezone, weekStartsOn, soft-delete exclusion & user isolation)', () => {
  const userAId = new Types.ObjectId();
  const userBId = new Types.ObjectId();

  function buildService(opts: {
    timezone: string;
    weekStartsOn: 0 | 1;
    commits?: Array<{ userId: Types.ObjectId; repositoryName: string; committedAt: Date }>;
    segments?: Array<{
      userId: Types.ObjectId;
      appName: string;
      classification: string;
      startedAt: Date;
      durationSeconds: number;
      isBackgroundAudio?: boolean;
      isIdle?: boolean;
      isManual?: boolean;
      softDeletedAt?: Date | null;
    }>;
  }) {
    const commits = opts.commits ?? [];
    const segments = opts.segments ?? [];

    const matchRange = (date: Date, q?: { $gte?: Date; $lte?: Date }) => {
      const t = date.getTime();
      return t >= (q?.$gte?.getTime() ?? -Infinity) && t <= (q?.$lte?.getTime() ?? Infinity);
    };

    const commitModel = {
      find: vi.fn((q: { userId: Types.ObjectId; committedAt?: { $gte?: Date; $lte?: Date } }) => ({
        lean: () => ({
          exec: async () =>
            commits.filter((c) => c.userId.equals(q.userId) && matchRange(c.committedAt, q.committedAt)),
        }),
      })),
      countDocuments: vi.fn(
        async (q: { userId: Types.ObjectId; committedAt?: { $gte?: Date; $lte?: Date } }) =>
          commits.filter((c) => c.userId.equals(q.userId) && matchRange(c.committedAt, q.committedAt)).length,
      ),
    };

    const segmentModel = {
      find: vi.fn(
        (q: {
          userId: Types.ObjectId;
          softDeletedAt?: null;
          startedAt?: { $gte?: Date; $lte?: Date };
        }) => ({
          lean: () => ({
            exec: async () =>
              segments.filter(
                (s) =>
                  s.userId.equals(q.userId) &&
                  (q.softDeletedAt === null ? s.softDeletedAt == null : true) &&
                  matchRange(s.startedAt, q.startedAt),
              ),
          }),
        }),
      ),
    };

    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({
          exec: async () => ({ timezone: opts.timezone, weekStartsOn: opts.weekStartsOn }),
        }),
      }),
    };

    const zeroModel = {
      find: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => [] }) }),
      countDocuments: vi.fn(async () => 0),
    };

    return new WrappedService(
      zeroModel as never,
      zeroModel as never,
      zeroModel as never,
      commitModel as never,
      zeroModel as never,
      zeroModel as never,
      zeroModel as never,
      segmentModel as never,
      zeroModel as never,
      zeroModel as never,
      zeroModel as never,
      zeroModel as never,
      undefined,
      prefModel as never,
    );
  }

  it('respects weekStartsOn (Monday vs Sunday), computes WoW deltas, excludes soft-deleted segments, and isolates User A from User B', async () => {
    // Wednesday 2026-12-23 in Asia/Manila
    const now = new Date('2026-12-23T04:00:00.000Z');
    const commits = [
      // Prior week (Mon Dec 14 - Sun Dec 20): 1 commit for User A
      { userId: userAId, repositoryName: 'userA/devtrack', committedAt: new Date('2026-12-16T03:00:00.000Z') },
      // Current week (Mon Dec 21 - Sun Dec 27): 2 commits for User A
      { userId: userAId, repositoryName: 'userA/devtrack', committedAt: new Date('2026-12-21T03:00:00.000Z') },
      { userId: userAId, repositoryName: 'userA/devtrack', committedAt: new Date('2026-12-23T03:00:00.000Z') },
      // User B commit in same week -> must never appear for User A
      { userId: userBId, repositoryName: 'userB/secret', committedAt: new Date('2026-12-22T03:00:00.000Z') },
    ];
    const segments = [
      {
        userId: userAId,
        appName: 'VS Code',
        classification: 'productive',
        startedAt: new Date('2026-12-22T02:00:00.000Z'),
        durationSeconds: 7200, // 2.0h
        softDeletedAt: null,
      },
      {
        userId: userAId,
        appName: 'VS Code',
        classification: 'productive',
        startedAt: new Date('2026-12-22T05:00:00.000Z'),
        durationSeconds: 3600, // soft-deleted -> must be excluded
        softDeletedAt: new Date('2026-12-23T00:00:00.000Z'),
      },
    ];

    const svcMon = buildService({ timezone: 'Asia/Manila', weekStartsOn: 1, commits, segments });
    const recapMon = await svcMon.getWeeklyRecap(userAId.toString(), 0, now);

    expect(recapMon.startDateKey).toBe('2026-12-21');
    expect(recapMon.endDateKey).toBe('2026-12-27');
    expect(recapMon.github.commits).toBe(2);
    expect(recapMon.deltas.commitsPercent).toBe(100); // 2 vs 1 = +100%
    expect(recapMon.productivity.trackedProductiveHours).toBe(2); // soft-deleted excluded
    expect(recapMon.topRepositories.map((r) => r.name)).toEqual(['userA/devtrack']);
    expect(recapMon.dailyBreakdown).toHaveLength(7);

    // Sunday week start -> Sun Dec 20 to Sat Dec 26
    const svcSun = buildService({ timezone: 'Asia/Manila', weekStartsOn: 0, commits, segments });
    const recapSun = await svcSun.getWeeklyRecap(userAId.toString(), 0, now);
    expect(recapSun.startDateKey).toBe('2026-12-20');
    expect(recapSun.endDateKey).toBe('2026-12-26');
  });
});
