'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import {
  ArrowsRotateRight,
  Bulb,
  CodeCommitHorizontal,
  Folder,
  FolderCode,
  Stopwatch,
  TargetDart,
} from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Flame, Info, Monitor, Timer } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ActivityHeatmap } from '@/components/shared/activity-heatmap';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  IconSwap,
  LearnMoreHover,
  NumberPopIn,
  TextReveal,
  TextStateSwap,
  Tilt3DCard,
} from '@/components/ui/craft-transitions';
import { HoverTooltip } from '@/components/ui/hover-tooltip';
import { useAuth } from '@/hooks/use-auth';
import { useGitHubSync } from '@/hooks/use-github-sync';
import { LOCALE_METADATA } from '@/i18n/config';
import {
  buildDemoTodayTimeline,
  DEMO_GITHUB_SUMMARY,
  DEMO_PRODUCTIVITY_SUMMARY,
  DEMO_TOP_APPS,
} from '@/lib/demo-mode';
import {
  formatLastSyncRelative,
  hasEnoughProductivityData,
} from '@/lib/trust-metrics';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

const DashboardDonutChart = dynamic(
  () => import('@/components/shared/charts-lazy').then((m) => m.DashboardDonutChart),
  { ssr: false, loading: () => <LoadingSkeleton className="h-full w-full" /> },
);

const TIMELINE_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

function getGreetingKey(): 'dashboardPage.greeting.morning' | 'dashboardPage.greeting.afternoon' | 'dashboardPage.greeting.evening' {
  const h = new Date().getHours();
  if (h < 12) return 'dashboardPage.greeting.morning';
  if (h < 18) return 'dashboardPage.greeting.afternoon';
  return 'dashboardPage.greeting.evening';
}

