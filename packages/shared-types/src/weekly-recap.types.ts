export interface WeeklyRecapDayBucket {
  dateKey: string;
  commits: number;
  productiveMinutes: number;
  distractingMinutes: number;
}

export interface WeeklyRecapRecord {
  weekOffset: number;
  startDateKey: string;
  endDateKey: string;
  timezone: string;
  weekStartsOn: 0 | 1;
  github: {
    commits: number;
    pullRequestsMerged: number;
    reviewsCompleted: number;
    activeDays: number;
  };
  productivity: {
    trackedProductiveHours: number;
    manualProductiveHours: number;
    distractingHours: number;
    focusSessionsCompleted: number;
    journalEntriesCount: number;
  };
  deltas: {
    commitsPercent: number | null;
    productivePercent: number | null;
    prsMergedPercent: number | null;
  };
  dailyBreakdown: WeeklyRecapDayBucket[];
  topRepositories: Array<{ name: string; commits: number }>;
  topApps: Array<{ name: string; minutes: number }>;
  highlights: string[];
}
