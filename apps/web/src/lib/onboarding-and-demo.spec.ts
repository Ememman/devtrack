import { describe, expect, it } from 'vitest';
import {
  buildDemoTodayTimeline,
  DEMO_GITHUB_SUMMARY,
  DEMO_PRODUCTIVITY_SUMMARY,
  DEMO_TOP_APPS,
  resolveOnboardingFlow,
  type SetupHealthStep,
} from './demo-mode';
import { hasEnoughProductivityData } from './trust-metrics';

const BASE_STEPS: SetupHealthStep[] = [
  { id: 'github', title: 'Connect GitHub', done: false, detail: '', href: '/settings#github' },
  { id: 'desktop', title: 'Desktop Companion', done: false, detail: '', href: '/settings#devices' },
  { id: 'extension', title: 'Browser Extension', done: false, detail: '', href: '/settings#devices' },
  { id: 'schedule', title: 'Working Schedule', done: false, detail: '', href: '/settings#schedule' },
  { id: 'privacy', title: 'Privacy Consent', done: false, detail: '', href: '/privacy' },
];

describe('Phase 3 progressive onboarding & demo mode', () => {
  it('focuses on GitHub first before showing optional sensors', () => {
    const flow = resolveOnboardingFlow(BASE_STEPS);
    expect(flow.stage).toBe('connect_github');
    expect(flow.githubStep?.id).toBe('github');
    expect(flow.nextOptionalStep).toBeNull();
    expect(flow.remainingOptionalCount).toBe(4);
  });

  it('reveals optional sensors one at a time in priority order after GitHub is connected', () => {
    const afterGithub = BASE_STEPS.map((s) => (s.id === 'github' ? { ...s, done: true } : s));
    const flow1 = resolveOnboardingFlow(afterGithub);
    expect(flow1.stage).toBe('optional_sensors');
    expect(flow1.nextOptionalStep?.id).toBe('privacy');
    expect(flow1.remainingOptionalCount).toBe(4);

    const afterPrivacyAndSchedule = afterGithub.map((s) =>
      s.id === 'privacy' || s.id === 'schedule' ? { ...s, done: true } : s,
    );
    const flow2 = resolveOnboardingFlow(afterPrivacyAndSchedule);
    expect(flow2.stage).toBe('optional_sensors');
    expect(flow2.nextOptionalStep?.id).toBe('desktop');
    expect(flow2.remainingOptionalCount).toBe(2);
  });

  it('returns complete stage once all steps are done', () => {
    const allDone = BASE_STEPS.map((s) => ({ ...s, done: true }));
    const flow = resolveOnboardingFlow(allDone);
    expect(flow.stage).toBe('complete');
    expect(flow.nextOptionalStep).toBeNull();
    expect(flow.remainingOptionalCount).toBe(0);
  });

  it('provides clearly labeled non-empty demo sample data', () => {
    expect(DEMO_GITHUB_SUMMARY.totalCommits).toBeGreaterThan(0);
    expect(hasEnoughProductivityData(DEMO_PRODUCTIVITY_SUMMARY.totalActiveSeconds)).toBe(true);
    expect(DEMO_PRODUCTIVITY_SUMMARY.methodology.toLowerCase()).toContain('sample');
    expect(DEMO_TOP_APPS.length).toBeGreaterThanOrEqual(3);
    expect(buildDemoTodayTimeline().items.length).toBeGreaterThanOrEqual(5);
  });
});
