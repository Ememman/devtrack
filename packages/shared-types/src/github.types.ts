export interface GitHubAccountInfo {
  connected: boolean;
  githubUserId?: string;
  username?: string;
  name?: string;
  avatarUrl?: string;
  profileUrl?: string;
  publicRepos?: number;
  lastSyncedAt?: string | null;
}

export interface RepositorySummary {
  id: string;
  githubRepoId: number;
  name: string;
  fullName: string;
  description?: string;
  url: string;
  visibility: 'public' | 'private';
  primaryLanguage?: string;
  languages: Record<string, number>;
  technologies: string[];
  stars: number;
  forks: number;
  openIssues: number;
  sizeKb: number;
  defaultBranch: string;
  archived: boolean;
  commitsCount?: number;
  pullRequestsCount?: number;
  issuesCount?: number;
  repoCreatedAt: string;
  repoUpdatedAt: string;
}

export interface CommitRecord {
  id: string;
  sha: string;
  message: string;
  repositoryId: string;
  repositoryName: string;
  authorName: string;
  authorLogin?: string;
  branch?: string;
  url: string;
  changedFiles?: number;
  additions?: number;
  deletions?: number;
  committedAt: string;
}

export interface IssueRecord {
  id: string;
  githubIssueId: number;
  issueNumber: number;
  title: string;
  repositoryId: string;
  repositoryName: string;
  status: 'open' | 'closed';
  labels: string[];
  assignees: string[];
  role: 'created' | 'assigned' | 'commented' | 'closed';
  url: string;
  openedAt: string;
  closedAt?: string | null;
}

export interface PullRequestRecord {
  id: string;
  githubPrId: number;
  prNumber: number;
  title: string;
  repositoryId: string;
  repositoryName: string;
  status: 'open' | 'closed' | 'merged';
  role: 'created' | 'reviewed' | 'approved' | 'merged' | 'closed_unmerged';
  commitsCount: number;
  changedFiles: number;
  additions: number;
  deletions: number;
  reviewStatus: 'pending' | 'approved' | 'changes_requested' | 'commented';
  url: string;
  openedAt: string;
  closedAt?: string | null;
  mergedAt?: string | null;
}

export interface ActivityEventRecord {
  id: string;
  source: 'github' | 'desktop' | 'browser' | 'journal' | 'focus' | 'system';
  type: string;
  title: string;
  subtitle?: string;
  category?: string;
  durationSeconds?: number;
  repositoryName?: string;
  url?: string;
  occurredAt: string;
}

export type AttentionCategory = 'failing_ci' | 'review_needed' | 'stale_pr';
export type AttentionSeverity = 'critical' | 'high' | 'medium';

export interface AttentionInboxItem {
  id: string;
  category: AttentionCategory;
  severity: AttentionSeverity;
  repositoryName: string;
  prNumber: number;
  title: string;
  url: string;
  ageDays: number;
  reviewStatus: 'pending' | 'approved' | 'changes_requested' | 'commented';
  ciStatus: 'passing' | 'failing' | 'pending' | 'unknown';
  reason: string;
  openedAt: string;
}

export interface AttentionInboxResponse {
  staleDaysThreshold: number;
  totalCount: number;
  counts: {
    failingCi: number;
    reviewNeeded: number;
    stalePr: number;
  };
  items: AttentionInboxItem[];
}

export type CiDeploymentStatus = 'success' | 'failure' | 'cancelled' | 'in_progress';

export interface CiDeploymentEventRecord {
  id: string;
  kind: 'ci_run' | 'deployment';
  repositoryName: string;
  name: string;
  branch?: string | null;
  environment?: string | null;
  status: CiDeploymentStatus;
  durationSeconds?: number | null;
  url: string;
  occurredAt: string;
}

export interface CiRepoBreakdown {
  repositoryName: string;
  ciRuns: number;
  passRatePercent: number | null;
  deployments: number;
}

export interface CiDeploymentMetricsResponse {
  days: number;
  ci: {
    totalRuns: number;
    passedRuns: number;
    failedRuns: number;
    passRatePercent: number | null;
    medianDurationSeconds: number | null;
  };
  deployments: {
    totalDeployments: number;
    deploymentsPerWeek: number;
    failedDeployments: number;
    changeFailureRatePercent: number | null;
    mttrHours: number | null;
  };
  byRepository: CiRepoBreakdown[];
  recentEvents: CiDeploymentEventRecord[];
}
