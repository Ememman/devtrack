'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import {
  ArrowsRotateRight,
  Bulb,
  CodeCommitHorizontal,
  Database,
  Folder,
  FolderCode,
  Pulse,
  Stopwatch,
  TargetDart,
} from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ActivityHeatmap } from '@/components/shared/activity-heatmap';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';

const DashboardDonutChart = dynamic(
  () => import('@/components/shared/charts-lazy').then((m) => m.DashboardDonutChart),
  { ssr: false, loading: () => <LoadingSkeleton className="h-full w-full" /> },
);
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { HoverTooltip } from '@/components/ui/hover-tooltip';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';
import { useDashboardSystemOverview } from '../_common/use-dashboard';

const TIMELINE_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function formatHourLabel(hour: number): string {
  if (hour === 12) return '12 pm';
  if (hour > 12) return `${hour - 12} pm`;
  return `${hour} am`;
}

export function FoundationOverview() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const todayDisplay = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [],
  );

  const { data: sysHealth } = useDashboardSystemOverview();
  const { data: ghSummary, isLoading: ghLoading } = useQuery({
    queryKey: ['activities', 'summary'],
    queryFn: () => devtrackService.getActivitiesSummary(),
  });
  const { data: prodSummary, isLoading: prodLoading } = useQuery({
    queryKey: ['productivity', period],
    queryFn: () => devtrackService.getProductivity(period),
  });
  const { data: apps } = useQuery({
    queryKey: ['productivity', 'applications'],
    queryFn: () => devtrackService.getApplicationsBreakdown(),
  });
  const { data: todayTimeline } = useQuery({
    queryKey: ['timeline', 'dashboard-bar', todayKey],
    queryFn: () => devtrackService.getTimeline({ date: todayKey, limit: 100 }),
  });
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => devtrackService.listProjects(),
  });
  const { data: insights } = useQuery({
    queryKey: ['insights'],
    queryFn: () => devtrackService.getInsights(),
  });
  const { data: goals } = useQuery({
    queryKey: ['goals'],
    queryFn: () => devtrackService.listGoals(),
  });

  const syncMutation = useMutation({
    mutationFn: () => devtrackService.syncGitHub(),
    onSuccess: (res) => {
      if (res.status === 'already_in_progress') {
        toast.info(
          'Sync already in progress',
          res.message ||
            'Your GitHub data is still being fetched in the background. Please wait a moment.',
        );
        return;
      }
      toast.success('GitHub synced', `${res.recordsProcessed} records processed.`);
      void queryClient.invalidateQueries();
    },
    onError: (err: Error) => {
      toast.error('Sync failed', err.message || 'Could not sync GitHub data right now.');
    },
  });

  // Compute hourly dominant category for the 6am–6pm visual timeline bar (Image 2 inspired)
  const hourlyBuckets = useMemo(() => {
    const map = new Map<
      number,
      { productive: number; distracting: number; neutral: number; idle: number; count: number }
    >();
    for (const h of TIMELINE_HOURS) {
      map.set(h, { productive: 0, distracting: 0, neutral: 0, idle: 0, count: 0 });
    }
    for (const ev of todayTimeline?.items ?? []) {
      const hour = new Date(ev.occurredAt).getHours();
      const bucket = map.get(hour);
      if (!bucket) continue;
      const weight = ev.durationSeconds ?? 300;
      bucket.count++;
      if (ev.category === 'productive' || ev.source === 'github' || ev.source === 'focus') {
        bucket.productive += weight;
      } else if (ev.category === 'distracting') {
        bucket.distracting += weight;
      } else if (ev.category === 'idle') {
        bucket.idle += weight;
      } else {
        bucket.neutral += weight;
      }
    }
    return TIMELINE_HOURS.map((hour) => {
      const b = map.get(hour)!;
      const total = b.productive + b.distracting + b.neutral + b.idle;
      let color = 'var(--elevated-surface)';
      let label = 'No activity';
      if (total > 0) {
        if (b.productive >= b.distracting && b.productive >= b.neutral && b.productive >= b.idle) {
          color = 'var(--activity-productive)';
          label = `Productive (${b.count} events)`;
        } else if (b.distracting >= b.neutral && b.distracting >= b.idle) {
          color = 'var(--activity-distracting)';
          label = `Distracting (${b.count} events)`;
        } else if (b.idle >= b.neutral) {
          color = 'var(--activity-idle)';
          label = `Idle (${b.count} events)`;
        } else {
          color = 'var(--activity-neutral)';
          label = `Neutral (${b.count} events)`;
        }
      }
      return { hour, color, label, active: total > 0 };
    });
  }, [todayTimeline]);

  const donutData = useMemo(() => {
    if (!prodSummary) return [];
    return [
      { name: 'Productive', value: Math.round(prodSummary.productiveSeconds / 60), color: '#35C98A' },
      { name: 'Neutral', value: Math.round(prodSummary.neutralSeconds / 60), color: '#60A5FA' },
      { name: 'Distracting', value: Math.round(prodSummary.distractingSeconds / 60), color: '#F06464' },
      { name: 'Idle', value: Math.round(prodSummary.idleSeconds / 60), color: '#F5B942' },
    ].filter((d) => d.value > 0);
  }, [prodSummary]);

  const totalAppSeconds = useMemo(
    () => (apps ?? []).reduce((sum, a) => sum + a.totalSeconds, 0),
    [apps],
  );

  const categoryRows = useMemo(() => {
    const prod = prodSummary?.productiveSeconds ?? 0;
    const neut = prodSummary?.neutralSeconds ?? 0;
    const dist = prodSummary?.distractingSeconds ?? 0;
    const idle = prodSummary?.idleSeconds ?? 0;
    const sum = Math.max(1, prod + neut + dist + idle);
    return [
      { label: 'Productive', seconds: prod, pct: Math.round((prod / sum) * 100), color: '#35C98A' },
      { label: 'Neutral', seconds: neut, pct: Math.round((neut / sum) * 100), color: '#60A5FA' },
      { label: 'Distracting', seconds: dist, pct: Math.round((dist / sum) * 100), color: '#F06464' },
      { label: 'Idle', seconds: idle, pct: Math.round((idle / sum) * 100), color: '#F5B942' },
    ];
  }, [prodSummary]);

  if (ghLoading || prodLoading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton className="h-16" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <LoadingSkeleton className="h-72 lg:col-span-8" />
          <LoadingSkeleton className="h-72 lg:col-span-4" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <LoadingSkeleton className="h-52" />
          <LoadingSkeleton className="h-52" />
          <LoadingSkeleton className="h-52" />
        </div>
      </div>
    );
  }

  const dbConnected = sysHealth?.health.database.status === 'connected';
  const scheduledTargetSeconds = (prodSummary?.scheduledHours ?? 9) * 3600;
  const targetPct = Math.min(
    100,
    Math.round(((prodSummary?.totalActiveSeconds ?? 0) / Math.max(1, scheduledTargetSeconds)) * 100),
  );

  return (
    <div className="space-y-6">
      {/* Top Greeting & Period Switcher Bar (Image 2 inspired) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            {getGreeting()}, {user?.name ?? 'Developer'}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {todayDisplay}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5">
              <Pulse className="h-3 w-3 text-[color:var(--success)]" />
              API Online
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5">
              <Database className="h-3 w-3 text-[color:var(--activity-background)]" />
              MongoDB {dbConnected ? 'Connected' : 'Connecting'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-border bg-card p-1">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-medium capitalize transition-all ${
                  period === p
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p === 'daily' ? 'Day' : p === 'weekly' ? 'Week' : 'Month'}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
          >
            <ArrowsRotateRight
              className={`h-3.5 w-3.5 text-primary ${syncMutation.isPending ? 'animate-spin' : ''}`}
            />
            {syncMutation.isPending ? 'Syncing...' : 'Sync GitHub'}
          </Button>
        </div>
      </div>

      {/* ROW 1: Hero Bento (Left 8 cols: 3 Hero Metric Cards + Hourly Timeline | Right 4 cols: Daily Summary Donut) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {/* 3-Card Hero Metric Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Active Work Time */}
            <Card className="flex flex-col justify-between p-5">
              <span className="text-xs font-medium text-muted-foreground">
                Active Tracked Time
              </span>
              <div className="mt-4">
                <p className="text-3xl font-bold tracking-tight text-foreground">
                  {formatDurationSeconds(prodSummary?.totalActiveSeconds ?? 0)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Target: {prodSummary?.scheduledHours ?? 9}h ({targetPct}%)
                </p>
              </div>
            </Card>

            {/* Highlighted Obsidian Ember Accent Card (Image 2 signature card in Ember orange!) */}
            <Card className="relative overflow-hidden border-primary/50 bg-gradient-to-br from-[#FF7133] to-[#D94D1B] p-5 text-white shadow-[0_12px_32px_-10px_rgba(255,113,51,0.55)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white/90">
                  Productivity Score
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/25 text-[11px] font-bold">
                  %
                </span>
              </div>
              <div className="mt-4">
                <p className="text-4xl font-extrabold tracking-tight">
                  {prodSummary?.productivityPercentage ?? 0}%
                </p>
                <p className="mt-1 text-xs text-white/85">
                  {formatDurationSeconds(prodSummary?.productiveSeconds ?? 0)} productive
                </p>
              </div>
            </Card>

            {/* GitHub Contributions */}
            <Card className="flex flex-col justify-between p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  GitHub Output
                </span>
                <CodeCommitHorizontal className="h-4 w-4 text-primary" />
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold tracking-tight text-foreground">
                  {ghSummary?.totalCommits ?? 0}{' '}
                  <span className="text-sm font-medium text-muted-foreground">commits</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ghSummary?.totalRepositories ?? 0} repos · {ghSummary?.totalPrsMerged ?? 0} PRs merged
                </p>
              </div>
            </Card>
          </div>

          {/* Hourly Activity Timeline Strip (6am – 6pm) */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm">Today&apos;s Activity Timeline</CardTitle>
                <CardDescription className="text-xs">
                  Hourly breakdown (6 AM – 6 PM) from real desktop, browser, and GitHub events
                </CardDescription>
              </div>
              <Link
                href="/activity"
                className="text-xs font-medium text-primary hover:underline"
              >
                Full timeline →
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="grid grid-cols-13 gap-1.5">
                {hourlyBuckets.map((b) => (
                  <HoverTooltip
                    key={b.hour}
                    label={`${formatHourLabel(b.hour)} — ${b.label}`}
                    className="w-full"
                  >
                    <div
                      style={{ backgroundColor: b.color }}
                      className={`h-14 w-full rounded-lg border border-border/50 transition-transform hover:scale-[1.04] ${
                        b.active ? 'opacity-95' : 'opacity-60'
                      }`}
                    />
                  </HoverTooltip>
                ))}
              </div>
              <div className="grid grid-cols-13 text-center font-mono text-[10px] text-muted-foreground">
                {hourlyBuckets.map((b) => (
                  <span key={b.hour}>{b.hour % 2 === 0 ? formatHourLabel(b.hour) : ''}</span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right 4 cols: Daily Summary Donut Card (Image 2 inspired) */}
        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Summary — {period === 'daily' ? 'Today' : period === 'weekly' ? 'This Week' : 'This Month'}
            </CardTitle>
            <CardDescription className="text-xs">
              Foreground time distribution (excluding background Spotify)
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <div className="h-44 w-full">
              {donutData.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  <Stopwatch className="mb-2 h-5 w-5 text-primary" />
                  No desktop segments yet for this period
                </div>
              ) : (
                <DashboardDonutChart data={donutData} />
              )}
            </div>

            <div className="space-y-2 border-t border-primary/50 pt-3 text-xs">
              {categoryRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    {row.label}
                  </span>
                  <span className="font-mono font-medium text-foreground">
                    {formatDurationSeconds(row.seconds)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ROW 2: Bottom 3-Column Bento — Categories | Apps & Websites | Projects (Image 2 signature row!) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Categories */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Categories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {categoryRows.map((c) => (
              <div key={c.label} className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 font-mono text-muted-foreground">{c.pct}%</span>
                    <span className="font-medium text-foreground">{c.label}</span>
                  </div>
                  <span className="font-mono text-muted-foreground">
                    {formatDurationSeconds(c.seconds)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${c.pct}%`, backgroundColor: c.color }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Apps & Websites */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm">Apps &amp; Websites</CardTitle>
            <Link href="/productivity" className="text-[11px] text-primary hover:underline">
              Details →
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {!apps || apps.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">
                Keep DevTrack Companion running to populate top apps.
              </p>
            ) : (
              apps.slice(0, 4).map((app) => {
                const pct =
                  totalAppSeconds > 0
                    ? Math.round((app.totalSeconds / totalAppSeconds) * 100)
                    : 0;
                return (
                  <div key={`${app.source}-${app.name}`} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-8 shrink-0 font-mono text-muted-foreground">
                          {pct}%
                        </span>
                        <span className="truncate font-medium text-foreground">
                          {app.name}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-muted-foreground">
                        {formatDurationSeconds(app.totalSeconds)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Active Projects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <Folder className="h-3.5 w-3.5 text-primary" />
              Projects
            </CardTitle>
            <Link href="/projects" className="text-[11px] text-primary hover:underline">
              Manage →
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {!projects || projects.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">
                No projects yet. Create one in Projects to track milestones.
              </p>
            ) : (
              projects.slice(0, 4).map((proj) => (
                <div key={proj.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-foreground">
                      {proj.name}
                    </span>
                    <span className="shrink-0 font-mono text-muted-foreground">
                      {proj.progressPercentage}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                    <div
                      className="h-full rounded-full bg-[color:var(--success)] transition-all"
                      style={{ width: `${proj.progressPercentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* ROW 3: GitHub 365-Day Contribution Heatmap + Developer Insights & Goals (Image 1 inspired) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <FolderCode className="h-4 w-4 text-primary" />
                GitHub Contributions
              </CardTitle>
              <CardDescription className="text-xs">
                24/7 synced contribution graph
                {ghSummary?.lastSyncedAt
                  ? ` · Last synced ${new Date(ghSummary.lastSyncedAt).toLocaleString()}`
                  : ''}
              </CardDescription>
            </div>
            <Badge variant="development">
              {ghSummary?.totalContributions ?? 0} total
            </Badge>
          </CardHeader>
          <CardContent>
            <ActivityHeatmap
              data={ghSummary?.heatmap ?? {}}
              contributionsByYear={ghSummary?.contributionsByYear ?? {}}
              contributionYears={ghSummary?.contributionYears ?? []}
              githubJoinedAt={ghSummary?.githubJoinedAt ?? null}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bulb className="h-4 w-4 text-[color:var(--warning)]" />
              Insights &amp; Active Goals
            </CardTitle>
            <CardDescription className="text-xs">
              Real tracked observations &amp; progress
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(insights ?? []).slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-border bg-elevated/60 p-3 text-xs"
              >
                <p className="font-medium text-foreground">{item.title}</p>
                <p className="mt-0.5 text-muted-foreground">{item.description}</p>
              </div>
            ))}

            {(goals ?? []).slice(0, 2).map((g) => {
              const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
              return (
                <div
                  key={g.id}
                  className="rounded-lg border border-border bg-card p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate font-medium text-foreground">
                      <TargetDart className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {g.title}
                    </span>
                    <span className="font-mono text-[11px] text-primary">{pct}%</span>
                  </div>
                </div>
              );
            })}

            {(!insights || insights.length === 0) && (!goals || goals.length === 0) ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Sync GitHub or add a Goal to populate insights.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
