import type {
  CommitRecord,
  FocusSessionRecord,
  IdeTelemetrySummary,
  ProductivitySummary,
  PullRequestRecord,
} from '@devtrack/shared-types';
import { formatDurationSeconds } from '@devtrack/shared-utils';
import { hasEnoughProductivityData } from './trust-metrics';

export interface EndOfDayDraftInput {
  date?: Date;
  commits: CommitRecord[];
  pullRequests: PullRequestRecord[];
  productivity?: ProductivitySummary | null;
  focusSessions?: FocusSessionRecord[];
  ideSummary?: IdeTelemetrySummary | null;
}

export interface EndOfDayDraft {
  title: string;
  category: 'reflection';
  description: string;
  tags: string[];
  tomorrowsGoals: string;
  signalCount: number;
}

/** Check whether an ISO timestamp falls on the same local calendar day as `anchor` (DST-safe). */
export function isSameLocalCalendarDay(iso: string | null | undefined, anchor: Date): boolean {
  if (!iso) return false;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return false;
  return (
    parsed.getFullYear() === anchor.getFullYear() &&
    parsed.getMonth() === anchor.getMonth() &&
    parsed.getDate() === anchor.getDate()
  );
}

/** Parse a comma- or newline-separated domain list into normalized bare hostnames for preview/saving. */
export function parseDomainInput(raw: string): string[] {
  const seen = new Set<string>();
  for (const part of raw.split(/[\n,]+/)) {
    let cleaned = part.trim().toLowerCase();
    if (!cleaned) continue;
    cleaned = cleaned.replace(/^https?:\/\//, '');
    cleaned = cleaned.split(/[/?#]/)[0] ?? '';
    cleaned = cleaned.replace(/:\d+$/, '');
    cleaned = cleaned.replace(/^www\./, '').replace(/^\.+|\.+$/g, '');
    if (!cleaned || cleaned.length > 253 || !/^[a-z0-9.-]+$/.test(cleaned)) continue;
    seen.add(cleaned);
    if (seen.size >= 25) break;
  }
  return Array.from(seen);
}

export function buildEndOfDayDraft(input: EndOfDayDraftInput): EndOfDayDraft {
  const anchor = input.date ?? new Date();
  const dateLabel = anchor.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const todayCommits = input.commits.filter((c) => isSameLocalCalendarDay(c.committedAt, anchor));
  const todayPrs = input.pullRequests.filter(
    (pr) =>
      isSameLocalCalendarDay(pr.mergedAt, anchor) ||
      isSameLocalCalendarDay(pr.openedAt, anchor),
  );
  const todayFocus = (input.focusSessions ?? []).filter((f) =>
    isSameLocalCalendarDay(f.startedAt, anchor),
  );

  const lines: string[] = [];
  let signalCount = todayCommits.length + todayPrs.length + todayFocus.length;

  lines.push('## Shipped & Progressed Today');
  if (todayCommits.length > 0) {
    const byRepo = new Map<string, CommitRecord[]>();
    for (const commit of todayCommits) {
      const repo = commit.repositoryName || 'repository';
      const arr = byRepo.get(repo) ?? [];
      arr.push(commit);
      byRepo.set(repo, arr);
    }
    for (const [repo, commits] of byRepo.entries()) {
      lines.push(`- **${repo}** (${commits.length} ${commits.length === 1 ? 'commit' : 'commits'}):`);
      for (const c of commits.slice(0, 5)) {
        const subject = c.message.split('\n')[0]?.trim() || 'Commit';
        lines.push(`  - ${subject} (\`${c.sha.slice(0, 7)}\`)`);
      }
      if (commits.length > 5) {
        lines.push(`  - ...and ${commits.length - 5} more commits`);
      }
    }
  }

  if (todayPrs.length > 0) {
    for (const pr of todayPrs.slice(0, 6)) {
      lines.push(`- PR #${pr.prNumber} [${pr.status}]: ${pr.title} (\`${pr.repositoryName}\`)`);
    }
  }

  if (todayCommits.length === 0 && todayPrs.length === 0) {
    lines.push('- No GitHub commits or PRs recorded today yet.');
  }

  lines.push('');
  lines.push('## Focus & Time');
  const prod = input.productivity;
  if (prod && prod.totalActiveSeconds > 0) {
    signalCount += 1;
    const scorePart = hasEnoughProductivityData(prod.totalActiveSeconds)
      ? ` (${prod.productivityPercentage}% productivity score)`
      : ' (not enough active data for a score yet)';
    lines.push(
      `- Productive active time: ${formatDurationSeconds(prod.productiveSeconds)} out of ${formatDurationSeconds(prod.totalActiveSeconds)}${scorePart}`,
    );
    if (prod.mostUsedApp) {
      lines.push(`- Top app: ${prod.mostUsedApp}`);
    }
  } else {
    lines.push('- No desktop or browser activity recorded today.');
  }

  if (todayFocus.length > 0) {
    const focusMin = Math.round(
      todayFocus.reduce((acc, s) => acc + (s.actualProductiveSeconds ?? 0), 0) / 60,
    );
    lines.push(
      `- Completed/logged ${todayFocus.length} focus ${todayFocus.length === 1 ? 'session' : 'sessions'} (${focusMin}m total).`,
    );
  }

  if (input.ideSummary && input.ideSummary.optInEnabled && input.ideSummary.totalSeconds > 0) {
    const topWorkspaces = input.ideSummary.byProject
      .slice(0, 3)
      .map((b) => `${b.name} (${formatDurationSeconds(b.seconds)})`)
      .join(', ');
    if (topWorkspaces) {
      lines.push(`- VS Code workspaces (recent): ${topWorkspaces}`);
    }
  }

  lines.push('');
  lines.push('## Reflection');
  lines.push('- What went well: ');
  lines.push('- What slowed me down: ');

  const tagSet = new Set<string>(['eod-review']);
  for (const c of todayCommits) {
    const repoTag = c.repositoryName.split('/').pop()?.trim().toLowerCase();
    if (repoTag) tagSet.add(repoTag);
    if (tagSet.size >= 6) break;
  }
  for (const pr of todayPrs) {
    if (tagSet.size >= 6) break;
    const repoTag = pr.repositoryName.split('/').pop()?.trim().toLowerCase();
    if (repoTag) tagSet.add(repoTag);
  }

  const openPrs = input.pullRequests.filter((pr) => pr.status === 'open').slice(0, 2);
  const tomorrowsGoals =
    openPrs.length > 0
      ? openPrs.map((pr) => `Follow up on PR #${pr.prNumber}: ${pr.title}`).join('; ')
      : '';

  return {
    title: `End-of-Day Review — ${dateLabel}`,
    category: 'reflection',
    description: lines.join('\n'),
    tags: Array.from(tagSet),
    tomorrowsGoals,
    signalCount,
  };
}
