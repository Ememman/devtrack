'use client';

import type { WeeklyRecapRecord } from '@devtrack/shared-types';
import { useQuery } from '@tanstack/react-query';
import {
  ChartNoAxesCombined,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flame,
  FolderGit2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

function DeltaBadge({ value }: { value: number | null }) {
  if (value === null || value === 0) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
        <ChartNoAxesCombined className="h-3.5 w-3.5 text-[#60A5FA]" />
        {value === 0 ? '0%' : '—'}
      </span>
    );
  }
  if (value < 0) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[color:var(--danger)]">
        <TrendingDown className="h-3.5 w-3.5" />
        {value}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[color:var(--success)]">
      <TrendingUp className="h-3.5 w-3.5" />+{value}%
    </span>
  );
}

function buildWeeklyMarkdown(
  recap: WeeklyRecapRecord,
  t: (key: string, values?: Record<string, string | number>) => string,
): string {
  const manualSuffix =
    recap.productivity.manualProductiveHours > 0
      ? t('recapsPages.weekly.mdManualSuffix', {
          hours: recap.productivity.manualProductiveHours,
        })
      : '';
  const lines = [
    t('recapsPages.weekly.mdHeading', {
      start: recap.startDateKey,
      end: recap.endDateKey,
    }),
    t('recapsPages.weekly.mdTimezone', { timezone: recap.timezone }),
    '',
    t('recapsPages.weekly.mdSummaryHeading'),
    t('recapsPages.weekly.mdCommitsLine', {
      commits: recap.github.commits,
      activeDays: recap.github.activeDays,
    }),
    t('recapsPages.weekly.mdPrsLine', {
      merged: recap.github.pullRequestsMerged,
      reviews: recap.github.reviewsCompleted,
    }),
    t('recapsPages.weekly.mdProductiveLine', {
      hours: recap.productivity.trackedProductiveHours,
      manualSuffix,
    }),
    t('recapsPages.weekly.mdFocusJournalLine', {
      focus: recap.productivity.focusSessionsCompleted,
      journal: recap.productivity.journalEntriesCount,
    }),
  ];
  if (recap.topRepositories.length > 0) {
    lines.push('', t('recapsPages.weekly.mdTopReposHeading'));
    for (const r of recap.topRepositories) {
      lines.push(
        t('recapsPages.weekly.mdRepoItem', { name: r.name, commits: r.commits }),
      );
    }
  }
  if (recap.highlights.length > 0) {
    lines.push('', t('recapsPages.weekly.mdHighlightsHeading'));
    for (const h of recap.highlights) lines.push(`- ${h}`);
  }
  return lines.join('\n');
}

export default function WeeklyRecapPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [weekOffset, setWeekOffset] = useState(0);
  const [copied, setCopied] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['weekly-recap', weekOffset],
    queryFn: () => devtrackService.getWeeklyRecap(weekOffset),
    staleTime: 60_000,
  });

  const handleCopyMarkdown = async () => {
    if (!data) return;
    await navigator.clipboard.writeText(buildWeeklyMarkdown(data, t));
    setCopied(true);
    toast.success(t('pages.weeklyRecap.copiedToast'));
    window.setTimeout(() => setCopied(false), 2000);
  };

  const maxDayProd = Math.max(
    1,
    ...(data?.dailyBreakdown.map((d) => d.productiveMinutes) ?? [1]),
  );

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.weeklyRecap.kicker')}
        title={t('pages.weeklyRecap.title')}
        description={t('pages.weeklyRecap.description')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setWeekOffset((w) => Math.max(-52, w - 1))}
                aria-label={t('pages.weeklyRecap.prevWeek')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant={weekOffset === 0 ? 'default' : 'ghost'}
                onClick={() => setWeekOffset(0)}
                className="text-xs"
              >
                {weekOffset === 0
                  ? t('pages.weeklyRecap.thisWeek')
                  : weekOffset === -1
                    ? t('pages.weeklyRecap.lastWeek')
                    : t('recapsPages.weekly.weeksAgo', { count: Math.abs(weekOffset) })}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={weekOffset >= 0}
                onClick={() => setWeekOffset((w) => Math.min(0, w + 1))}
                aria-label={t('pages.weeklyRecap.nextWeek')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!data}
              onClick={() => void handleCopyMarkdown()}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {t('pages.weeklyRecap.copyMarkdown')}
            </Button>
          </div>
        }
      />

      {isLoading || !data ? (
        <LoadingSkeleton className="h-72" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="font-mono">
              {data.startDateKey} → {data.endDateKey}
            </Badge>
            <Badge variant="neutral">{data.timezone}</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t('pages.weeklyRecap.commits')}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <p className="text-2xl font-bold text-foreground">{data.github.commits}</p>
                <DeltaBadge value={data.deltas.commitsPercent} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t('pages.weeklyRecap.productiveHours')}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <p className="text-2xl font-bold text-foreground">
                  {data.productivity.trackedProductiveHours}h
                </p>
                <DeltaBadge value={data.deltas.productivePercent} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t('pages.weeklyRecap.prsMerged')}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <p className="text-2xl font-bold text-foreground">
                  {data.github.pullRequestsMerged}
                </p>
                <DeltaBadge value={data.deltas.prsMergedPercent} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t('pages.weeklyRecap.focusAndReviews')}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <p className="text-2xl font-bold text-foreground">
                  {data.productivity.focusSessionsCompleted} / {data.github.reviewsCompleted}
                </p>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {data.github.activeDays}d
                </span>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t('pages.weeklyRecap.dailyActivity')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-2">
                {data.dailyBreakdown.map((day) => {
                  const pctHeight = Math.max(
                    6,
                    Math.round((day.productiveMinutes / maxDayProd) * 100),
                  );
                  return (
                    <div
                      key={day.dateKey}
                      className="flex flex-col items-center gap-1.5 rounded-xl border border-border/70 bg-elevated/30 p-2.5 text-center"
                    >
                      <div className="flex h-24 w-full items-end justify-center">
                        <div
                          className="w-6 rounded-t-md bg-primary/85 transition-all"
                          style={{ height: `${pctHeight}%` }}
                          title={t('recapsPages.weekly.dayBarTooltip', {
                            minutes: day.productiveMinutes,
                            commits: day.commits,
                          })}
                        />
                      </div>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {day.dateKey.slice(5)}
                      </p>
                      <p className="font-mono text-[11px] font-semibold text-foreground">
                        {day.commits}c · {Math.round((day.productiveMinutes / 60) * 10) / 10}h
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FolderGit2 className="h-4 w-4 text-primary" />
                  {t('pages.weeklyRecap.topRepos')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {data.topRepositories.length === 0 ? (
                  <p className="text-muted-foreground">{t('pages.weeklyRecap.emptyWeek')}</p>
                ) : (
                  data.topRepositories.map((r) => (
                    <div
                      key={r.name}
                      className="flex items-center justify-between border-b border-border/40 pb-2 last:border-0"
                    >
                      <span className="truncate font-mono text-foreground">{r.name}</span>
                      <Badge variant="development">{r.commits}</Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Flame className="h-4 w-4 text-primary" />
                  {t('pages.weeklyRecap.highlights')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {data.highlights.length === 0 ? (
                  <p className="text-muted-foreground">{t('pages.weeklyRecap.emptyWeek')}</p>
                ) : (
                  data.highlights.map((h, i) => (
                    <p key={i} className="rounded-lg border border-border/60 bg-elevated/25 px-3 py-2 text-foreground">
                      {h}
                    </p>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
