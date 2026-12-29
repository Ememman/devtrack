'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import {
  ChartColumn,
  Clock,
  Pulse,
  Shuffle,
  TriangleExclamation,
} from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { IdeTelemetryCard } from '@/components/shared/ide-telemetry-card';
import { PageHeader } from '@/components/shared/page-header';
import { ProductivityInsightsPanel } from '@/components/shared/productivity-insights-panel';
import { StatisticCard } from '@/components/shared/statistic-card';

const ProductivityPieChart = dynamic(
  () => import('@/components/shared/charts-lazy').then((m) => m.ProductivityPieChart),
  { ssr: false, loading: () => <LoadingSkeleton className="h-full w-full" /> },
);
const TopAppsBarChart = dynamic(
  () => import('@/components/shared/charts-lazy').then((m) => m.TopAppsBarChart),
  { ssr: false, loading: () => <LoadingSkeleton className="h-full w-full" /> },
);
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { hasEnoughProductivityData } from '@/lib/trust-metrics';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function ProductivityPage() {
  const { t } = useI18n();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const { data: summary, isLoading } = useQuery({
    queryKey: ['productivity', period],
    queryFn: () => devtrackService.getProductivity(period),
  });

  const { data: apps } = useQuery({
    queryKey: ['productivity', 'applications'],
    queryFn: () => devtrackService.getApplicationsBreakdown(),
  });

  const pieData = summary
    ? [
        { name: 'Productive', value: Math.round(summary.productiveSeconds / 60), color: '#35C98A' },
        { name: 'Distracting', value: Math.round(summary.distractingSeconds / 60), color: '#F06464' },
        { name: 'Neutral', value: Math.round(summary.neutralSeconds / 60), color: '#60A5FA' },
        { name: 'Idle', value: Math.round(summary.idleSeconds / 60), color: '#F5B942' },
      ].filter((d) => d.value > 0)
    : [];

  const topAppsChart = (apps ?? []).slice(0, 8).map((a) => ({
    name: a.name,
    minutes: Math.round(a.totalSeconds / 60),
    classification: a.classification,
  }));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.productivity.kicker')}
        title={t('pages.productivity.title')}
        description={t('pages.productivity.description')}
        actions={
          <div className="flex rounded-lg border border-border bg-card p-1">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  period === p
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      <ProductivityInsightsPanel />

      {isLoading || !summary ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatisticCard
              title="Productivity Score"
              value={
                hasEnoughProductivityData(summary.totalActiveSeconds)
                  ? `${summary.productivityPercentage}%`
                  : 'Not enough data'
              }
              subtitle={
                hasEnoughProductivityData(summary.totalActiveSeconds)
                  ? `${summary.methodology} · Manual time excluded from Focus Score`
                  : 'Requires at least 5 minutes of tracked active time'
              }
              icon={<ChartColumn className="h-4 w-4" />}
              accentClassName="text-[color:var(--success)]"
            />
            <StatisticCard
              title="Productive Active"
              value={formatDurationSeconds(summary.productiveSeconds)}
              subtitle={`Longest session: ${formatDurationSeconds(summary.longestProductiveSessionSeconds)}`}
              icon={<Pulse className="h-4 w-4" />}
              accentClassName="text-[color:var(--success)]"
            />
            <StatisticCard
              title="Distraction Time"
              value={formatDurationSeconds(summary.distractingSeconds)}
              subtitle={`${summary.distractionSessionsCount} sessions · avg ${formatDurationSeconds(summary.averageDistractionSeconds)}`}
              icon={<TriangleExclamation className="h-4 w-4" />}
              accentClassName="text-[color:var(--danger)]"
            />
            <StatisticCard
              title="App Switches & Idle"
              value={`${summary.totalSwitches} switches`}
              subtitle={`Idle: ${formatDurationSeconds(summary.idleSeconds)} · Prod→Dist: ${summary.productiveToDistractingSwitches}`}
              icon={<Shuffle className="h-4 w-4" />}
              accentClassName="text-[color:var(--warning)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Time Distribution (Minutes)</CardTitle>
                <CardDescription>
                  Background audio ({formatDurationSeconds(summary.backgroundAudioSeconds)}) is tracked separately (#A78BFA) and never penalized.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {pieData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    No foreground segments recorded for this {period} window yet.
                  </div>
                ) : (
                  <ProductivityPieChart data={pieData} />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Applications &amp; Websites (Minutes)</CardTitle>
                <CardDescription>
                  Combined desktop foreground apps and browser hostnames
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {topAppsChart.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Start the Electron desktop companion to collect real application usage.
                  </div>
                ) : (
                  <TopAppsBarChart data={topAppsChart} />
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                Application Usage Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!apps || apps.length === 0 ? (
                <p className="text-xs text-muted-foreground">No tracked application usage yet.</p>
              ) : (
                <div className="divide-y divide-border text-xs">
                  {apps.map((app) => (
                    <div
                      key={`${app.source}-${app.name}`}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate font-medium text-foreground">{app.name}</span>
                        <Badge variant="outline">{app.source}</Badge>
                        <Badge
                          variant={
                            app.classification === 'productive'
                              ? 'productive'
                              : app.classification === 'distracting'
                                ? 'distracting'
                                : 'neutral'
                          }
                        >
                          {app.classification}
                        </Badge>
                      </div>
                      <span className="shrink-0 font-mono text-muted-foreground">
                        {formatDurationSeconds(app.totalSeconds)} ({app.sessions} segments)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <IdeTelemetryCard days={period === 'daily' ? 1 : period === 'weekly' ? 7 : 30} />
        </>
      )}
    </div>
  );
}
