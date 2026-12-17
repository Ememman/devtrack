import type { WrappedReportRecord } from '@devtrack/shared-types';
import { describe, expect, it } from 'vitest';
import {
  classifyWithExplanation,
  RULE_PACKS,
} from '../desktop-tracking/classification-engine.util';
import { computeEngineeringMetrics } from '../github/engineering-metrics.util';
import { sanitizeWrappedForPublicShare } from './wrapped.service';

describe('Product Enhancement #1 — GitHub Engineering Metrics', () => {
  it('computes median/avg PR cycle time, merge rate, open WIP age, and commit size buckets', () => {
    const now = new Date('2026-12-17T12:00:00.000Z');
    const prs = [
      // 4h cycle
      {
        status: 'merged' as const,
        openedAt: new Date('2026-12-10T08:00:00.000Z'),
        mergedAt: new Date('2026-12-10T12:00:00.000Z'),
      },
      // 10h cycle
      {
        status: 'merged' as const,
        openedAt: new Date('2026-12-11T00:00:00.000Z'),
        mergedAt: new Date('2026-12-11T10:00:00.000Z'),
      },
      // 40h cycle (median of [4, 10, 40] = 10; avg = 18)
      {
        status: 'merged' as const,
        openedAt: new Date('2026-12-12T00:00:00.000Z'),
        mergedAt: new Date('2026-12-13T16:00:00.000Z'),
      },
      // closed unmerged -> merge rate = 3 / 4 = 75%
      {
        status: 'closed' as const,
        openedAt: new Date('2026-12-12T00:00:00.000Z'),
        closedAt: new Date('2026-12-12T05:00:00.000Z'),
      },
      // open 24h & 72h -> avg 48h, oldest 72h
      {
        status: 'open' as const,
        openedAt: new Date('2026-12-16T12:00:00.000Z'),
      },
      {
        status: 'open' as const,
        openedAt: new Date('2026-12-14T12:00:00.000Z'),
      },
    ];

    const commits = [
      { additions: 5, deletions: 2 }, // xs (7)
      { additions: 20, deletions: 10 }, // s (30)
      { additions: 100, deletions: 50 }, // m (150)
      { additions: 250, deletions: 100 }, // l (350)
      { additions: 700, deletions: 200 }, // xl (900)
    ];

    const res = computeEngineeringMetrics(prs, commits, 90, now);
    expect(res.windowDays).toBe(90);
    expect(res.mergedPrCount).toBe(3);
    expect(res.closedUnmergedPrCount).toBe(1);
    expect(res.openPrCount).toBe(2);
    expect(res.mergeRatePercent).toBe(75);
    expect(res.medianPrCycleTimeHours).toBe(10);
    expect(res.avgPrCycleTimeHours).toBe(18);
    expect(res.avgOpenWipAgeHours).toBe(48);
    expect(res.oldestOpenWipAgeHours).toBe(72);
    expect(res.commitSizeDistribution).toEqual({
      xs: 1,
      s: 1,
      m: 1,
      l: 1,
      xl: 1,
      unknown: 0,
    });
  });

  it('handles empty datasets gracefully without NaN', () => {
    const res = computeEngineeringMetrics([], [], 30);
    expect(res.mergeRatePercent).toBe(0);
    expect(res.medianPrCycleTimeHours).toBeNull();
    expect(res.avgOpenWipAgeHours).toBeNull();
    expect(res.commitSizeDistribution.unknown).toBe(0);
  });
});

describe('Product Enhancement #2 — App/Domain Classification Engine & Rule Packs', () => {
  const rules = [
    {
      kind: 'domain' as const,
      identifier: 'youtube.com',
      displayName: 'YouTube (Global)',
      classification: 'distracting' as const,
      projectId: null,
    },
    {
      kind: 'domain' as const,
      identifier: 'youtube.com',
      displayName: 'YouTube Docs Research',
      classification: 'productive' as const,
      projectId: 'proj-learning-1',
    },
  ];

  it('prioritizes idle > background_audio > project_override > global_rule > default', () => {
    expect(
      classifyWithExplanation({ domain: 'youtube.com', isIdle: true }, rules).source,
    ).toBe('idle');

    expect(
      classifyWithExplanation({ domain: 'youtube.com', isBackgroundAudio: true }, rules)
        .source,
    ).toBe('background_audio');

    const projOverride = classifyWithExplanation(
      { domain: 'www.youtube.com', projectId: 'proj-learning-1' },
      rules,
    );
    expect(projOverride.source).toBe('project_override');
    expect(projOverride.classification).toBe('productive');
    expect(projOverride.reason).toContain('YouTube Docs Research');

    const globalFallback = classifyWithExplanation(
      { domain: 'www.youtube.com', projectId: 'proj-other' },
      rules,
    );
    expect(globalFallback.source).toBe('global_rule');
    expect(globalFallback.classification).toBe('distracting');

    const unmatched = classifyWithExplanation({ appName: 'unknown.exe' }, rules);
    expect(unmatched.source).toBe('default');
    expect(unmatched.classification).toBe('unclassified');
  });

  it('exposes all 4 curated starter rule packs with valid entries', () => {
    expect(Object.keys(RULE_PACKS)).toEqual([
      'fullstack',
      'frontend-design',
      'data-ml',
      'deep-focus-strict',
    ]);
    for (const pack of Object.values(RULE_PACKS)) {
      expect(pack.length).toBeGreaterThan(0);
    }
  });
});

