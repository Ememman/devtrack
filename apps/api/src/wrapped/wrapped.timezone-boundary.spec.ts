import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WrappedService } from './wrapped.service';

interface MockCommit {
  repositoryName: string;
  committedAt: Date;
}

function createHarness(timezone: string, commits: MockCommit[]) {
  const yearlyModel = {
    findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
    findOneAndUpdate: vi.fn(async (_filter: unknown, update: { $set: { snapshot: unknown } }) => ({
      _id: new Types.ObjectId(),
      snapshot: update.$set.snapshot,
    })),
  };

  const monthlyModel = {
    findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
    findOneAndUpdate: vi.fn(async (_filter: unknown, update: { $set: { snapshot: unknown } }) => ({
      _id: new Types.ObjectId(),
      snapshot: update.$set.snapshot,
    })),
  };

  const emptyFind = () => ({
    sort: () => ({ lean: () => ({ exec: async () => [] }) }),
    lean: () => ({ exec: async () => [] }),
  });

  const filterCommits = (query: { committedAt?: { $gte?: Date; $lte?: Date } }) => {
    const gte = query.committedAt?.$gte?.getTime() ?? -Infinity;
    const lte = query.committedAt?.$lte?.getTime() ?? Infinity;
    return commits
      .filter((c) => {
        const t = c.committedAt.getTime();
        return t >= gte && t <= lte;
      })
      .sort((a, b) => a.committedAt.getTime() - b.committedAt.getTime());
  };

  const commitModel = {
    find: vi.fn((query: { committedAt?: { $gte?: Date; $lte?: Date } }) => ({
      sort: () => ({
        lean: () => ({ exec: async () => filterCommits(query) }),
      }),
    })),
    countDocuments: vi.fn(async (query: { committedAt?: { $gte?: Date; $lte?: Date } }) => {
      return filterCommits(query).length;
    }),
  };

  const repoModel = {
    find: vi.fn().mockReturnValue({
      lean: () => ({
        exec: async () => [
          {
            fullName: 'user/devtrack',
            visibility: 'public',
            repoCreatedAt: new Date('2025-06-01T00:00:00.000Z'),
          },
        ],
      }),
    }),
  };

  const countZero = { find: vi.fn(emptyFind), countDocuments: vi.fn(async () => 0) };
  const prefModel = {
    findOne: vi.fn().mockReturnValue({
      lean: () => ({ exec: async () => ({ timezone }) }),
    }),
  };

  const service = new WrappedService(
    monthlyModel as never,
    yearlyModel as never,
    repoModel as never,
    commitModel as never,
    countZero as never, // issueModel
    countZero as never, // prModel
    countZero as never, // reviewModel
    countZero as never, // segmentModel
    countZero as never, // focusModel
    countZero as never, // projectModel
    countZero as never, // journalModel
    countZero as never, // techModel
    undefined, // shareLinkModel
    prefModel as never,
  );

  return { service, yearlyModel };
}

