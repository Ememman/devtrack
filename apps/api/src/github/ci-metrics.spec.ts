import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { computeCiDeploymentMetrics, type RawCiEventInput } from './ci-metrics.util';
import { GitHubService } from './github.service';

describe('CI & Deployment Metrics (DORA calculations & User A/B isolation)', () => {
  it('computes CI pass rate, median duration, deploy frequency, change failure rate, and MTTR', () => {
    const events: RawCiEventInput[] = [
      {
        id: '1',
        kind: 'ci_run',
        repositoryName: 'ememman/devtrack',
        name: 'CI',
        status: 'success',
        durationSeconds: 120,
        url: 'https://github.com/ememman/devtrack/actions/runs/1',
        occurredAt: new Date('2026-12-20T01:00:00.000Z'),
      },
      {
        id: '2',
        kind: 'ci_run',
        repositoryName: 'ememman/devtrack',
        name: 'CI',
        status: 'failure',
        durationSeconds: 60,
        url: 'https://github.com/ememman/devtrack/actions/runs/2',
        occurredAt: new Date('2026-12-20T02:00:00.000Z'),
      },
      {
        id: '3',
        kind: 'ci_run',
        repositoryName: 'ememman/devtrack',
        name: 'CI',
        status: 'success',
        durationSeconds: 180,
        url: 'https://github.com/ememman/devtrack/actions/runs/3',
        occurredAt: new Date('2026-12-20T04:00:00.000Z'),
      },
      {
        id: 'd1',
        kind: 'deployment',
        repositoryName: 'ememman/devtrack',
        name: 'Deploy (production)',
        status: 'failure',
        url: 'https://github.com/ememman/devtrack/deployments',
        occurredAt: new Date('2026-12-21T00:00:00.000Z'),
      },
      {
        id: 'd2',
        kind: 'deployment',
        repositoryName: 'ememman/devtrack',
        name: 'Deploy (production)',
        status: 'success',
        url: 'https://github.com/ememman/devtrack/deployments',
        occurredAt: new Date('2026-12-21T02:30:00.000Z'), // 2.5h MTTR
      },
    ];

    const res = computeCiDeploymentMetrics(events, 14);
    expect(res.ci.totalRuns).toBe(3);
    expect(res.ci.passedRuns).toBe(2);
    expect(res.ci.failedRuns).toBe(1);
    expect(res.ci.passRatePercent).toBe(66.7);
    expect(res.ci.medianDurationSeconds).toBe(120);

    expect(res.deployments.totalDeployments).toBe(2);
    expect(res.deployments.deploymentsPerWeek).toBe(1); // 2 deploys / 2 weeks
    expect(res.deployments.changeFailureRatePercent).toBe(50);
    expect(res.deployments.mttrHours).toBe(2.5);
  });

  it('isolates getCiDeploymentMetrics strictly by authenticated userId', async () => {
    const userAId = new Types.ObjectId();
    const userBId = new Types.ObjectId();

    const storedEvents = [
      {
        _id: new Types.ObjectId(),
        userId: userAId,
        kind: 'ci_run' as const,
        repositoryName: 'userA/app',
        name: 'CI',
        status: 'success' as const,
        durationSeconds: 90,
        url: 'https://github.com/userA/app/actions',
        occurredAt: new Date(),
      },
      {
        _id: new Types.ObjectId(),
        userId: userBId,
        kind: 'ci_run' as const,
        repositoryName: 'userB/secret',
        name: 'CI',
        status: 'failure' as const,
        durationSeconds: 500,
        url: 'https://github.com/userB/secret/actions',
        occurredAt: new Date(),
      },
    ];

    const ciEventModel = {
      find: vi.fn((filter: { userId: Types.ObjectId }) => ({
        sort: () => ({
          limit: () => ({
            lean: () => ({
              exec: async () => storedEvents.filter((e) => e.userId.equals(filter.userId)),
            }),
          }),
        }),
      })),
    };
    const releaseModel = {
      find: vi.fn().mockReturnValue({
        sort: () => ({ limit: () => ({ lean: () => ({ exec: async () => [] }) }) }),
      }),
    };

    const svc = Object.create(GitHubService.prototype) as GitHubService;
    (svc as unknown as { ciEventModel: typeof ciEventModel }).ciEventModel = ciEventModel;
    (svc as unknown as { releaseModel: typeof releaseModel }).releaseModel = releaseModel;

    const metricsA = await svc.getCiDeploymentMetrics(userAId.toString(), 30);
    expect(metricsA.ci.totalRuns).toBe(1);
    expect(metricsA.byRepository.map((r) => r.repositoryName)).toEqual(['userA/app']);
  });
});
