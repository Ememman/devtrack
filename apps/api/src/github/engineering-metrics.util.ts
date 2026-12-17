export interface PrMetricInput {
  status: 'open' | 'closed' | 'merged';
  openedAt: Date;
  mergedAt?: Date | null;
  closedAt?: Date | null;
}

export interface CommitMetricInput {
  additions?: number;
  deletions?: number;
}

export interface EngineeringMetricsResult {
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
    xs: number; // <= 10 lines
    s: number; // 11..50
    m: number; // 51..200
    l: number; // 201..500
    xl: number; // > 500
    unknown: number;
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const raw =
    sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  return Math.round(raw * 10) / 10;
}

export function computeEngineeringMetrics(
  prs: PrMetricInput[],
  commits: CommitMetricInput[],
  windowDays = 90,
  now: Date = new Date(),
): EngineeringMetricsResult {
  const cycleHours: number[] = [];
  const openAgesHours: number[] = [];
  let mergedPrCount = 0;
  let closedUnmergedPrCount = 0;
  let openPrCount = 0;

  for (const pr of prs) {
    const openedMs = new Date(pr.openedAt).getTime();
    if (Number.isNaN(openedMs)) continue;

    if (pr.status === 'merged' && pr.mergedAt) {
      mergedPrCount++;
      const mergedMs = new Date(pr.mergedAt).getTime();
      if (mergedMs >= openedMs) {
        cycleHours.push((mergedMs - openedMs) / 3_600_000);
      }
    } else if (pr.status === 'open') {
      openPrCount++;
      const ageHrs = Math.max(0, (now.getTime() - openedMs) / 3_600_000);
      openAgesHours.push(ageHrs);
    } else {
      closedUnmergedPrCount++;
    }
  }

  const finished = mergedPrCount + closedUnmergedPrCount;
  const mergeRatePercent =
    finished > 0 ? Math.round((mergedPrCount / finished) * 1000) / 10 : 0;

  const avgCycle =
    cycleHours.length > 0
      ? Math.round(
          (cycleHours.reduce((a, b) => a + b, 0) / cycleHours.length) * 10,
        ) / 10
      : null;

  const avgOpenWip =
    openAgesHours.length > 0
      ? Math.round(
          (openAgesHours.reduce((a, b) => a + b, 0) / openAgesHours.length) * 10,
        ) / 10
      : null;

  const oldestOpenWip =
    openAgesHours.length > 0
      ? Math.round(Math.max(...openAgesHours) * 10) / 10
      : null;

  const dist = { xs: 0, s: 0, m: 0, l: 0, xl: 0, unknown: 0 };
  for (const c of commits) {
    if (c.additions === undefined && c.deletions === undefined) {
      dist.unknown++;
      continue;
    }
    const lines = Math.max(0, (c.additions ?? 0) + (c.deletions ?? 0));
    if (lines <= 10) dist.xs++;
    else if (lines <= 50) dist.s++;
    else if (lines <= 200) dist.m++;
    else if (lines <= 500) dist.l++;
    else dist.xl++;
  }

  return {
    windowDays,
    mergedPrCount,
    closedUnmergedPrCount,
    openPrCount,
    mergeRatePercent,
    medianPrCycleTimeHours: median(cycleHours),
    avgPrCycleTimeHours: avgCycle,
    avgOpenWipAgeHours: avgOpenWip,
    oldestOpenWipAgeHours: oldestOpenWip,
    commitSizeDistribution: dist,
  };
}
