export interface IdeTelemetrySegmentInput {
  segmentId: string;
  /** Workspace folder basename only (never full local path) */
  workspaceName: string;
  /** VS Code languageId (e.g. typescript, python, css) */
  language: string;
  /** Optional sanitized Git branch name */
  branch?: string | null;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
}

export interface IdeTelemetryBucket {
  name: string;
  seconds: number;
  percentage: number;
}

export interface IdeTelemetrySummary {
  days: number;
  totalSeconds: number;
  optInEnabled: boolean;
  byProject: IdeTelemetryBucket[];
  byLanguage: IdeTelemetryBucket[];
  byBranch: IdeTelemetryBucket[];
}
