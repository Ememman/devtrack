import { describe, expect, it } from 'vitest';
import {
  buildEndOfDayDraft,
  isSameLocalCalendarDay,
  parseDomainInput,
} from './eod-review';

describe('Phase 4 End-of-Day review builder & domain parser', () => {
  it('compiles commits, PRs, productivity, focus sessions, and IDE workspaces for the same local day', () => {
    const anchor = new Date(2026, 2, 8, 18, 30, 0); // DST spring-forward day in US timezones
    const sameDayIso = new Date(2026, 2, 8, 10, 15, 0).toISOString();
    const yesterdayIso = new Date(2026, 2, 7, 22, 0, 0).toISOString();

    const draft = buildEndOfDayDraft({
      date: anchor,
      commits: [
        {
          id: 'c1',
          sha: 'abcdef123456',
          repositoryId: 'repo-1',
          repositoryName: 'user/devtrack',
          message: 'feat: wire project linking\n\nExtra body line',
          authorName: 'Dev',
          branch: 'main',
          url: 'https://github.com/user/devtrack/commit/abcdef1',
          committedAt: sameDayIso,
        },
        {
          id: 'c2',
          sha: '999999999999',
          repositoryId: 'repo-2',
          repositoryName: 'user/old-repo',
          message: 'chore: yesterday commit',
          authorName: 'Dev',
          branch: 'main',
          url: 'https://github.com/user/old-repo/commit/9999999',
          committedAt: yesterdayIso,
        },
      ],
      pullRequests: [
        {
          id: 'pr1',
          githubPrId: 1001,
          prNumber: 42,
          repositoryId: 'repo-1',
          repositoryName: 'user/devtrack',
          title: 'Add project linking UI',
          status: 'open',
          role: 'created',
          commitsCount: 2,
          changedFiles: 4,
          additions: 120,
          deletions: 10,
          reviewStatus: 'pending',
          url: 'https://github.com/user/devtrack/pull/42',
          openedAt: sameDayIso,
          mergedAt: null,
        },
      ],
      productivity: {
        period: 'daily',
        startDate: '2026-03-08',
        endDate: '2026-03-08',
        timezone: 'UTC',
        scheduledHours: 8,
        totalTrackedSeconds: 7200,
        totalActiveSeconds: 7200,
        productiveSeconds: 6000,
        distractingSeconds: 600,
        neutralSeconds: 600,
        idleSeconds: 0,
        unclassifiedSeconds: 0,
        backgroundAudioSeconds: 0,
        productivityPercentage: 83,
        includeNeutralInProductivity: false,
        methodology: 'active',
        totalSwitches: 4,
        productiveToDistractingSwitches: 1,
        distractingToProductiveSwitches: 1,
        distractionSessionsCount: 1,
        averageDistractionSeconds: 600,
        longestDistractionSeconds: 600,
        longestProductiveSessionSeconds: 3600,
        mostUsedApp: 'VS Code',
        mostDistractingApp: null,
        mostDistractingWebsite: null,
        mostCommonDistractionHour: null,
      },
      focusSessions: [
        {
          id: 'f1',
          title: 'Deep work',
          targetMinutes: 50,
          breakMinutes: 10,
          status: 'completed',
          startedAt: sameDayIso,
          actualProductiveSeconds: 3000,
          distractionSeconds: 0,
          idleSeconds: 0,
          interruptionsCount: 0,
          completionPercentage: 100,
        },
      ],
      ideSummary: {
        days: 1,
        totalSeconds: 3600,
        optInEnabled: true,
        byProject: [{ name: 'devtrack', seconds: 3600, percentage: 100 }],
        byLanguage: [{ name: 'typescript', seconds: 3600, percentage: 100 }],
        byBranch: [{ name: 'main', seconds: 3600, percentage: 100 }],
      },
    });

    expect(draft.category).toBe('reflection');
    expect(draft.title).toContain('End-of-Day Review');
    expect(draft.signalCount).toBe(4);
    expect(draft.description).toContain('feat: wire project linking');
    expect(draft.description).not.toContain('yesterday commit');
    expect(draft.description).toContain('PR #42 [open]: Add project linking UI');
    expect(draft.description).toContain('83% productivity score');
    expect(draft.description).toContain('1 focus session (50m total)');
    expect(draft.description).toContain('devtrack');
    expect(draft.tags).toContain('eod-review');
    expect(draft.tags).toContain('devtrack');
    expect(draft.tomorrowsGoals).toContain('PR #42');
  });

  it('does not fabricate a productivity score when active time is below the minimum threshold', () => {
    const anchor = new Date(2026, 5, 10, 17, 0, 0);
    const draft = buildEndOfDayDraft({
      date: anchor,
      commits: [],
      pullRequests: [],
      productivity: {
        period: 'daily',
        startDate: '2026-06-10',
        endDate: '2026-06-10',
        timezone: 'UTC',
        scheduledHours: 8,
        totalTrackedSeconds: 120,
        totalActiveSeconds: 120,
        productiveSeconds: 120,
        distractingSeconds: 0,
        neutralSeconds: 0,
        idleSeconds: 0,
        unclassifiedSeconds: 0,
        backgroundAudioSeconds: 0,
        productivityPercentage: 100,
        includeNeutralInProductivity: false,
        methodology: 'active',
        totalSwitches: 0,
        productiveToDistractingSwitches: 0,
        distractingToProductiveSwitches: 0,
        distractionSessionsCount: 0,
        averageDistractionSeconds: 0,
        longestDistractionSeconds: 0,
        longestProductiveSessionSeconds: 120,
        mostUsedApp: 'VS Code',
        mostDistractingApp: null,
        mostDistractingWebsite: null,
        mostCommonDistractionHour: null,
      },
    });

    expect(draft.description).toContain('not enough active data for a score yet');
    expect(draft.description).not.toContain('100% productivity score');
  });

  it('handles empty days and invalid timestamps cleanly', () => {
    const anchor = new Date(2026, 5, 10, 17, 0, 0);
    expect(isSameLocalCalendarDay('not-a-date', anchor)).toBe(false);
    expect(isSameLocalCalendarDay(null, anchor)).toBe(false);

    const draft = buildEndOfDayDraft({
      date: anchor,
      commits: [],
      pullRequests: [],
      productivity: null,
    });
    expect(draft.signalCount).toBe(0);
    expect(draft.description).toContain('No GitHub commits or PRs recorded today yet.');
    expect(draft.description).toContain('No desktop or browser activity recorded today.');
    expect(draft.tags).toEqual(['eod-review']);
    expect(draft.tomorrowsGoals).toBe('');
  });

  it('strips protocols, www, paths, queries, and ports when parsing project domains', () => {
    const domains = parseDomainInput(
      'https://www.Docs.NestJS.com/controllers?tab=1#top, localhost:3000/api, docs.nestjs.com, invalid space/domain',
    );
    expect(domains).toEqual(['docs.nestjs.com', 'localhost']);
  });
});
