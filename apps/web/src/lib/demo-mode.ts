export interface SetupHealthStep {
  id: string;
  title: string;
  done: boolean;
  detail: string;
  href: string;
}

export type OnboardingStage = 'connect_github' | 'optional_sensors' | 'complete';

export const OPTIONAL_SENSOR_ORDER = ['privacy', 'schedule', 'desktop', 'extension'] as const;

export function resolveOnboardingFlow(steps: SetupHealthStep[]): {
  stage: OnboardingStage;
  githubStep: SetupHealthStep | null;
  nextOptionalStep: SetupHealthStep | null;
  remainingOptionalCount: number;
} {
  const githubStep = steps.find((s) => s.id === 'github') ?? null;
  if (githubStep && !githubStep.done) {
    const remainingOptionalCount = steps.filter((s) => s.id !== 'github' && !s.done).length;
    return {
      stage: 'connect_github',
      githubStep,
      nextOptionalStep: null,
      remainingOptionalCount,
    };
  }

  const orderedOptional: SetupHealthStep[] = [];
  for (const id of OPTIONAL_SENSOR_ORDER) {
    const found = steps.find((s) => s.id === id);
    if (found) orderedOptional.push(found);
  }
  for (const step of steps) {
    if (step.id !== 'github' && !orderedOptional.some((o) => o.id === step.id)) {
      orderedOptional.push(step);
    }
  }

  const remaining = orderedOptional.filter((s) => !s.done);
  if (remaining.length === 0) {
    return {
      stage: 'complete',
      githubStep,
      nextOptionalStep: null,
      remainingOptionalCount: 0,
    };
  }

  return {
    stage: 'optional_sensors',
    githubStep,
    nextOptionalStep: remaining[0],
    remainingOptionalCount: remaining.length,
  };
}

export const DEMO_MODE_STORAGE_KEY = 'devtrack_demo_mode_v1';

export function readDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(DEMO_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeDemoMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.sessionStorage.setItem(DEMO_MODE_STORAGE_KEY, 'true');
    } else {
      window.sessionStorage.removeItem(DEMO_MODE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export const DEMO_GITHUB_SUMMARY = {
  totalCommits: 42,
  totalRepositories: 8,
  totalPrsMerged: 6,
  totalIssuesClosed: 9,
  totalContributions: 128,
  heatmap: {} as Record<string, number>,
  heatmapLevels: {} as Record<string, number>,
  contributionsByYear: {} as Record<
    string,
    { total: number; days: Record<string, { count: number; level: number }> }
  >,
  contributionYears: [new Date().getFullYear()],
  githubJoinedAt: null as string | null,
  lastSyncedAt: new Date(Date.now() - 8 * 60_000).toISOString(),
};

export const DEMO_PRODUCTIVITY_SUMMARY = {
  totalActiveSeconds: 19_800, // 5h 30m
  productiveSeconds: 16_560, // 4h 36m
  neutralSeconds: 2_160, // 36m
  distractingSeconds: 1_080, // 18m
  idleSeconds: 1_800, // 30m
  scheduledHours: 8,
  productivityPercentage: 84,
  longestProductiveSessionSeconds: 5_700, // 1h 35m
  contextSwitches: 11,
  methodology: 'Sample data · Tracked productive ÷ active time',
};

export const DEMO_TOP_APPS = [
  { name: 'VS Code', source: 'desktop' as const, classification: 'productive' as const, totalSeconds: 11_400 },
  { name: 'github.com', source: 'browser' as const, classification: 'productive' as const, totalSeconds: 3_600 },
  { name: 'Windows Terminal', source: 'desktop' as const, classification: 'productive' as const, totalSeconds: 1_560 },
  { name: 'Slack', source: 'desktop' as const, classification: 'neutral' as const, totalSeconds: 2_160 },
  { name: 'youtube.com', source: 'browser' as const, classification: 'distracting' as const, totalSeconds: 1_080 },
];

export function buildDemoTodayTimeline(now = new Date()) {
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = (h: number, m = 0) => new Date(base.getTime() + (h * 60 + m) * 60_000).toISOString();
  return {
    items: [
      { occurredAt: at(9, 10), category: 'productive', source: 'desktop', durationSeconds: 3000 },
      { occurredAt: at(10, 15), category: 'productive', source: 'github', durationSeconds: 3600 },
      { occurredAt: at(11, 20), category: 'productive', source: 'focus', durationSeconds: 3300 },
      { occurredAt: at(13, 10), category: 'neutral', source: 'desktop', durationSeconds: 1800 },
      { occurredAt: at(14, 5), category: 'productive', source: 'desktop', durationSeconds: 3600 },
      { occurredAt: at(15, 25), category: 'distracting', source: 'browser', durationSeconds: 1080 },
      { occurredAt: at(16, 10), category: 'productive', source: 'github', durationSeconds: 3000 },
    ],
  };
}