export function FoundationOverview({ demoMode = false }: { demoMode?: boolean }) {
  const { user } = useAuth();
  const { locale, t } = useI18n();
  const { isSyncing, requestSync } = useGitHubSync();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [showScoreExplainer, setShowScoreExplainer] = useState(false);

  const formatHourLabel = (hour: number): string => {
    if (hour === 12) return t('dashboardPage.hourPm', { hour: 12 });
    if (hour > 12) return t('dashboardPage.hourPm', { hour: hour - 12 });
    return t('dashboardPage.hourAm', { hour });
  };

  const currentHour = new Date().getHours();

  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const todayDisplay = useMemo(
    () =>
      new Date().toLocaleDateString(LOCALE_METADATA[locale].bcp47, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [locale],
  );

  const { data: ghSummaryRaw, isLoading: ghLoading } = useQuery({
    queryKey: ['activities', 'summary'],
    queryFn: () => devtrackService.getActivitiesSummary(),
  });
  const { data: prodSummaryRaw, isLoading: prodLoading } = useQuery({
    queryKey: ['productivity', period],
    queryFn: () => devtrackService.getProductivity(period),
  });
  const { data: appsRaw } = useQuery({
    queryKey: ['productivity', 'applications'],
    queryFn: () => devtrackService.getApplicationsBreakdown(),
  });
  const { data: todayTimelineRaw } = useQuery({
    queryKey: ['timeline', 'dashboard-bar', todayKey],
    queryFn: () => devtrackService.getTimeline({ date: todayKey, limit: 100 }),
  });

  const ghSummary = demoMode ? DEMO_GITHUB_SUMMARY : ghSummaryRaw;
  const prodSummary = demoMode ? DEMO_PRODUCTIVITY_SUMMARY : prodSummaryRaw;
  const apps = demoMode ? DEMO_TOP_APPS : appsRaw;
  const todayTimeline = useMemo(
    () => (demoMode ? buildDemoTodayTimeline() : todayTimelineRaw),
    [demoMode, todayTimelineRaw],
  );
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
      let label = t('dashboardPage.timeline.noActivity');
      if (total > 0) {
        if (b.productive >= b.distracting && b.productive >= b.neutral && b.productive >= b.idle) {
          color = 'var(--activity-productive)';
          label = t('dashboardPage.timeline.productiveEvents', { count: b.count });
        } else if (b.distracting >= b.neutral && b.distracting >= b.idle) {
          color = 'var(--activity-distracting)';
          label = t('dashboardPage.timeline.distractingEvents', { count: b.count });
        } else if (b.idle >= b.neutral) {
          color = 'var(--activity-idle)';
          label = t('dashboardPage.timeline.idleEvents', { count: b.count });
        } else {
          color = 'var(--activity-neutral)';
          label = t('dashboardPage.timeline.neutralEvents', { count: b.count });
        }
      }
      return { hour, color, label, active: total > 0 };
    });
  }, [todayTimeline, t]);

  const donutData = useMemo(() => {
    if (!prodSummary) return [];
    return [
      { name: t('dashboardPage.categories.productive'), value: Math.round(prodSummary.productiveSeconds / 60), color: '#35C98A' },
      { name: t('dashboardPage.categories.neutral'), value: Math.round(prodSummary.neutralSeconds / 60), color: '#60A5FA' },
      { name: t('dashboardPage.categories.distracting'), value: Math.round(prodSummary.distractingSeconds / 60), color: '#F06464' },
      { name: t('dashboardPage.categories.idle'), value: Math.round(prodSummary.idleSeconds / 60), color: '#F5B942' },
    ].filter((d) => d.value > 0);
  }, [prodSummary, t]);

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
      { key: 'productive', label: t('dashboardPage.categories.productive'), seconds: prod, pct: Math.round((prod / sum) * 100), color: '#35C98A' },
      { key: 'neutral', label: t('dashboardPage.categories.neutral'), seconds: neut, pct: Math.round((neut / sum) * 100), color: '#60A5FA' },
      { key: 'distracting', label: t('dashboardPage.categories.distracting'), seconds: dist, pct: Math.round((dist / sum) * 100), color: '#F06464' },
      { key: 'idle', label: t('dashboardPage.categories.idle'), seconds: idle, pct: Math.round((idle / sum) * 100), color: '#F5B942' },
    ];
  }, [prodSummary, t]);

  if (!demoMode && (ghLoading || prodLoading)) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton className="h-28 rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <LoadingSkeleton className="h-80 rounded-2xl lg:col-span-8" />
          <LoadingSkeleton className="h-80 rounded-2xl lg:col-span-4" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <LoadingSkeleton className="h-52 rounded-2xl" />
          <LoadingSkeleton className="h-52 rounded-2xl" />
          <LoadingSkeleton className="h-52 rounded-2xl" />
        </div>
      </div>
    );
  }

  const scheduledTargetSeconds = (prodSummary?.scheduledHours ?? 9) * 3600;
  const targetPct = Math.min(
    100,
    Math.round(((prodSummary?.totalActiveSeconds ?? 0) / Math.max(1, scheduledTargetSeconds)) * 100),
  );
  const hasEnoughData = hasEnoughProductivityData(prodSummary?.totalActiveSeconds);
  const productivityPct = hasEnoughData
    ? Math.min(100, Math.max(0, prodSummary?.productivityPercentage ?? 0))
    : 0;
  const ringCircumference = 2 * Math.PI * 24;
  const ringOffset = hasEnoughData
    ? ringCircumference * (1 - productivityPct / 100)
    : ringCircumference;
  const githubConnected = Boolean(ghSummary?.lastSyncedAt || (ghSummary?.totalRepositories ?? 0) > 0);
  const desktopCovered = (prodSummary?.totalActiveSeconds ?? 0) > 0;
  const lastSyncLabel = formatLastSyncRelative(ghSummary?.lastSyncedAt);

  return (
    <div className="space-y-6">
      {/* Obsidian Ember Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-card via-card to-primary/[0.08] p-4 shadow-lg sm:p-6">
        <div
          aria-hidden="true"
          className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_at_right,black_20%,transparent_78%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-8 h-52 w-52 rounded-full bg-primary/18 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <TextReveal className="space-y-1.5">
            <p className="font-mono text-xs font-medium text-primary">
              {t(getGreetingKey())}, {user?.name ?? t('dashboardPage.defaultUser')}
            </p>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-3xl">
              {todayDisplay}
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/70 px-2.5 py-0.5">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    demoMode ? 'bg-warning' : githubConnected ? 'bg-success' : 'bg-warning',
                  )}
                />
                {demoMode
                  ? t('dashboardPage.status.sampleData')
                  : t('dashboardPage.status.githubSync', { status: lastSyncLabel })}
              </span>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/70 px-2.5 py-0.5 transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    desktopCovered ? 'bg-success' : 'bg-muted-foreground/50',
                  )}
                />
                {desktopCovered
                  ? t('dashboardPage.status.coverageGithubTime')
                  : githubConnected
                    ? t('dashboardPage.status.coverageGithubOnly')
                    : t('dashboardPage.status.coveragePending')}
              </Link>
            </div>
          </TextReveal>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            {/* Sliding Period Selector */}
            <div className="grid w-full grid-cols-3 rounded-full border border-border bg-background/80 p-1 sm:flex sm:w-auto">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => {
                const active = period === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={cn(
                      'relative cursor-pointer rounded-full px-3 py-1.5 text-center text-xs font-semibold transition-colors sm:px-3.5 sm:py-1',
                      active
                        ? 'text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="dashboard-period-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-primary shadow-sm shadow-primary/35"
                      />
                    ) : null}
                    <span className="relative z-10">
                      {p === 'daily'
                        ? t('dashboardPage.period.day')
                        : p === 'weekly'
                          ? t('dashboardPage.period.week')
                          : t('dashboardPage.period.month')}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Button asChild size="sm" className="w-full rounded-xl shadow-sm shadow-primary/25 sm:w-auto">
                <Link href="/focus-sessions">
                  <Timer className="h-3.5 w-3.5" />
                  {t('nav.sidebar.focus')}
                </Link>
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={requestSync}
                aria-disabled={isSyncing}
                title={isSyncing ? t('dashboardPage.syncInProgress') : t('dashboardPage.syncGithub')}
                className={cn(
                  'w-full rounded-xl bg-background/70 sm:w-auto',
                  isSyncing && 'cursor-not-allowed opacity-60',
                )}
              >
                <IconSwap iconKey={isSyncing ? 'syncing' : 'idle'}>
                  <ArrowsRotateRight
                    className={cn('h-3.5 w-3.5 text-primary', isSyncing && 'animate-spin')}
                  />
                </IconSwap>
                <TextStateSwap stateKey={isSyncing ? 'syncing' : 'idle'}>
                  {isSyncing ? t('common.syncing') : t('dashboardPage.syncGithub')}
                </TextStateSwap>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Primary KPIs + Timeline & Summary Donut */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* KPI 1: Active Tracked Time */}
            <Tilt3DCard maxTilt={4}>
              <Card className="group relative flex h-full flex-col justify-between overflow-hidden p-5 hover:border-primary/45">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t('dashboardPage.kpi.activeTracked')}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-elevated/80 text-primary">
                    <Stopwatch className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-4 space-y-2.5">
                  <p className="text-3xl font-bold tracking-tight text-foreground">
                    <NumberPopIn
                      value={formatDurationSeconds(prodSummary?.totalActiveSeconds ?? 0)}
                    />
                  </p>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{t('dashboardPage.kpi.targetHours', { hours: prodSummary?.scheduledHours ?? 9 })}</span>
                      <span className="font-mono font-semibold text-primary">{targetPct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${targetPct}%` }}
                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-primary to-amber-400"
                      />
                    </div>
                  </div>
                </div>
              </Card>
            </Tilt3DCard>

            {/* KPI 2: Flagship Productivity Score Card with Circular Ring */}
            <Tilt3DCard maxTilt={4}>
              <Card className="relative flex h-full flex-col justify-between overflow-hidden border-primary/60 bg-gradient-to-br from-[#FF7133] via-[#EE5D24] to-[#C84112] p-5 text-white shadow-[0_14px_36px_-12px_rgba(255,113,51,0.55)]">
                <div
                  aria-hidden="true"
                  className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-20"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-white/90">
                    {t('dashboardPage.kpi.productivity')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-no-btn-hover
                      onClick={() => setShowScoreExplainer((v) => !v)}
                      aria-expanded={showScoreExplainer}
                      aria-label={t('dashboardPage.kpi.scoreInfoAria')}
                      title={t('dashboardPage.kpi.scoreInfoTitle')}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white/95 transition-colors hover:bg-white/25"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                    <Flame className="h-4 w-4 text-white/90" />
                  </div>
                </div>
                <div className="relative z-10 mt-3 flex items-end justify-between gap-3">
                  <div>
                    {hasEnoughData ? (
                      <>
                        <p className="text-4xl font-extrabold tracking-tight">
                          <NumberPopIn value={`${productivityPct}%`} />
                        </p>
                        <p className="mt-1 text-xs text-white/85">
                          {t('dashboardPage.kpi.productiveDuration', {
                            duration: formatDurationSeconds(prodSummary?.productiveSeconds ?? 0),
                          })}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-lg font-bold tracking-tight">
                          {t('dashboardPage.kpi.notEnoughData')}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-white/85">
                          {t('dashboardPage.kpi.notEnoughDataHint')}
                        </p>
                      </>
                    )}
                  </div>
                  <svg viewBox="0 0 60 60" className="h-14 w-14 shrink-0 -rotate-90" aria-hidden="true">
                    <circle
                      cx="30"
                      cy="30"
                      r="24"
                      fill="none"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="5"
                    />
                    <motion.circle
                      cx="30"
                      cy="30"
                      r="24"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      initial={{ strokeDashoffset: ringCircumference }}
                      animate={{ strokeDashoffset: ringOffset }}
                      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                </div>
                {showScoreExplainer ? (
                  <p className="relative z-10 mt-3 rounded-xl bg-black/25 px-3 py-2 text-[11px] leading-relaxed text-white/95">
                    {t('dashboardPage.kpi.scoreExplainer')}
                  </p>
                ) : null}
              </Card>
            </Tilt3DCard>

            {/* KPI 3: GitHub Output */}
            <Tilt3DCard maxTilt={4}>
              <Card className="group flex h-full flex-col justify-between p-5 hover:border-primary/45">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t('dashboardPage.kpi.githubOutput')}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-elevated/80 text-primary">
                    <CodeCommitHorizontal className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-4 space-y-2.5">
                  <p className="text-3xl font-bold tracking-tight text-foreground">
                    <NumberPopIn value={ghSummary?.totalCommits ?? 0} />{' '}
                    <span className="text-xs font-medium text-muted-foreground">
                      {t('dashboardPage.kpi.commitsUnit')}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <Link
                      href="/repositories"
                      className="rounded-md border border-border bg-elevated/70 px-2 py-0.5 font-mono text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                    >
                      {t('dashboardPage.kpi.reposCount', { count: ghSummary?.totalRepositories ?? 0 })}
                    </Link>
                    <Link
                      href="/pull-requests"
                      className="rounded-md border border-border bg-elevated/70 px-2 py-0.5 font-mono text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                    >
                      {t('dashboardPage.kpi.prsMergedCount', { count: ghSummary?.totalPrsMerged ?? 0 })}
                    </Link>
                  </div>
                </div>
              </Card>
            </Tilt3DCard>
          </div>

          {/* Today's Activity Timeline */}
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-sm">{t('dashboardPage.timeline.title')}</CardTitle>
                <CardDescription className="text-xs">
                  {t('dashboardPage.timeline.description')}
                </CardDescription>
              </div>
              <Link href="/activity">
                <LearnMoreHover>{t('dashboardPage.timeline.fullTimeline')}</LearnMoreHover>
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="scrollbar-none -mx-1 overflow-x-auto px-1">
                <div className="min-w-[420px] space-y-2 sm:min-w-0">
                  <div className="grid grid-cols-13 gap-1 sm:gap-1.5">
                    {hourlyBuckets.map((b, idx) => {
                      const isNow = b.hour === currentHour;
                      return (
                        <HoverTooltip
                          key={b.hour}
                          label={t(
                            isNow ? 'dashboardPage.timeline.tooltipNow' : 'dashboardPage.timeline.tooltip',
                            { hour: formatHourLabel(b.hour), label: b.label },
                          )}
                          className="w-full"
                        >
                          <motion.div
                            initial={{ scaleY: 0.35, opacity: 0 }}
                            animate={{ scaleY: 1, opacity: b.active ? 0.96 : 0.6 }}
                            transition={{ duration: 0.35, delay: idx * 0.025 }}
                            style={{ backgroundColor: b.color, transformOrigin: 'bottom' }}
                            className={cn(
                              'h-14 w-full rounded-lg border border-border/50 transition-transform hover:scale-[1.06]',
                              isNow && 'ring-2 ring-primary ring-offset-1 ring-offset-card',
                            )}
                          />
                        </HoverTooltip>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-13 text-center font-mono text-[9px] text-muted-foreground sm:text-[10px]">
                    {hourlyBuckets.map((b) => (
                      <span key={b.hour} className={b.hour === currentHour ? 'font-bold text-primary' : undefined}>
                        {b.hour % 2 === 0 ? formatHourLabel(b.hour) : ''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-primary/25 pt-2.5 text-[11px] text-muted-foreground">
                {categoryRows.map((c) => (
                  <span key={c.key} className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.label}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Summary Donut Card */}
        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              {t('dashboardPage.summary.title', {
                period:
                  period === 'daily'
                    ? t('dashboardPage.summary.today')
                    : period === 'weekly'
                      ? t('dashboardPage.summary.thisWeek')
                      : t('dashboardPage.summary.thisMonth'),
              })}
            </CardTitle>
            <CardDescription className="text-xs">
              {t('dashboardPage.summary.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <div className="h-44 w-full">
              {donutData.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-elevated/30 p-4 text-center text-xs text-muted-foreground">
                  <Monitor className="mb-2 h-5 w-5 text-primary" />
                  <p>{t('dashboardPage.summary.empty')}</p>
                  <Link href="/settings#devices" className="mt-2">
                    <LearnMoreHover className="text-[11px]">
                      {t('dashboardPage.summary.pairCompanion')}
                    </LearnMoreHover>
                  </Link>
                </div>
              ) : (
                <DashboardDonutChart data={donutData} />
              )}
            </div>

            <div className="space-y-1.5 border-t border-primary/30 pt-3 text-xs">
              {categoryRows.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between rounded-lg px-2 py-1 transition-colors hover:bg-elevated/60"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span className="font-medium text-foreground/90">{row.label}</span>
                  </span>
                  <span className="flex items-center gap-2 font-mono">
                    <span className="text-[10px] text-muted-foreground">{row.pct}%</span>
                    <span className="font-semibold text-foreground">
                      {formatDurationSeconds(row.seconds)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Middle 3-Column Analytics Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Categories */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{t('dashboardPage.categoriesCard.title')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {categoryRows.map((c, idx) => (
              <div key={c.key} className="space-y-1.5">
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
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${c.pct}%` }}
                    transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Apps & Websites */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm">{t('dashboardPage.appsCard.title')}</CardTitle>
            <Link href="/productivity">
              <LearnMoreHover className="text-[11px]">{t('dashboardPage.appsCard.details')}</LearnMoreHover>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {!apps || apps.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 py-6 text-center text-muted-foreground">
                <p>{t('dashboardPage.appsCard.empty')}</p>
                <Link href="/settings#devices" className="mt-2">
                  <LearnMoreHover className="text-[11px]">
                    {t('dashboardPage.appsCard.setupCompanion')}
                  </LearnMoreHover>
                </Link>
              </div>
            ) : (
              apps.slice(0, 4).map((app, idx) => {
                const pct =
                  totalAppSeconds > 0
                    ? Math.round((app.totalSeconds / totalAppSeconds) * 100)
                    : 0;
                return (
                  <div key={`${app.source}-${app.name}`} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-elevated font-mono text-[10px] font-semibold text-primary">
                          #{idx + 1}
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
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-primary to-amber-400"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Projects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <Folder className="h-3.5 w-3.5 text-primary" />
              {t('nav.items.projects')}
            </CardTitle>
            <Link href="/projects">
              <LearnMoreHover className="text-[11px]">{t('dashboardPage.projectsCard.manage')}</LearnMoreHover>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {!projects || projects.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 py-6 text-center text-muted-foreground">
                <p>{t('dashboardPage.projectsCard.empty')}</p>
                <Link href="/projects" className="mt-2">
                  <LearnMoreHover className="text-[11px]">
                    {t('dashboardPage.projectsCard.createProject')}
                  </LearnMoreHover>
                </Link>
              </div>
            ) : (
              projects.slice(0, 4).map((proj, idx) => (
                <div key={proj.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-foreground">
                      {proj.name}
                    </span>
                    <span className="shrink-0 font-mono text-primary">
                      {proj.progressPercentage}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${proj.progressPercentage}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-[color:var(--success)]"
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom 2-Column Row: GitHub Contributions + Insights & Goals */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <FolderCode className="h-4 w-4 text-primary" />
                {t('dashboardPage.contributionsCard.title')}
              </CardTitle>
              <CardDescription className="text-xs">
                {ghSummary?.lastSyncedAt
                  ? t('dashboardPage.contributionsCard.descriptionWithSync', {
                      time: new Date(ghSummary.lastSyncedAt).toLocaleString(
                        LOCALE_METADATA[locale].bcp47,
                      ),
                    })
                  : t('dashboardPage.contributionsCard.description')}
              </CardDescription>
            </div>
            <Badge variant="development" className="font-mono">
              <NumberPopIn value={ghSummary?.totalContributions ?? 0} />{' '}
              {t('dashboardPage.contributionsCard.totalSuffix')}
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

        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Bulb className="h-4 w-4 text-[color:var(--warning)]" />
                {t('dashboardPage.insightsCard.title')}
              </CardTitle>
              <CardDescription className="text-xs">
                {t('dashboardPage.insightsCard.description')}
              </CardDescription>
            </div>
            <Link href="/goals">
              <LearnMoreHover className="text-[11px]">{t('nav.items.goals')}</LearnMoreHover>
            </Link>
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            {(insights ?? []).slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-border border-l-2 border-l-primary bg-elevated/60 p-3 text-xs transition-colors hover:bg-elevated"
              >
                <p className="font-semibold text-foreground">{item.title}</p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}

            {(goals ?? []).slice(0, 3).map((g, idx) => {
              const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
              return (
                <div
                  key={g.id}
                  className="space-y-1.5 rounded-xl border border-border/80 bg-card/80 p-3 text-xs transition-colors hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate font-medium text-foreground">
                      <TargetDart className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {g.title}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-primary">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.06 }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                </div>
              );
            })}

            {(!insights || insights.length === 0) && (!goals || goals.length === 0) ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 py-6 text-center text-xs text-muted-foreground">
                <p>{t('dashboardPage.insightsCard.empty')}</p>
                <Link href="/goals" className="mt-2">
                  <LearnMoreHover className="text-[11px]">
                    {t('dashboardPage.insightsCard.addGoal')}
                  </LearnMoreHover>
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
