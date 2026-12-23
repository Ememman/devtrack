import type {
  AiSummaryOutboundPayload,
  AiSummaryPrivacyOptions,
  AiSummaryScope,
} from '@devtrack/shared-types';
import { createHash } from 'crypto';

export const NEVER_INCLUDED_DATA_CATEGORIES: string[] = [
  'Source code & file contents',
  'Git commit messages & code diffs',
  'Raw desktop window titles & browser URLs',
  'Keystrokes & screenshots',
  'Journal entries & personal notes',
  'Email addresses, attendees & credentials/tokens',
];

export interface RawAiSummaryMetricsInput {
  scope: AiSummaryScope;
  windowDays: number;
  periodStart: string;
  periodEnd: string;
  commits: number;
  prsMerged: number;
  issuesClosed: number;
  reviews: number;
  repoCommitCounts: Array<{ name: string; commits: number }>;
  trackedProductiveSeconds: number;
  manualProductiveSeconds: number;
  distractingSeconds: number;
  focusScores: number[];
  activeDays: number;
  languageSeconds: Array<{ language: string; seconds: number }>;
  meetingMinutes: number;
  meetingCount: number;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Strictly constructs an allow-listed, aggregate-only JSON payload.
 * Never copies arbitrary fields, raw strings, window titles, or source code.
 */
export function buildSanitizedAiPayload(
  input: RawAiSummaryMetricsInput,
  privacy: AiSummaryPrivacyOptions,
): AiSummaryOutboundPayload {
  const sortedRepos = [...input.repoCommitCounts]
    .filter((r) => r.commits > 0)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 5)
    .map((repo, idx) => ({
      name: privacy.maskRepoNames
        ? `repo-${idx + 1}`
        : repo.name.replace(/[^\w./-]/g, '').slice(0, 60) || `repo-${idx + 1}`,
      commits: Math.max(0, Math.floor(repo.commits)),
    }));

  const avgFocusScore =
    input.focusScores.length > 0
      ? Math.round(
          input.focusScores.reduce((acc, s) => acc + s, 0) / input.focusScores.length,
        )
      : 0;

  const payload: AiSummaryOutboundPayload = {
    schemaVersion: '1.0',
    scope: input.scope,
    windowDays: input.windowDays,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    github: {
      commits: Math.max(0, Math.floor(input.commits)),
      prsMerged: Math.max(0, Math.floor(input.prsMerged)),
      issuesClosed: Math.max(0, Math.floor(input.issuesClosed)),
      reviews: Math.max(0, Math.floor(input.reviews)),
      topRepositories: sortedRepos,
    },
    productivity: {
      trackedProductiveHours: round1(Math.max(0, input.trackedProductiveSeconds) / 3600),
      manualHours: round1(Math.max(0, input.manualProductiveSeconds) / 3600),
      distractingHours: round1(Math.max(0, input.distractingSeconds) / 3600),
      avgFocusScore: Math.min(100, Math.max(0, avgFocusScore)),
      activeDays: Math.max(0, Math.floor(input.activeDays)),
    },
  };

  if (privacy.includeLanguages) {
    payload.languages = [...input.languageSeconds]
      .filter((l) => l.seconds > 0)
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, 6)
      .map((l) => ({
        language: l.language.replace(/[^\w+#.-]/g, '').slice(0, 32) || 'unknown',
        hours: round1(l.seconds / 3600),
      }));
  }

  if (privacy.includeCalendarMetrics) {
    payload.calendar = {
      meetingHours: round1(Math.max(0, input.meetingMinutes) / 60),
      meetingCount: Math.max(0, Math.floor(input.meetingCount)),
    };
  }

  return payload;
}

export function serializeAndHashAiPayload(payload: AiSummaryOutboundPayload): {
  payloadJson: string;
  payloadHash: string;
  payloadBytes: number;
} {
  const payloadJson = JSON.stringify(payload, null, 2);
  const payloadHash = createHash('sha256').update(payloadJson, 'utf8').digest('hex');
  const payloadBytes = Buffer.byteLength(payloadJson, 'utf8');
  return { payloadJson, payloadHash, payloadBytes };
}

/**
 * SSRF guard for optional external OpenAI-compatible AI summary endpoint.
 */
export function validateSafeAiEndpointUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'https:') {
    throw new Error('AI_SUMMARY_API_URL must use https://');
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    throw new Error('AI_SUMMARY_API_URL points to a blocked/private host');
  }
  return parsed;
}

