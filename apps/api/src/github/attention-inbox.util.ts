import type {
  AttentionInboxItem,
  AttentionInboxResponse,
  AttentionSeverity,
} from '@devtrack/shared-types';

export interface AttentionPrRecord {
  _id?: { toString(): string } | string;
  githubPrId: number;
  prNumber: number;
  repositoryName: string;
  title: string;
  status: 'open' | 'closed' | 'merged';
  reviewStatus: 'pending' | 'approved' | 'changes_requested' | 'commented';
  ciStatus?: 'passing' | 'failing' | 'pending' | 'unknown';
  url: string;
  openedAt: Date | string;
}

const SEVERITY_ORDER: Record<AttentionSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
};

export function buildAttentionInbox(
  openPrs: AttentionPrRecord[],
  opts: { staleDays?: number; now?: Date } = {},
): AttentionInboxResponse {
  const staleDaysThreshold = Math.min(60, Math.max(1, Math.round(opts.staleDays ?? 5)));
  const nowMs = (opts.now ?? new Date()).getTime();

  const items: AttentionInboxItem[] = [];
  let failingCi = 0;
  let reviewNeeded = 0;
  let stalePr = 0;

  for (const pr of openPrs) {
    if (pr.status !== 'open') continue;
    const openedDate = new Date(pr.openedAt);
    const ageDays = Math.max(0, Math.floor((nowMs - openedDate.getTime()) / 86_400_000));
    const ciStatus = pr.ciStatus ?? 'unknown';
    const base = {
      repositoryName: pr.repositoryName,
      prNumber: pr.prNumber,
      title: pr.title,
      url: pr.url,
      ageDays,
      reviewStatus: pr.reviewStatus,
      ciStatus,
      openedAt: openedDate.toISOString(),
    };

    if (ciStatus === 'failing') {
      failingCi++;
      items.push({
        ...base,
        id: `ci:${pr.githubPrId}`,
        category: 'failing_ci',
        severity: 'critical',
        reason: 'Latest CI check failed on this pull request',
      });
    }

    if (pr.reviewStatus === 'pending' || pr.reviewStatus === 'changes_requested') {
      reviewNeeded++;
      const isChangesRequested = pr.reviewStatus === 'changes_requested';
      items.push({
        ...base,
        id: `review:${pr.githubPrId}`,
        category: 'review_needed',
        severity: isChangesRequested || ageDays >= 2 ? 'high' : 'medium',
        reason: isChangesRequested
          ? 'Changes requested — follow-up required'
          : ageDays >= 2
            ? `Awaiting review for ${ageDays} day(s)`
            : 'Pending code review',
      });
    }

    if (ageDays >= staleDaysThreshold) {
      stalePr++;
      items.push({
        ...base,
        id: `stale:${pr.githubPrId}`,
        category: 'stale_pr',
        severity: ageDays >= staleDaysThreshold * 2 ? 'high' : 'medium',
        reason: `Open for ${ageDays} days (threshold: ${staleDaysThreshold}d)`,
      });
    }
  }

  items.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return b.ageDays - a.ageDays;
  });

  return {
    staleDaysThreshold,
    totalCount: items.length,
    counts: { failingCi, reviewNeeded, stalePr },
    items,
  };
}
