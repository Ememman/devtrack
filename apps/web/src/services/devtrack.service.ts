import type {
  AchievementRecord,
  ActivityClassification,
  ActivityEventRecord,
  AiSummaryListResponse,
  AiSummaryPreviewResponse,
  AiSummaryProviderMode,
  AiSummaryRecord,
  AiSummaryScope,
  AttentionInboxResponse,
  CalendarSourceRecord,
  CalendarSummaryResponse,
  CiDeploymentMetricsResponse,
  CommitRecord,
  DailyScheduleWindow,
  FocusSessionRecord,
  GitHubAccountInfo,
  GoalRecord,
  IdeTelemetrySummary,
  InsightItem,
  IssueRecord,
  JournalEntryRecord,
  ProductivitySummary,
  ProjectRecord,
  PullRequestRecord,
  RepositorySummary,
  TelemetryPreviewResponse,
  TrackingStatus,
  WeeklyRecapRecord,
  WrappedReportRecord,
} from '@devtrack/shared-types';
import { apiRequest } from '@/lib/api-client';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface StepUpProof {
  currentPassword?: string;
  totpCode?: string;
}

function buildStepUpHeaders(proof?: StepUpProof): Record<string, string> | undefined {
  if (!proof) return undefined;
  const headers: Record<string, string> = {};
  if (proof.currentPassword) headers['X-Step-Up-Password'] = proof.currentPassword;
  if (proof.totpCode) headers['X-Step-Up-Totp'] = proof.totpCode;
  return Object.keys(headers).length > 0 ? headers : undefined;
}