describe('WrappedService 2026 Yearly Wrapped Dec 31 / Jan 1 timezone boundaries', () => {
  const userId = new Types.ObjectId().toString();

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Asia/Manila (UTC+8): includes Jan 1 00:30 local, excludes Jan 1 2027 00:30 local, locks after local midnight', async () => {
    vi.useFakeTimers();
    // 2027-01-01 01:00:00+08:00 (still Dec 31 17:00 UTC)
    vi.setSystemTime(new Date('2026-12-31T17:00:00.000Z'));

    const commits: MockCommit[] = [
      // 2025-12-31 23:30 Manila -> belongs to 2025
      { repositoryName: 'user/year-2025', committedAt: new Date('2025-12-31T15:30:00.000Z') },
      // 2026-01-01 00:30 Manila -> MUST belong to 2026
      { repositoryName: 'user/jan1-2026', committedAt: new Date('2025-12-31T16:30:00.000Z') },
      // 2026-12-30 22:00 Manila -> 2026-12-30 local
      { repositoryName: 'user/dec30-2026', committedAt: new Date('2026-12-30T14:00:00.000Z') },
      // 2026-12-31 01:00 Manila -> 2026-12-31 local (same UTC day 2026-12-30!)
      { repositoryName: 'user/dec31-2026', committedAt: new Date('2026-12-30T17:00:00.000Z') },
      // 2027-01-01 00:30 Manila -> belongs to 2027, MUST NOT be in 2026
      { repositoryName: 'user/jan1-2027', committedAt: new Date('2026-12-31T16:30:00.000Z') },
    ];

    const { service } = createHarness('Asia/Manila', commits);
    const report = await service.getOrGenerateYearly(userId, 2026, true);

    expect(report.githubHighlights.totalCommits).toBe(3);
    const repoNames = (report.developerHighlights.topRepositories ?? []).map((r) => r.name);
    expect(repoNames).toContain('user/jan1-2026');
    expect(repoNames).not.toContain('user/year-2025');
    expect(repoNames).not.toContain('user/jan1-2027');
    // Dec 30 Manila + Dec 31 Manila form a 2-day local streak (both are Dec 30 in UTC)
    expect(report.githubHighlights.longestStreakDays).toBe(2);
    // It is already Jan 1, 2027 in Asia/Manila -> 2026 is a past year and must lock
    expect(report.snapshotLocked).toBe(true);
  });

  it('America/New_York (UTC-5): includes Dec 31 21:00 EST, excludes Dec 31 2025 21:00 EST, does not lock early', async () => {
    vi.useFakeTimers();
    // 2026-12-31 21:00:00-05:00 (already Jan 1 02:00 UTC)
    vi.setSystemTime(new Date('2027-01-01T02:00:00.000Z'));

    const commits: MockCommit[] = [
      // 2025-12-31 21:00 EST (2026-01-01T02:00Z) -> belongs to 2025, MUST NOT be in 2026
      { repositoryName: 'user/nye-2025-est', committedAt: new Date('2026-01-01T02:00:00.000Z') },
      // 2026-01-01 00:30 EST (2026-01-01T05:30Z) -> belongs to 2026
      { repositoryName: 'user/jan1-2026-est', committedAt: new Date('2026-01-01T05:30:00.000Z') },
      // 2026-12-31 21:00 EST (2027-01-01T02:00Z) -> MUST belong to 2026
      { repositoryName: 'user/nye-2026-est', committedAt: new Date('2027-01-01T02:00:00.000Z') },
      // 2027-01-01 00:30 EST (2027-01-01T05:30Z) -> belongs to 2027
      { repositoryName: 'user/jan1-2027-est', committedAt: new Date('2027-01-01T05:30:00.000Z') },
    ];

    const { service } = createHarness('America/New_York', commits);
    const report = await service.getOrGenerateYearly(userId, 2026, true);

    expect(report.githubHighlights.totalCommits).toBe(2);
    const repoNames = (report.developerHighlights.topRepositories ?? []).map((r) => r.name);
    expect(repoNames).toContain('user/jan1-2026-est');
    expect(repoNames).toContain('user/nye-2026-est');
    expect(repoNames).not.toContain('user/nye-2025-est');
    expect(repoNames).not.toContain('user/jan1-2027-est');
    // Still Dec 31, 2026 in New York -> must NOT lock 2026 snapshot early
    expect(report.snapshotLocked).toBe(false);
  });

  it('Pacific/Auckland (UTC+13 NZDT): includes Jan 1 00:30 NZDT, excludes Jan 1 2027 00:30 NZDT, locks after NZDT midnight', async () => {
    vi.useFakeTimers();
    // 2027-01-01 01:00:00+13:00 (2026-12-31T12:00Z)
    vi.setSystemTime(new Date('2026-12-31T12:00:00.000Z'));

    const commits: MockCommit[] = [
      // 2025-12-31 23:30 NZDT (2025-12-31T10:30Z) -> belongs to 2025
      { repositoryName: 'user/devtrack', committedAt: new Date('2025-12-31T10:30:00.000Z') },
      // 2026-01-01 00:30 NZDT (2025-12-31T11:30Z) -> MUST belong to 2026
      { repositoryName: 'user/devtrack', committedAt: new Date('2025-12-31T11:30:00.000Z') },
      // 2026-12-31 23:30 NZDT (2026-12-31T10:30Z) -> MUST belong to 2026
      { repositoryName: 'user/devtrack', committedAt: new Date('2026-12-31T10:30:00.000Z') },
      // 2027-01-01 00:30 NZDT (2026-12-31T11:30Z) -> belongs to 2027
      { repositoryName: 'user/devtrack', committedAt: new Date('2026-12-31T11:30:00.000Z') },
    ];

    const { service } = createHarness('Pacific/Auckland', commits);
    const report = await service.getOrGenerateYearly(userId, 2026, true);

    expect(report.githubHighlights.totalCommits).toBe(2);
    expect(report.snapshotLocked).toBe(true);
  });

  it('America/New_York DST spring-forward (March 2026) and fall-back (November 2026) monthly bounds', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'));

    // March 2026 in America/New_York starts EST (UTC-5) and ends EDT (UTC-4)
    // Start: 2026-03-01 00:00 EST = 2026-03-01T05:00:00.000Z
    // End:   2026-03-31 23:59:59.999 EDT = 2026-04-01T03:59:59.999Z
    const marchCommits: MockCommit[] = [
      // Feb 28 23:30 EST -> excluded
      { repositoryName: 'user/feb-est', committedAt: new Date('2026-03-01T04:30:00.000Z') },
      // Mar 1 00:30 EST -> included
      { repositoryName: 'user/mar1-est', committedAt: new Date('2026-03-01T05:30:00.000Z') },
      // Mar 31 23:30 EDT (Apr 1 03:30Z) -> included!
      { repositoryName: 'user/mar31-edt', committedAt: new Date('2026-04-01T03:30:00.000Z') },
      // Apr 1 00:30 EDT (Apr 1 04:30Z) -> excluded
      { repositoryName: 'user/apr1-edt', committedAt: new Date('2026-04-01T04:30:00.000Z') },
    ];

    const { service: marchSvc } = createHarness('America/New_York', marchCommits);
    const marchReport = await marchSvc.getOrGenerateMonthly(userId, 2026, 3, true);
    expect(marchReport.githubHighlights.totalCommits).toBe(2);
    const marchRepos = (marchReport.developerHighlights.topRepositories ?? []).map((r) => r.name);
    expect(marchRepos).toContain('user/mar1-est');
    expect(marchRepos).toContain('user/mar31-edt');
    expect(marchRepos).not.toContain('user/feb-est');
    expect(marchRepos).not.toContain('user/apr1-edt');

    // November 2026 in America/New_York starts EDT (UTC-4) and ends EST (UTC-5)
    // Start: 2026-11-01 00:00 EDT = 2026-11-01T04:00:00.000Z
    // End:   2026-11-30 23:59:59.999 EST = 2026-12-01T04:59:59.999Z
    const novCommits: MockCommit[] = [
      // Oct 31 23:30 EDT (Nov 1 03:30Z) -> excluded
      { repositoryName: 'user/oct31-edt', committedAt: new Date('2026-11-01T03:30:00.000Z') },
      // Nov 1 00:30 EDT (Nov 1 04:30Z) -> included
      { repositoryName: 'user/nov1-edt', committedAt: new Date('2026-11-01T04:30:00.000Z') },
      // Nov 30 23:30 EST (Dec 1 04:30Z) -> included!
      { repositoryName: 'user/nov30-est', committedAt: new Date('2026-12-01T04:30:00.000Z') },
      // Dec 1 00:30 EST (Dec 1 05:30Z) -> excluded
      { repositoryName: 'user/dec1-est', committedAt: new Date('2026-12-01T05:30:00.000Z') },
    ];

    const { service: novSvc } = createHarness('America/New_York', novCommits);
    const novReport = await novSvc.getOrGenerateMonthly(userId, 2026, 11, true);
    expect(novReport.githubHighlights.totalCommits).toBe(2);
    const novRepos = (novReport.developerHighlights.topRepositories ?? []).map((r) => r.name);
    expect(novRepos).toContain('user/nov1-edt');
    expect(novRepos).toContain('user/nov30-est');
    expect(novRepos).not.toContain('user/oct31-edt');
    expect(novRepos).not.toContain('user/dec1-est');
  });
});