/**
 * Deterministic local engineering summary synthesizer ($0/mo, zero external calls).
 * Uses strictly the exact previewed aggregate payload.
 */
export function synthesizeLocalSummary(payload: AiSummaryOutboundPayload): string {
  const headingByScope: Record<AiSummaryScope, string> = {
    weekly_recap: `## Engineering Recap (${payload.periodStart} → ${payload.periodEnd})`,
    standup_brief: `## Standup Brief (Last ${payload.windowDays} Days)`,
    retro_insights: `## Sprint Retrospective Insights (${payload.periodStart} → ${payload.periodEnd})`,
  };

  const lines: string[] = [headingByScope[payload.scope], ''];

  lines.push('### Shipping & GitHub Momentum');
  lines.push(
    `- Recorded **${payload.github.commits} commits**, **${payload.github.prsMerged} merged PRs**, **${payload.github.reviews} code reviews**, and **${payload.github.issuesClosed} closed issues**.`,
  );
  if (payload.github.topRepositories.length > 0) {
    const repoSummary = payload.github.topRepositories
      .map((r) => `\`${r.name}\` (${r.commits})`)
      .join(', ');
    lines.push(`- Most active repositories: ${repoSummary}.`);
  }

  lines.push('', '### Focus & Deep Work');
  lines.push(
    `- Logged **${payload.productivity.trackedProductiveHours}h** of tracked productive time across **${payload.productivity.activeDays} active days** (average Focus Score: **${payload.productivity.avgFocusScore}/100**).`,
  );
  if (payload.productivity.distractingHours > 0) {
    lines.push(
      `- Distracting time totaled **${payload.productivity.distractingHours}h**${payload.productivity.manualHours > 0 ? ` (plus **${payload.productivity.manualHours}h** manual entries)` : ''}.`,
    );
  }

  if (payload.languages && payload.languages.length > 0) {
    const langs = payload.languages.map((l) => `\`${l.language}\` (${l.hours}h)`).join(', ');
    lines.push(`- Top IDE languages: ${langs}.`);
  }

  if (payload.calendar) {
    lines.push(
      `- Calendar load: **${payload.calendar.meetingHours}h** across **${payload.calendar.meetingCount} meetings**.`,
    );
  }

  lines.push('', '### Actionable Next Steps');
  if (payload.productivity.distractingHours > payload.productivity.trackedProductiveHours * 0.25) {
    lines.push(
      '- Protect at least one distraction-free 90-minute Focus Session block during your peak hours.',
    );
  } else {
    lines.push('- Strong focus discipline — maintain your current deep-work rhythm.');
  }

  if (payload.calendar && payload.calendar.meetingHours > payload.windowDays * 1.5) {
    lines.push(
      '- Meeting density is elevated; consider batching recurring syncs to preserve uninterrupted maker blocks.',
    );
  }
  if (payload.github.reviews === 0 && payload.github.commits > 0) {
    lines.push(
      '- Check your Attention Inbox for pending PR reviews to keep team review turnaround low.',
    );
  } else if (payload.github.commits === 0 && payload.productivity.trackedProductiveHours === 0) {
    lines.push(
      '- No GitHub or tracked activity found in this window — sync GitHub or enable desktop/IDE tracking to enrich future summaries.',
    );
  }

  return lines.join('\n');
}
