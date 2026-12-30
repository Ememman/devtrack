'use client';

import type { CiDeploymentStatus } from '@devtrack/shared-types';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Rocket,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LOCALE_METADATA } from '@/i18n/config';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '—';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function statusBadgeVariant(
  status: CiDeploymentStatus,
): 'productive' | 'distracting' | 'neutral' | 'development' {
  if (status === 'success') return 'productive';
  if (status === 'failure') return 'distracting';
  if (status === 'in_progress') return 'development';
  return 'neutral';
}

export default function CiMetricsPage() {
  const { locale, t } = useI18n();
  const bcp47 = LOCALE_METADATA[locale].bcp47;
  const [days, setDays] = useState<number>(30);

  const formatStatus = (status: CiDeploymentStatus): string => {
    const known = [
      'success',
      'failure',
      'in_progress',
      'cancelled',
      'neutral',
      'skipped',
      'timed_out',
      'pending',
    ];
    return known.includes(status) ? t(`codePages.ciMetrics.statuses.${status}`) : status;
  };

  const { data, isLoading } = useQuery({
    queryKey: ['ci-metrics', days],
    queryFn: () => devtrackService.getCiMetrics(days),
    staleTime: 60_000,
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.ciMetrics.kicker')}
        title={t('pages.ciMetrics.title')}
        description={t('pages.ciMetrics.description')}
        actions={
          <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 text-xs">
            {[7, 30, 90].map((windowDays) => (
              <button
                key={windowDays}
                type="button"
                onClick={() => setDays(windowDays)}
                className={cn(
                  'cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                  days === windowDays
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t('codePages.ciMetrics.daysShort', { count: windowDays })}
              </button>
            ))}
          </div>
        }
      />

      {isLoading || !data ? (
        <LoadingSkeleton className="h-72" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[color:var(--success)]" />
                  {t('pages.ciMetrics.passRate')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {data.ci.passRatePercent !== null ? `${data.ci.passRatePercent}%` : '—'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {data.ci.passedRuns} / {data.ci.totalRuns} {t('pages.ciMetrics.runsLabel')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Timer className="h-3.5 w-3.5 text-primary" />
                  {t('pages.ciMetrics.medianDuration')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {formatDuration(data.ci.medianDurationSeconds)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {data.ci.failedRuns} {t('pages.ciMetrics.failedRunsLabel')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Rocket className="h-3.5 w-3.5 text-primary" />
                  {t('pages.ciMetrics.deployFrequency')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {t('codePages.ciMetrics.perWeek', { count: data.deployments.deploymentsPerWeek })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {data.deployments.totalDeployments} {t('pages.ciMetrics.deploysLabel')}
                </p>
              </CardContent>
            </Card>

            <Card
              className={cn(
                data.deployments.changeFailureRatePercent !== null &&
                  data.deployments.changeFailureRatePercent > 15
                  ? 'border-[color:var(--danger)]/40'
                  : undefined,
              )}
            >
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <ShieldAlert className="h-3.5 w-3.5 text-[color:var(--warning)]" />
                  {t('pages.ciMetrics.cfrAndMttr')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {data.deployments.changeFailureRatePercent !== null
                    ? `${data.deployments.changeFailureRatePercent}%`
                    : '—'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('pages.ciMetrics.mttrLabel')}:{' '}
                  <span className="font-mono text-foreground">
                    {data.deployments.mttrHours !== null
                      ? t('codePages.ciMetrics.hoursShort', { count: data.deployments.mttrHours })
                      : '—'}
                  </span>
                </p>
              </CardContent>
            </Card>
          </div>

          {data.byRepository.length === 0 && data.recentEvents.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center gap-2 p-10 text-center">
                <Activity className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-semibold text-foreground">
                  {t('pages.ciMetrics.emptyTitle')}
                </p>
                <p className="max-w-lg text-xs text-muted-foreground">
                  {t('pages.ciMetrics.emptyDesc')}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
              <Card className="xl:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-foreground">
                    {t('pages.ciMetrics.repoBreakdown')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {data.byRepository.length === 0 ? (
                    <p className="px-4 pb-4 text-xs text-muted-foreground">
                      {t('pages.ciMetrics.noRepos')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                          <tr>
                            <th className="px-4 py-2.5 font-medium">{t('pages.ciMetrics.colRepo')}</th>
                            <th className="px-3 py-2.5 text-right font-medium">
                              {t('pages.ciMetrics.colRuns')}
                            </th>
                            <th className="px-3 py-2.5 text-right font-medium">
                              {t('pages.ciMetrics.colPassRate')}
                            </th>
                            <th className="px-4 py-2.5 text-right font-medium">
                              {t('pages.ciMetrics.colDeploys')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {data.byRepository.map((repo) => (
                            <tr key={repo.repositoryName} className="hover:bg-muted/30">
                              <td className="max-w-[180px] truncate px-4 py-2.5 font-mono text-foreground">
                                {repo.repositoryName}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono text-muted-foreground">
                                {repo.ciRuns}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono text-foreground">
                                {repo.passRatePercent !== null ? `${repo.passRatePercent}%` : '—'}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-primary">
                                {repo.deployments}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="xl:col-span-3">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-foreground">
                    {t('pages.ciMetrics.recentEvents')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border p-0">
                  {data.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={statusBadgeVariant(ev.status)}>
                            {ev.status === 'failure' ? (
                              <AlertTriangle className="mr-1 h-3 w-3" />
                            ) : null}
                            {formatStatus(ev.status)}
                          </Badge>
                          <Badge variant="neutral">
                            {ev.kind === 'deployment'
                              ? t('pages.ciMetrics.kindDeployment')
                              : t('pages.ciMetrics.kindCiRun')}
                          </Badge>
                          <span className="truncate font-mono text-xs text-muted-foreground">
                            {ev.repositoryName}
                          </span>
                        </div>
                        <p className="truncate text-sm font-medium text-foreground">{ev.name}</p>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                          {ev.branch ? (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <GitBranch className="h-3 w-3" />
                              {ev.branch}
                            </span>
                          ) : null}
                          {ev.environment ? (
                            <span className="font-mono text-primary">{ev.environment}</span>
                          ) : null}
                          {ev.durationSeconds !== null && ev.durationSeconds !== undefined ? (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Clock className="h-3 w-3" />
                              {formatDuration(ev.durationSeconds)}
                            </span>
                          ) : null}
                          <span className="font-mono">
                            {new Date(ev.occurredAt).toLocaleString(bcp47)}
                          </span>
                        </div>
                      </div>

                      {ev.url ? (
                        <Button asChild size="sm" variant="outline" className="shrink-0">
                          <a href={ev.url} target="_blank" rel="noreferrer">
                            {t('common.open')}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
