export type AiSummaryScope = 'weekly_recap' | 'standup_brief' | 'retro_insights';
export type AiSummaryProviderMode = 'local' | 'provider';

export interface AiSummaryPrivacyOptions {
  maskRepoNames: boolean;
  includeLanguages: boolean;
  includeCalendarMetrics: boolean;
}

export interface AiSummaryOutboundPayload {
  schemaVersion: '1.0';
  scope: AiSummaryScope;
  windowDays: number;
  periodStart: string;
  periodEnd: string;
  github: {
    commits: number;
    prsMerged: number;
    issuesClosed: number;
    reviews: number;
    topRepositories: Array<{ name: string; commits: number }>;
  };
  productivity: {
    trackedProductiveHours: number;
    manualHours: number;
    distractingHours: number;
    avgFocusScore: number;
    activeDays: number;
  };
  languages?: Array<{ language: string; hours: number }>;
  calendar?: {
    meetingHours: number;
    meetingCount: number;
  };
}

export interface AiSummaryPreviewResponse {
  payload: AiSummaryOutboundPayload;
  payloadJson: string;
  payloadHash: string;
  payloadBytes: number;
  neverIncluded: string[];
  providerConfigured: boolean;
  providerModel: string | null;
}

export interface AiSummaryRecord {
  id: string;
  scope: AiSummaryScope;
  days: number;
  providerMode: AiSummaryProviderMode;
  modelName: string;
  payloadHash: string;
  payloadSnapshot: AiSummaryOutboundPayload;
  summaryMarkdown: string;
  createdAt: string;
}

export interface AiSummaryListResponse {
  optInAiSummaries: boolean;
  providerConfigured: boolean;
  providerModel: string | null;
  items: AiSummaryRecord[];
}
