'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import {
  ArrowsRotateRight,
  Bulb,
  Clock,
  CodeCommitHorizontal,
  CodePullRequest,
  Display,
  FolderCode,
  ShieldExclamation,
} from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ActivityHeatmap } from '@/components/shared/activity-heatmap';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { StatisticCard } from '@/components/shared/statistic-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export function FoundationOverview() {
  const queryClient = useQueryClient();

  const { data: ghSummary, isLoading: ghLoading } = useQuery({
    queryKey: ['activities', 'summary'],
    queryFn: () => devtrackService.getActivitiesSummary(),
  });

  const syncMutation = useMutation({
    mutationFn: () => devtrackService.syncGitHub(),
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });

  const { data: prodSummary, isLoading: prodLoading } = useQuery({
    queryKey: ['productivity', 'daily'],
    queryFn: () => devtrackService.getProductivity('daily'),
  });

  const { data: insights } = useQuery({
    queryKey: ['insights'],
    queryFn: () => devtrackService.getInsights(),
  });

  if (ghLoading || prodLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <LoadingSkeleton className="h-56 lg:col-span-2" />
          <LoadingSkeleton className="h-56" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatisticCard
          title="GitHub Repositories"
          value={String(ghSummary?.totalRepositories ?? 0)}
          subtitle={`${ghSummary?.activeDevelopmentDays ?? 0} active dev days`}
          icon={<FolderCode className="h-4 w-4" />}
          accentClassName="text-[color:var(--info)]"
        />
        <StatisticCard
          title="Tracked Commits"
          value={String(ghSummary?.totalCommits ?? 0)}
          subtitle={`${ghSummary?.totalContributions ?? 0} total contributions`}
          icon={<CodeCommitHorizontal className="h-4 w-4" />}
          accentClassName="text-primary"
        />
        <StatisticCard
          title="Pull Requests Merged"
          value={String(ghSummary?.totalPrsMerged ?? 0)}
          subtitle={`${ghSummary?.totalPrsOpened ?? 0} opened · ${ghSummary?.totalIssuesClosed ?? 0} issues closed`}
          icon={<CodePullRequest className="h-4 w-4" />}
          accentClassName="text-[color:var(--activity-background)]"
        />
        <StatisticCard
          title="Today's Productivity"
          value={`${prodSummary?.productivityPercentage ?? 0}%`}
          subtitle={`${formatDurationSeconds(prodSummary?.productiveSeconds ?? 0)} productive · ${formatDurationSeconds(prodSummary?.distractingSeconds ?? 0)} distracting`}
          icon={<Display className="h-4 w-4" />}
          accentClassName="text-[color:var(--success)]"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>GitHub Contributions</CardTitle>
              <CardDescription>
                24/7 synced GitHub contribution graph
                {ghSummary?.lastSyncedAt
                  ? ` · Last synced ${new Date(ghSummary.lastSyncedAt).toLocaleString()}`
                  : ''}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending}
              >
                <ArrowsRotateRight
                  className={`h-3.5 w-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`}
                />
                {syncMutation.isPending ? 'Syncing...' : 'Sync Now'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ActivityHeatmap data={ghSummary?.heatmap ?? {}} defaultRange="365d" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bulb className="h-4 w-4 text-[color:var(--warning)]" />
              Developer Insights
            </CardTitle>
            <CardDescription>
              Evidence-based observations from your tracked data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {insights && insights.length > 0 ? (
              insights.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border bg-elevated/60 p-3 text-xs"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">{item.title}</span>
                    <Badge
                      variant={
                        item.kind === 'verified_statistic'
                          ? 'productive'
                          : item.kind === 'statistical_trend'
                            ? 'development'
                            : 'wrapped'
                      }
                    >
                      {item.kind.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{item.description}</p>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                Connect GitHub or start the Electron desktop companion in{' '}
                <Link href="/settings" className="text-primary hover:underline">
                  Settings
                </Link>{' '}
                to generate verified insights.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-[color:var(--warning)]" />
              Today&apos;s Idle &amp; Background Audio
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Idle:{' '}
              <strong className="text-foreground">
                {formatDurationSeconds(prodSummary?.idleSeconds ?? 0)}
              </strong>
            </span>
            <span>
              Background Audio (Spotify):{' '}
              <strong className="text-foreground">
                {formatDurationSeconds(prodSummary?.backgroundAudioSeconds ?? 0)}
              </strong>
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldExclamation className="h-4 w-4 text-[color:var(--danger)]" />
              Distraction Summary (Today)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Sessions:{' '}
              <strong className="text-foreground">
                {prodSummary?.distractionSessionsCount ?? 0}
              </strong>
            </span>
            <span>
              Top source:{' '}
              <strong className="text-foreground">
                {prodSummary?.mostDistractingWebsite ??
                  prodSummary?.mostDistractingApp ??
                  'None recorded'}
              </strong>
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