describe('Product Enhancement #3 — Public Read-Only Wrapped Sanitizer', () => {
  const baseSnapshot = {
    id: '507f1f77bcf86cd799439011',
    periodType: 'monthly' as const,
    year: 2026,
    month: 12,
    label: 'December 2026',
    generatedAt: '2026-12-17T00:00:00.000Z',
    snapshotLocked: false,
    userId: 'SHOULD_BE_STRIPPED',
    userEmail: 'secret@example.com',
    githubHighlights: {
      totalContributions: 120,
      totalCommits: 80,
      repositoriesCreated: 2,
      repositoriesWorkedOn: 3,
      issuesCreated: 5,
      issuesClosed: 4,
      pullRequestsOpened: 10,
      pullRequestsMerged: 9,
      reviewsCompleted: 6,
      activeDevelopmentDays: 20,
      longestStreakDays: 12,
    },
    productivityHighlights: {
      totalTrackedHours: 140,
      totalProductiveHours: 110,
      totalDistractionHours: 10,
      totalNeutralHours: 15,
      totalIdleHours: 5,
      averageDailyFocusMinutes: 180,
      mostUsedApp: 'VS Code',
      mostDistractingApp: 'YouTube',
      mostProductivePeriod: 'December 2026',
      longestFocusMinutes: 95,
    },
    developerHighlights: {
      mostUsedLanguage: 'TypeScript',
      mostExploredTechnology: 'Next.js',
      mostActiveRepository: 'acme-secret-core',
      topRepositories: [
        { name: 'acme-secret-core', commits: 50, visibility: 'private' as const },
        { name: 'devtrack-public', commits: 30, visibility: 'public' as const },
      ],
      mostActiveProject: 'Secret Client Launch',
      projectsStarted: 1,
      projectsCompleted: 1,
      technologiesExplored: ['TypeScript', 'NestJS'],
      journalEntriesCount: 6,
    },
    comparisons: {
      commitGrowthPercent: 25,
      contributionGrowthPercent: 20,
      prGrowthPercent: 15,
      productiveHoursDelta: 12,
      distractionHoursDelta: -3,
    },
    milestones: [
      {
        title: 'Shipped v2 on acme-secret-core',
        date: '2026-12-15T00:00:00.000Z',
        source: 'github' as const,
      },
    ],
    insights: [
      {
        id: 'ins-1',
        category: 'github' as const,
        title: 'Top repo acme-secret-core',
        description: 'Most commits landed in acme-secret-core this month.',
      },
    ],
  } as unknown as WrappedReportRecord;

  it('masks private repository names and strips non-allowlisted PII fields', () => {
    const sanitized = sanitizeWrappedForPublicShare(baseSnapshot, true) as unknown as Record<
      string,
      unknown
    >;

    expect(sanitized.userId).toBeUndefined();
    expect(sanitized.userEmail).toBeUndefined();

    const typed = sanitized as unknown as WrappedReportRecord;
    expect(typed.developerHighlights.mostActiveRepository).toBe('Private Repo #1');
    expect(typed.developerHighlights.mostActiveProject).toBeNull();
    expect(typed.developerHighlights.topRepositories).toEqual([
      { name: 'Private Repo #1', commits: 50, visibility: 'private' },
      { name: 'devtrack-public', commits: 30, visibility: 'public' },
    ]);
    expect(typed.milestones[0].title).toBe('Shipped v2 on Private Repo #1');
    expect(typed.insights[0].title).toBe('Top repo Private Repo #1');
    expect(typed.insights[0].description).toContain('Private Repo #1');
    expect(typed.insights[0].description).not.toContain('acme-secret-core');
  });
});
