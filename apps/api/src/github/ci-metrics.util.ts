import type {
  CiDeploymentEventRecord,
  CiDeploymentMetricsResponse,
  CiDeploymentStatus,
} from '@devtrack/shared-types';

export interface RawCiEventInput {
  id: string;
  kind: 'ci_run' | 'deployment';
  repositoryName: string;
  name: string;
  branch?: string | null;
  environment?: string | null;
  status: CiDeploymentStatus;
  durationSeconds?: number | null;
  url: string;
  occurredAt: Date | string;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : Math.round(sorted[mid]);
}

export function computeCiDeploymentMetrics(
  events: RawCiEventInput[],
  days = 30,
): CiDeploymentMetricsResponse {
  const safeDays = Math.min(365, Math.max(1, Math.round(days)));

  const ciRuns = events.filter((e) => e.kind === 'ci_run');
  const deployments = events.filter((e) => e.kind === 'deployment');

  const passedRuns = ciRuns.filter((r) => r.status === 'success').length;
  const failedRuns = ciRuns.filter((r) => r.status === 'failure').length;
  const concludedRuns = passedRuns + failedRuns;
  const ciPassRatePercent =
    concludedRuns > 0 ? Math.round((passedRuns / concludedRuns) * 1000) / 10 : null;

  const ciDurations = ciRuns
    .map((r) => r.durationSeconds)
    .filter((d): d is number => typeof d === 'number' && Number.isFinite(d) && d >= 0);

  const failedDeployments = deployments.filter((d) => d.status === 'failure').length;
  const totalDeployments = deployments.length;
  const weeks = safeDays / 7;
  const deploymentsPerWeek = Math.round((totalDeployments / weeks) * 10) / 10;
  const changeFailureRatePercent =
    totalDeployments > 0
      ? Math.round((failedDeployments / totalDeployments) * 1000) / 10
      : null;

  // MTTR: mean hours from a failed deployment (or failed CI run if no failed deployments)
  // to the next subsequent success on the same repository
  const mttrSource = failedDeployments > 0 ? deployments : ciRuns;
  const byRepoChron = new Map<string, RawCiEventInput[]>();
  for (const ev of mttrSource) {
    const list = byRepoChron.get(ev.repositoryName) ?? [];
    list.push(ev);
    byRepoChron.set(ev.repositoryName, list);
  }
  const recoveryHours: number[] = [];
  for (const list of byRepoChron.values()) {
    list.sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime());
    let firstFailureMs: number | null = null;
    for (const ev of list) {
      const ts = new Date(ev.occurredAt).getTime();
      if (ev.status === 'failure' && firstFailureMs === null) {
        firstFailureMs = ts;
      } else if (ev.status === 'success' && firstFailureMs !== null && ts >= firstFailureMs) {
        recoveryHours.push((ts - firstFailureMs) / 3_600_000);
        firstFailureMs = null;
      }
    }
  }
  const mttrHours =
    recoveryHours.length > 0
      ? Math.round((recoveryHours.reduce((s, h) => s + h, 0) / recoveryHours.length) * 10) / 10
      : null;

  const repoMap = new Map<string, { runs: number; passed: number; failed: number; deploys: number }>();
  for (const ev of events) {
    const entry = repoMap.get(ev.repositoryName) ?? { runs: 0, passed: 0, failed: 0, deploys: 0 };
    if (ev.kind === 'ci_run') {
      entry.runs++;
      if (ev.status === 'success') entry.passed++;
      else if (ev.status === 'failure') entry.failed++;
    } else {
      entry.deploys++;
    }
    repoMap.set(ev.repositoryName, entry);
  }

  const byRepository = Array.from(repoMap.entries())
    .map(([repositoryName, stats]) => {
      const concluded = stats.passed + stats.failed;
      return {
        repositoryName,
        ciRuns: stats.runs,
        passRatePercent: concluded > 0 ? Math.round((stats.passed / concluded) * 1000) / 10 : null,
        deployments: stats.deploys,
      };
    })
    .sort((a, b) => b.ciRuns + b.deployments - (a.ciRuns + a.deployments))
    .slice(0, 12);

  const recentEvents: CiDeploymentEventRecord[] = [...events]
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, 25)
    .map((ev) => ({
      id: ev.id,
      kind: ev.kind,
      repositoryName: ev.repositoryName,
      name: ev.name,
      branch: ev.branch ?? null,
      environment: ev.environment ?? null,
      status: ev.status,
      durationSeconds: ev.durationSeconds ?? null,
      url: ev.url,
      occurredAt: new Date(ev.occurredAt).toISOString(),
    }));

  return {
    days: safeDays,
    ci: {
      totalRuns: ciRuns.length,
      passedRuns,
      failedRuns,
      passRatePercent: ciPassRatePercent,
      medianDurationSeconds: median(ciDurations),
    },
    deployments: {
      totalDeployments,
      deploymentsPerWeek,
      failedDeployments,
      changeFailureRatePercent,
      mttrHours,
    },
    byRepository,
    recentEvents,
  };
}
