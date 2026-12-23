import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { buildAttentionInbox, type AttentionPrRecord } from './attention-inbox.util';
import { GitHubService } from './github.service';

describe('Needs Your Attention Inbox (Failing CI, Reviews Needed, Stale PRs & User Isolation)', () => {
  const now = new Date('2026-12-23T12:00:00.000Z');

  it('classifies failing CI (critical), reviews needed, and stale PRs sorted by severity and age', () => {
    const prs: AttentionPrRecord[] = [
      {
        githubPrId: 101,
        prNumber: 12,
        repositoryName: 'ememman/devtrack',
        title: 'Fix auth cookie rotation',
        status: 'open',
        reviewStatus: 'approved',
        ciStatus: 'failing',
        url: 'https://github.com/ememman/devtrack/pull/12',
        openedAt: new Date('2026-12-22T12:00:00.000Z'), // 1 day old
      },
      {
        githubPrId: 102,
        prNumber: 9,
        repositoryName: 'ememman/devtrack',
        title: 'Refactor analytics rollups',
        status: 'open',
        reviewStatus: 'changes_requested',
        ciStatus: 'passing',
        url: 'https://github.com/ememman/devtrack/pull/9',
        openedAt: new Date('2026-12-10T12:00:00.000Z'), // 13 days old (stale!)
      },
      {
        githubPrId: 103,
        prNumber: 14,
        repositoryName: 'ememman/devtrack',
        title: 'Already merged PR',
        status: 'merged',
        reviewStatus: 'pending',
        ciStatus: 'failing',
        url: 'https://github.com/ememman/devtrack/pull/14',
        openedAt: new Date('2026-12-01T12:00:00.000Z'),
      },
    ];

    const res = buildAttentionInbox(prs, { staleDays: 5, now });
    expect(res.counts).toEqual({ failingCi: 1, reviewNeeded: 1, stalePr: 1 });
    expect(res.totalCount).toBe(3);
    // Critical failing CI must come first
    expect(res.items[0].category).toBe('failing_ci');
    expect(res.items[0].severity).toBe('critical');
    expect(res.items[1].severity).toBe('high');
  });

  it('isolates getAttentionInbox strictly by authenticated userId (User A never sees User B PRs)', async () => {
    const userAId = new Types.ObjectId();
    const userBId = new Types.ObjectId();

    const storedPrs = [
      {
        userId: userAId,
        githubPrId: 1,
        prNumber: 1,
        repositoryName: 'userA/repo',
        title: 'User A PR',
        status: 'open',
        reviewStatus: 'pending',
        ciStatus: 'failing',
        url: 'https://github.com/userA/repo/pull/1',
        openedAt: new Date('2026-12-15T00:00:00.000Z'),
      },
      {
        userId: userBId,
        githubPrId: 2,
        prNumber: 2,
        repositoryName: 'userB/secret-repo',
        title: 'User B Secret PR',
        status: 'open',
        reviewStatus: 'pending',
        ciStatus: 'failing',
        url: 'https://github.com/userB/secret-repo/pull/2',
        openedAt: new Date('2026-12-10T00:00:00.000Z'),
      },
    ];

    const prModel = {
      find: vi.fn((filter: { userId: Types.ObjectId; status: string }) => ({
        sort: () => ({
          limit: () => ({
            lean: () => ({
              exec: async () =>
                storedPrs.filter(
                  (p) => p.userId.equals(filter.userId) && p.status === filter.status,
                ),
            }),
          }),
        }),
      })),
    };

    const svc = Object.create(GitHubService.prototype) as GitHubService;
    (svc as unknown as { prModel: typeof prModel }).prModel = prModel;

    const inboxA = await svc.getAttentionInbox(userAId.toString(), 5);
    expect(inboxA.items.every((i) => i.repositoryName === 'userA/repo')).toBe(true);
    expect(inboxA.items.some((i) => i.repositoryName.includes('userB'))).toBe(false);
  });
});
