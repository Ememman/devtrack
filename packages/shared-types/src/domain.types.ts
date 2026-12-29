import type { ActivityClassification } from './tracking.types';

export interface ActivitySegmentInput {
  segmentId: string;
  source: 'desktop' | 'browser';
  appName: string;
  executableName?: string;
  windowTitle?: string;
  domain?: string;
  browserName?: string;
  workspaceName?: string;
  isBackgroundAudio?: boolean;
  isIdle?: boolean;
  classification?: ActivityClassification;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
}

export interface ProductivitySummary {
  period: 'daily' | 'weekly' | 'monthly';
  startDate: string;
  endDate: string;
  timezone: string;
  scheduledHours: number;
  totalTrackedSeconds: number;
  totalActiveSeconds: number;
  productiveSeconds: number;
  distractingSeconds: number;
  neutralSeconds: number;
  idleSeconds: number;
  unclassifiedSeconds: number;
  backgroundAudioSeconds: number;
  productivityPercentage: number;
  includeNeutralInProductivity: boolean;
  methodology: string;
  totalSwitches: number;
  productiveToDistractingSwitches: number;
  distractingToProductiveSwitches: number;
  distractionSessionsCount: number;
  averageDistractionSeconds: number;
  longestDistractionSeconds: number;
  longestProductiveSessionSeconds: number;
  mostUsedApp: string | null;
  mostDistractingApp: string | null;
  mostDistractingWebsite: string | null;
  mostCommonDistractionHour: number | null;
}

export interface FocusSessionRecord {
  id: string;
  title: string;
  projectId?: string | null;
  targetMinutes: number;
  breakMinutes: number;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  startedAt: string;
  endedAt?: string | null;
  actualProductiveSeconds: number;
  distractionSeconds: number;
  idleSeconds: number;
  interruptionsCount: number;
  completionPercentage: number;
}

export interface ProjectMilestoneRecord {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  dueDate?: string | null;
  completed: boolean;
  completedAt?: string | null;
}

export interface ProjectRecord {
  id: string;
  name: string;
  description?: string;
  status: 'planning' | 'in_progress' | 'on_hold' | 'completed' | 'archived';
  repositoryIds: string[];
  technologies: string[];
  goals: string[];
  workspaceName?: string;
  domains?: string[];
  startDate?: string | null;
  deadline?: string | null;
  progressPercentage: number;
  notes?: string;
  milestones?: ProjectMilestoneRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntryRecord {
  id: string;
  title: string;
  description: string;
  date: string;
  category:
    | 'learned'
    | 'worked_on'
    | 'completed'
    | 'challenge'
    | 'problem_solved'
    | 'reflection'
    | 'goal';
  tags: string[];
  technologies: string[];
  projectId?: string | null;
  repositoryId?: string | null;
  timeSpentMinutes?: number | null;
  tomorrowsGoals?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalRecord {
  id: string;
  title: string;
  description?: string;
  type: 'auto_github' | 'auto_productivity' | 'manual';
  metricKey?: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  status: 'active' | 'completed' | 'paused';
  deadline?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AchievementRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  category: 'github' | 'productivity' | 'journey';
  unlocked: boolean;
  unlockedAt?: string | null;
  progressText?: string;
  /** Uncapped real total achieved for this metric (e.g., 342 commits, 18 merged PRs) */
  currentValue?: number;
  /** Threshold required to unlock (e.g., 1, 100, 500) */
  targetValue?: number;
  /** Human-readable unit label (e.g., "commits", "repositories", "merged PRs") */
  unitLabel?: string;
  /** How many times the threshold has been reached (Math.floor(currentValue / targetValue)) */
  timesEarned?: number;
}

export interface InsightItem {
  id: string;
  kind: 'verified_statistic' | 'statistical_trend' | 'inferred_insight' | 'recommendation';
  title: string;
  description: string;
  metric?: string;
}

export interface WrappedReportRecord {
  id: string;
  periodType: 'monthly' | 'yearly';
  year: number;
  month?: number;
  label: string;
  generatedAt: string;
  snapshotLocked: boolean;
  hasLateData?: boolean;
  revision?: number;
  githubHighlights: {
    totalContributions: number;
    totalCommits: number;
    repositoriesCreated: number;
    repositoriesWorkedOn: number;
    issuesCreated: number;
    issuesClosed: number;
    pullRequestsOpened: number;
    pullRequestsMerged: number;
    reviewsCompleted: number;
    activeDevelopmentDays: number;
    longestStreakDays: number;
  };
  productivityHighlights: {
    totalTrackedHours: number;
    totalProductiveHours: number;
    totalDistractionHours: number;
    totalNeutralHours: number;
    totalIdleHours: number;
    averageDailyFocusMinutes: number;
    mostUsedApp: string | null;
    mostDistractingApp: string | null;
    mostProductivePeriod: string | null;
    longestFocusMinutes: number;
  };
  developerHighlights: {
    mostUsedLanguage: string | null;
    mostExploredTechnology: string | null;
    mostActiveRepository: string | null;
    topRepositories?: Array<{
      name: string;
      commits: number;
      visibility: 'public' | 'private';
    }>;
    mostActiveProject: string | null;
    projectsStarted: number;
    projectsCompleted: number;
    technologiesExplored: string[];
    journalEntriesCount: number;
  };
  comparisons: {
    commitGrowthPercent: number | null;
    contributionGrowthPercent: number | null;
    prGrowthPercent: number | null;
    productiveHoursDelta: number | null;
    distractionHoursDelta: number | null;
  };
  milestones: Array<{ title: string; date: string; source: string }>;
  insights: InsightItem[];
}

export interface TelemetryPreviewResponse {
  generatedAt: string;
  sensors: {
    desktop: {
      optedIn: boolean;
      storedFields: string[];
      neverStoredFields: string[];
      recentPayloads: Array<{
        startedAt: string;
        endedAt: string;
        durationSeconds: number;
        appName: string;
        executableName: string | null;
        windowTitle: string | null;
        workspaceName: string | null;
        classification: string;
        isIdle: boolean;
        isBackgroundAudio: boolean;
      }>;
    };
    browser: {
      optedIn: boolean;
      storedFields: string[];
      neverStoredFields: string[];
      recentPayloads: Array<{
        startedAt: string;
        endedAt: string;
        durationSeconds: number;
        domain: string | null;
        browserName: string | null;
        classification: string;
      }>;
    };
    ide: {
      optedIn: boolean;
      storedFields: string[];
      neverStoredFields: string[];
      recentPayloads: Array<{
        startedAt: string;
        endedAt: string;
        durationSeconds: number;
        workspaceName: string;
        language: string;
        branch: string | null;
      }>;
    };
    calendar: {
      optedIn: boolean;
      storedFields: string[];
      neverStoredFields: string[];
      recentPayloads: Array<{
        startedAt: string;
        endedAt: string;
        durationMinutes: number;
        title: string | null;
        isAllDay: boolean;
        isMeeting: boolean;
      }>;
    };
  };
}
