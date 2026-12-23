class MetricsRegistry {
  httpRequestsTotal = 0;
  httpErrors5xxTotal = 0;
  authFailuresTotal = 0;
  githubRateLimitHitsTotal = 0;
  syncFailuresTotal = 0;
  consecutiveSyncFailures = 0;
  deadLetterJobsTotal = 0;
  private readonly syncDurationsMs: number[] = [];

  recordHttp(statusCode: number, path: string): void {
    this.httpRequestsTotal++;
    if (statusCode >= 500) this.httpErrors5xxTotal++;
    if ((statusCode === 401 || statusCode === 403) && path.includes('/auth/')) {
      this.authFailuresTotal++;
    }
  }

  recordSyncDuration(durationMs: number): void {
    this.consecutiveSyncFailures = 0;
    this.syncDurationsMs.push(Math.max(0, Math.round(durationMs)));
    if (this.syncDurationsMs.length > 50) {
      this.syncDurationsMs.shift();
    }
  }

  recordSyncFailure(): number {
    this.syncFailuresTotal++;
    this.consecutiveSyncFailures++;
    return this.consecutiveSyncFailures;
  }

  recordDeadLetterJob(): void {
    this.deadLetterJobsTotal++;
  }

  recordGitHubRateLimitHit(): void {
    this.githubRateLimitHitsTotal++;
  }

  snapshot() {
    const count = this.syncDurationsMs.length;
    const avgSyncDurationMs =
      count > 0
        ? Math.round(this.syncDurationsMs.reduce((a, b) => a + b, 0) / count)
        : 0;
    return {
      httpRequestsTotal: this.httpRequestsTotal,
      httpErrors5xxTotal: this.httpErrors5xxTotal,
      authFailuresTotal: this.authFailuresTotal,
      githubRateLimitHitsTotal: this.githubRateLimitHitsTotal,
      syncFailuresTotal: this.syncFailuresTotal,
      consecutiveSyncFailures: this.consecutiveSyncFailures,
      deadLetterJobsTotal: this.deadLetterJobsTotal,
      recentSyncCount: count,
      avgSyncDurationMs,
    };
  }
}

export const metricsRegistry = new MetricsRegistry();