export const devtrackService = {
  // GitHub
  getGitHubProfile: () => apiRequest<GitHubAccountInfo>('/github/profile'),
  connectGitHub: (accessToken: string) =>
    apiRequest<GitHubAccountInfo>('/github/connect', {
      method: 'POST',
      body: { accessToken },
    }),
  disconnectGitHub: () =>
    apiRequest<{ disconnected: boolean }>('/github/disconnect', { method: 'DELETE' }),
  syncGitHub: () =>
    apiRequest<{
      status: string;
      recordsProcessed: number;
      syncedAt: string;
      retryAfterSeconds?: number;
      message?: string;
    }>('/github/sync', { method: 'POST' }),
  getGitHubSyncStatus: () =>
    apiRequest<{
      inProgress?: boolean;
      retryAfterSeconds?: number;
      latest: Record<string, unknown> | null;
      history: Record<string, unknown>[];
    }>('/github/sync-status'),
  getActivitiesSummary: () =>
    apiRequest<{
      totalRepositories: number;
      totalCommits: number;
      totalContributions: number;
      totalIssuesCreated: number;
      totalIssuesClosed: number;
      totalPrsOpened: number;
      totalPrsMerged: number;
      totalReviews: number;
      activeDevelopmentDays: number;
      lastSyncedAt: string | null;
      githubJoinedAt: string | null;
      contributionYears: number[];
      contributionsByYear: Record<
        string,
        { total: number; days: Record<string, { count: number; level: number }> }
      >;
      heatmap: Record<string, number>;
      heatmapLevels: Record<string, number>;
    }>('/activities/summary'),
  getDayContributions: (date: string) =>
    apiRequest<{
      date: string;
      totalContributions: number;
      publicActivities: Array<{
        id: string;
        type: 'commit' | 'pull_request' | 'issue';
        title: string;
        repositoryName: string;
        url: string;
        occurredAt: string;
        badge?: string;
      }>;
      privateCount: number;
    }>(`/github/contributions/day?date=${encodeURIComponent(date)}`),
  listRepositories: (params?: {
    search?: string;
    visibility?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.visibility) qs.set('visibility', params.visibility);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedResult<RepositorySummary>>(`/repositories${suffix}`);
  },
  getRepositoryDetail: (id: string) =>
    apiRequest<{
      repository: RepositorySummary;
      commits: CommitRecord[];
      issues: IssueRecord[];
      pullRequests: PullRequestRecord[];
      releases: Array<{ id?: string; name: string; tagName: string; url: string; publishedAt: string }>;
    }>(`/repositories/${id}`),
  listCommits: (params?: { search?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedResult<CommitRecord>>(`/commits${suffix}`);
  },
  listIssues: (params?: { search?: string; status?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedResult<IssueRecord>>(`/issues${suffix}`);
  },
  listPullRequests: (params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedResult<PullRequestRecord>>(`/pull-requests${suffix}`);
  },

  getDesktopStatus: () =>
    apiRequest<{
      status: TrackingStatus;
      lastHeartbeatAt: string | null;
      isPaused: boolean;
      activeDevices: number;
    }>('/desktop/status'),
  listDevices: () =>
    apiRequest<
      Array<{
        id: string;
        name: string;
        platform: string;
        lastReportedStatus: string;
        lastHeartbeatAt: string | null;
      }>
    >('/desktop/devices'),
  registerDevice: (name: string) =>
    apiRequest<{ device: { id: string; name: string }; deviceToken: string }>(
      '/desktop/devices/register',
      { method: 'POST', body: { name, platform: 'windows' } },
    ),
  revokeDevice: (id: string) =>
    apiRequest<{ revoked: boolean }>(`/desktop/devices/${id}`, { method: 'DELETE' }),
  clearDesktopHistory: () =>
    apiRequest<{ cleared: boolean }>('/desktop/history', { method: 'DELETE' }),
  getSchedule: () =>
    apiRequest<{
      timezone: string;
      idleThresholdMinutes: number;
      isPaused: boolean;
      windows: DailyScheduleWindow[];
    }>('/schedules'),
  updateSchedule: (body: {
    timezone?: string;
    idleThresholdMinutes?: number;
    windows?: DailyScheduleWindow[];
  }) => apiRequest('/schedules', { method: 'PUT', body }),
  pauseSchedule: () => apiRequest('/schedules/pause', { method: 'POST' }),
  resumeSchedule: () => apiRequest('/schedules/resume', { method: 'POST' }),
  listClassifications: () =>
    apiRequest<
      Array<{
        _id: string;
        kind: 'app' | 'domain';
        identifier: string;
        displayName: string;
        classification: ActivityClassification;
        excluded: boolean;
        whitelisted: boolean;
      }>
    >('/classifications'),
  upsertClassification: (body: {
    kind: 'app' | 'domain';
    identifier: string;
    displayName: string;
    classification: ActivityClassification;
    excluded?: boolean;
    whitelisted?: boolean;
  }) => apiRequest('/classifications', { method: 'POST', body }),
  deleteClassification: (id: string) =>
    apiRequest(`/classifications/${id}`, { method: 'DELETE' }),
  applyRulePack: (
    packName: 'fullstack' | 'frontend-design' | 'data-ml' | 'deep-focus-strict',
  ) =>
    apiRequest<{ packName: string; appliedCount: number }>('/classifications/rule-pack', {
      method: 'POST',
      body: { packName },
    }),
  explainClassification: (body: {
    appName?: string;
    executableName?: string;
    domain?: string;
    isIdle?: boolean;
    isBackgroundAudio?: boolean;
    projectId?: string | null;
  }) =>
    apiRequest<{
      classification: ActivityClassification;
      excluded: boolean;
      source: 'idle' | 'background_audio' | 'project_override' | 'global_rule' | 'default';
      reason: string;
      matchedRuleName?: string;
    }>('/classifications/explain', { method: 'POST', body }),
  getEngineeringMetrics: (days = 90) =>
    apiRequest<{
      windowDays: number;
      mergedPrCount: number;
      closedUnmergedPrCount: number;
      openPrCount: number;
      mergeRatePercent: number;
      medianPrCycleTimeHours: number | null;
      avgPrCycleTimeHours: number | null;
      avgOpenWipAgeHours: number | null;
      oldestOpenWipAgeHours: number | null;
      commitSizeDistribution: {
        xs: number;
        s: number;
        m: number;
        l: number;
        xl: number;
        unknown: number;
      };
    }>(`/github/engineering-metrics?days=${days}`),

  getProductivity: (period: 'daily' | 'weekly' | 'monthly', date?: string) =>
    apiRequest<ProductivitySummary>(
      `/productivity/${period}${date ? `?date=${date}` : ''}`,
    ),
  getApplicationsBreakdown: () =>
    apiRequest<
      Array<{
        name: string;
        source: 'desktop' | 'browser';
        classification: string;
        totalSeconds: number;
        sessions: number;
        isBackgroundAudio: boolean;
      }>
    >('/productivity/applications'),
  getDistractions: () =>
    apiRequest<
      Array<{
        id: string;
        name: string;
        source: string;
        startedAt: string;
        endedAt: string;
        durationSeconds: number;
      }>
    >('/productivity/distractions'),
  getTimeline: (params?: {
    date?: string;
    source?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.source) qs.set('source', params.source);
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedResult<ActivityEventRecord>>(
      `/activities/timeline${suffix}`,
    );
  },
  listFocusSessions: () => apiRequest<FocusSessionRecord[]>('/focus-sessions'),
  createFocusSession: (body: {
    title: string;
    targetMinutes: number;
    breakMinutes: number;
  }) => apiRequest<FocusSessionRecord>('/focus-sessions', { method: 'POST', body }),
  updateFocusSession: (
    id: string,
    body: {
      status?: 'active' | 'paused' | 'completed' | 'cancelled';
      actualProductiveSeconds?: number;
    },
  ) =>
    apiRequest<FocusSessionRecord>(`/focus-sessions/${id}`, {
      method: 'PATCH',
      body,
    }),

  listProjects: () => apiRequest<ProjectRecord[]>('/projects'),
  createProject: (body: {
    name: string;
    description?: string;
    status?: string;
    technologies?: string[];
    repositoryIds?: string[];
    workspaceName?: string;
    domains?: string[];
  }) => apiRequest<ProjectRecord>('/projects', { method: 'POST', body }),
  updateProject: (id: string, body: Record<string, unknown>) =>
    apiRequest<ProjectRecord>(`/projects/${id}`, { method: 'PATCH', body }),
  deleteProject: (id: string) =>
    apiRequest(`/projects/${id}`, { method: 'DELETE' }),
  addMilestone: (projectId: string, title: string) =>
    apiRequest(`/projects/${projectId}/milestones`, {
      method: 'POST',
      body: { title },
    }),
  toggleMilestone: (id: string, completed: boolean) =>
    apiRequest(`/milestones/${id}`, { method: 'PATCH', body: { completed } }),

  listJournal: (params?: { search?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category) qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<JournalEntryRecord[]>(`/journal${suffix}`);
  },
  createJournal: (body: Record<string, unknown>) =>
    apiRequest<JournalEntryRecord>('/journal', { method: 'POST', body }),
  deleteJournal: (id: string) =>
    apiRequest(`/journal/${id}`, { method: 'DELETE' }),

  listTechnologies: () =>
    apiRequest<
      Array<{
        id: string;
        name: string;
        category: string;
        source: string;
        usageCount: number;
        lastUsedAt: string;
      }>
    >('/technologies'),
  addTechnology: (name: string, category: string) =>
    apiRequest('/technologies', { method: 'POST', body: { name, category } }),

  listGoals: () => apiRequest<GoalRecord[]>('/goals'),
  createGoal: (body: Record<string, unknown>) =>
    apiRequest<GoalRecord>('/goals', { method: 'POST', body }),
  updateGoal: (id: string, body: Record<string, unknown>) =>
    apiRequest<GoalRecord>(`/goals/${id}`, { method: 'PATCH', body }),
  deleteGoal: (id: string) => apiRequest(`/goals/${id}`, { method: 'DELETE' }),

  listAchievements: () => apiRequest<AchievementRecord[]>('/achievements'),

  getMonthlyWrapped: (year: number, month: number, refresh = false) =>
    apiRequest<WrappedReportRecord>(
      `/wrapped/monthly?year=${year}&month=${month}&refresh=${refresh}`,
    ),
  getYearlyWrapped: (year: number, refresh = false) =>
    apiRequest<WrappedReportRecord>(
      `/wrapped/yearly?year=${year}&refresh=${refresh}`,
    ),
  createWrappedShareLink: (body: {
    reportId: string;
    periodType: 'monthly' | 'yearly';
    maskPrivateRepos?: boolean;
    expiresInDays?: number;
  }) =>
    apiRequest<{
      shareId: string;
      token: string;
      reportId: string;
      periodType: 'monthly' | 'yearly';
      maskPrivateRepos: boolean;
      expiresAt: string;
    }>('/wrapped/share', { method: 'POST', body }),
  listWrappedShareLinks: () =>
    apiRequest<
      Array<{
        shareId: string;
        reportId: string;
        periodType: 'monthly' | 'yearly';
        maskPrivateRepos: boolean;
        expiresAt: string;
        viewsCount: number;
        createdAt: string;
      }>
    >('/wrapped/shares'),
  revokeWrappedShareLink: (shareId: string) =>
    apiRequest<{ revoked: true; shareId: string }>(`/wrapped/share/${shareId}`, {
      method: 'DELETE',
    }),
  getPublicWrapped: async (token: string) => {
    const res = await fetch(`/api/v1/wrapped/public/${encodeURIComponent(token)}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error('This shared Wrapped link is invalid, expired, or has been revoked.');
    }
    return (await res.json()) as {
      report: WrappedReportRecord;
      periodType: 'monthly' | 'yearly';
      maskPrivateRepos: boolean;
      expiresAt: string;
      viewsCount: number;
    };
  },
  getInsights: () => apiRequest<InsightItem[]>('/insights'),
  listNotifications: () =>
    apiRequest<{
      items: Array<{
        id: string;
        title: string;
        message: string;
        level: 'info' | 'success' | 'warning' | 'error';
        read: boolean;
        branch?: string;
        commitTitle?: string;
        repository?: string;
        createdAt: string;
      }>;
      unreadCount: number;
    }>('/notifications'),
  markNotificationRead: (id: string) =>
    apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    apiRequest('/notifications/read-all', { method: 'POST' }),
  deleteNotification: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/notifications/${id}`, { method: 'DELETE' }),
  clearReadNotifications: () =>
    apiRequest<{ cleared: number }>('/notifications/clear-read', { method: 'DELETE' }),
  updateJournal: (id: string, body: Record<string, unknown>) =>
    apiRequest<JournalEntryRecord>(`/journal/${id}`, { method: 'PATCH', body }),
  getSettings: () =>
    apiRequest<{
      account: Record<string, unknown> | null;
      preferences: {
        timezone?: string;
        theme?: 'dark' | 'light' | 'system';
        idleThresholdMinutes?: number;
        includeNeutralInProductivity?: boolean;
        weekStartsOn?: 0 | 1;
        rawSegmentRetentionDays?: 0 | 90 | 180 | 365;
        trackingConsentVersion?: string | null;
        trackingConsentAcceptedAt?: string | null;
        optInGitHubSync?: boolean;
        optInDesktopTracking?: boolean;
        optInBrowserExtension?: boolean;
        optInIdeTelemetry?: boolean;
        optInCalendarSync?: boolean;
        optInAiSummaries?: boolean;
        optInWrappedAnalytics?: boolean;
      } | null;
    }>('/settings'),
  updateSettings: (body: Record<string, unknown>) =>
    apiRequest('/settings', { method: 'PATCH', body }),
  compactRetention: (opts?: { dryRun?: boolean; graceDays?: number }) => {
    const qs = new URLSearchParams();
    if (opts?.dryRun) qs.set('dryRun', 'true');
    if (opts?.graceDays !== undefined) qs.set('graceDays', String(opts.graceDays));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<{
      skipped: boolean;
      dryRun?: boolean;
      retentionDays: number;
      cutoffDate?: string;
      rolledUpDays: number;
      softDeletedSegments?: number;
      deletedSegments: number;
    }>(`/settings/retention/compact${suffix}`, { method: 'POST' });
  },
  exportData: (proof?: StepUpProof) =>
    apiRequest<Record<string, unknown>>('/settings/export', {
      headers: buildStepUpHeaders(proof),
    }),
  getTelemetryPreview: () =>
    apiRequest<TelemetryPreviewResponse>('/settings/telemetry-preview'),
  listAuditLogs: (limit = 25) =>
    apiRequest<
      Array<{
        id: string;
        action: string;
        metadata: Record<string, unknown>;
        ipAddress: string;
        userAgent: string;
        createdAt: string;
      }>
    >(`/audit?limit=${limit}`),
  deleteAccount: (proof?: StepUpProof) =>
    apiRequest<{ deleted: true; collectionsCleared: number }>('/settings/account', {
      method: 'DELETE',
      headers: buildStepUpHeaders(proof),
      body: {
        confirmation: 'DELETE',
        ...(proof?.currentPassword ? { currentPassword: proof.currentPassword } : {}),
        ...(proof?.totpCode ? { totpCode: proof.totpCode } : {}),
      },
    }),
  getSetupHealth: () =>
    apiRequest<{
      completedCount: number;
      totalCount: number;
      completionPercentage: number;
      steps: Array<{
        id: string;
        title: string;
        done: boolean;
        detail: string;
        href: string;
      }>;
    }>('/settings/setup-health'),
  listDesktopSegments: (params?: {
    date?: string;
    search?: string;
    projectId?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.date) q.set('date', params.date);
    if (params?.search) q.set('search', params.search);
    if (params?.projectId) q.set('projectId', params.projectId);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    return apiRequest<{
      items: Array<{
        _id: string;
        segmentId: string;
        source: 'desktop' | 'browser';
        appName: string;
        domain?: string;
        windowTitle?: string;
        workspaceName?: string;
        classification: 'productive' | 'neutral' | 'distracting' | 'idle' | 'unclassified';
        projectId?: string | null;
        isManual?: boolean;
        startedAt: string;
        endedAt: string;
        durationSeconds: number;
      }>;
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/desktop/segments?${q.toString()}`);
  },
  createManualSegment: (body: {
    appName: string;
    classification: 'productive' | 'neutral' | 'distracting' | 'idle' | 'unclassified';
    startedAt: string;
    endedAt: string;
    projectId?: string | null;
    windowTitle?: string;
    domain?: string;
  }) => apiRequest<{ segment: Record<string, unknown> }>('/desktop/segments', { method: 'POST', body }),
  updateSegment: (id: string, body: Record<string, unknown>) =>
    apiRequest<{ segment: Record<string, unknown>; previous: Record<string, unknown> }>(
      `/desktop/segments/${id}`,
      { method: 'PATCH', body },
    ),
  splitSegment: (id: string, splitAt: string) =>
    apiRequest<{
      first: Record<string, unknown>;
      second: Record<string, unknown>;
      original: Record<string, unknown>;
    }>(`/desktop/segments/${id}/split`, { method: 'POST', body: { splitAt } }),
  mergeSegments: (segmentIds: string[]) =>
    apiRequest<{
      merged: Record<string, unknown>;
      originals: Array<Record<string, unknown>>;
    }>('/desktop/segments/merge', { method: 'POST', body: { segmentIds } }),
  deleteSegment: (id: string) =>
    apiRequest<{ deleted: true; previous: Record<string, unknown> }>(`/desktop/segments/${id}`, {
      method: 'DELETE',
    }),
  restoreSegments: (body: {
    deleteIds?: string[];
    restoreDocs?: Array<Record<string, unknown>>;
  }) => apiRequest<{ restored: number }>('/desktop/segments/restore', { method: 'POST', body }),
  autoMapSegments: () =>
    apiRequest<{ scanned: number; mapped: number }>('/desktop/segments/auto-map', {
      method: 'POST',
    }),
  getUnassignedSummary: () =>
    apiRequest<{
      totalSeconds: number;
      segmentCount: number;
      groups: Array<{ label: string; seconds: number; count: number }>;
    }>('/desktop/segments/unassigned-summary'),
  getProductivityInsights: () =>
    apiRequest<{
      timezone: string;
      focusScore: number;
      deepWorkBlocksCount: number;
      deepWorkMinutes: number;
      contextSwitches: number;
      currentStreakDays: number;
      weekOverWeek: {
        currentProductiveMinutes: number;
        previousProductiveMinutes: number;
        deltaPercent: number;
      };
      distractingMinutes: number;
      bestHour: number | null;
      bestHoursHeatmap: Array<{
        hour: number;
        productiveMinutes: number;
        distractingMinutes: number;
      }>;
      weeklyDigestSummary: string;
    }>('/productivity/insights'),
  listApiKeys: () =>
    apiRequest<
      Array<{
        id: string;
        name: string;
        prefix: string;
        scopes: string[];
        lastUsedAt: string | null;
        createdAt: string;
      }>
    >('/settings/api-keys'),
  createApiKey: (body: {
    name: string;
    scopes: string[];
    currentPassword?: string;
    totpCode?: string;
  }) =>
    apiRequest<{
      key: { id: string; name: string; prefix: string; scopes: string[]; createdAt: string };
      secret: string;
    }>('/settings/api-keys', {
      method: 'POST',
      headers: buildStepUpHeaders(body),
      body,
    }),
  revokeApiKey: (id: string, proof?: StepUpProof) =>
    apiRequest<{ revoked: true }>(`/settings/api-keys/${id}`, {
      method: 'DELETE',
      headers: buildStepUpHeaders(proof),
    }),
  getIdeTelemetrySummary: (days = 7) =>
    apiRequest<IdeTelemetrySummary>(`/ide-telemetry/summary?days=${days}`),
  getAttentionInbox: (staleDays = 5) =>
    apiRequest<AttentionInboxResponse>(`/github/attention-inbox?staleDays=${staleDays}`),
  getCiMetrics: (days = 30) =>
    apiRequest<CiDeploymentMetricsResponse>(`/github/ci-metrics?days=${days}`),
  getWeeklyRecap: (weekOffset = 0) =>
    apiRequest<WeeklyRecapRecord>(`/wrapped/weekly?weekOffset=${weekOffset}`),
  getCalendarSummary: (days = 14) =>
    apiRequest<CalendarSummaryResponse>(`/calendar/summary?days=${days}`),
  addCalendarUrlSource: (body: { name: string; feedUrl: string; storeTitles?: boolean }) =>
    apiRequest<{ source: CalendarSourceRecord; importedCount: number }>('/calendar/sources', {
      method: 'POST',
      body,
    }),
  importCalendarIcs: (body: { name: string; icsContent: string; storeTitles?: boolean }) =>
    apiRequest<{ source: CalendarSourceRecord; importedCount: number }>('/calendar/import-ics', {
      method: 'POST',
      body,
    }),
  syncCalendarSource: (id: string) =>
    apiRequest<{ importedCount: number; syncedAt: string }>(`/calendar/sources/${id}/sync`, {
      method: 'POST',
    }),
  deleteCalendarSource: (id: string) =>
    apiRequest<{ deleted: true }>(`/calendar/sources/${id}`, { method: 'DELETE' }),
  listAiSummaries: () => apiRequest<AiSummaryListResponse>('/ai-summaries'),
  previewAiSummary: (body: {
    scope: AiSummaryScope;
    days: number;
    maskRepoNames: boolean;
    includeLanguages: boolean;
    includeCalendarMetrics: boolean;
  }) =>
    apiRequest<AiSummaryPreviewResponse>('/ai-summaries/preview', {
      method: 'POST',
      body,
    }),
  generateAiSummary: (body: {
    scope: AiSummaryScope;
    days: number;
    maskRepoNames: boolean;
    includeLanguages: boolean;
    includeCalendarMetrics: boolean;
    confirmPreviewHash: string;
    providerMode?: AiSummaryProviderMode;
  }) =>
    apiRequest<AiSummaryRecord>('/ai-summaries/generate', {
      method: 'POST',
      body,
    }),
  deleteAiSummary: (id: string) =>
    apiRequest<{ deleted: true }>(`/ai-summaries/${id}`, { method: 'DELETE' }),
};
