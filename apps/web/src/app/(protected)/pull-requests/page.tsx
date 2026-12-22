'use client';

import {
  ArrowUpRightFromSquare,
  CodePullRequest,
  Magnifier,
} from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { PaginationBar } from '@/components/shared/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function PullRequestsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const { data, isLoading } = useQuery({
    queryKey: ['pull-requests', search, status, page, limit],
    queryFn: () =>
      devtrackService.listPullRequests({
        search: search || undefined,
        status: status || undefined,
        page,
        limit,
      }),
  });

  const { data: metrics } = useQuery({
    queryKey: ['github-engineering-metrics', 90],
    queryFn: () => devtrackService.getEngineeringMetrics(90),
    staleTime: 5 * 60_000,
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker="GitHub"
        title="Pull Requests"
        backLink={{ href: '/repositories', label: 'Repositories' }}
        quickLinks={[
          { href: '/commits', label: 'Commits' },
          { href: '/issues', label: 'Issues' },
        ]}
        badge={
          data ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {data.total} total
            </Badge>
          ) : null
        }
        description="Cycle time, merge rate & PR history."
      />

      {metrics ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Median PR Cycle (90d)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                {metrics.medianPrCycleTimeHours !== null
                  ? `${metrics.medianPrCycleTimeHours}h`
                  : '—'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Avg {metrics.avgPrCycleTimeHours !== null ? `${metrics.avgPrCycleTimeHours}h` : '—'} · {metrics.mergedPrCount} merged
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Merge Rate
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-primary">
                {metrics.mergeRatePercent !== null ? `${metrics.mergeRatePercent}%` : '—'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {metrics.closedUnmergedPrCount} closed unmerged
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Open WIP Age
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                {metrics.avgOpenWipAgeHours !== null ? `${metrics.avgOpenWipAgeHours}h` : '—'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {metrics.openPrCount} open · oldest{' '}
                {metrics.oldestOpenWipAgeHours !== null ? `${metrics.oldestOpenWipAgeHours}h` : '—'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Commit Size Mix
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[11px]">
                <Badge variant="outline">XS {metrics.commitSizeDistribution.xs}</Badge>
                <Badge variant="outline">S {metrics.commitSizeDistribution.s}</Badge>
                <Badge variant="outline">M {metrics.commitSizeDistribution.m}</Badge>
                <Badge variant="outline">L {metrics.commitSizeDistribution.l}</Badge>
                <Badge variant="outline">XL {metrics.commitSizeDistribution.xl}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics.commitSizeDistribution.xs +
                  metrics.commitSizeDistribution.s +
                  metrics.commitSizeDistribution.m +
                  metrics.commitSizeDistribution.l +
                  metrics.commitSizeDistribution.xl +
                  metrics.commitSizeDistribution.unknown}{' '}
                commits (90d)
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Magnifier className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search pull requests or repo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5">
          {['', 'open', 'merged', 'closed'].map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                status === s
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-elevated/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton className="h-48" />
      ) : !data?.items.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No pull requests found for this filter.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2">
            {data.items.map((pr) => (
              <Card key={pr.id} className="transition-colors hover:border-primary/40">
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CodePullRequest className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate text-sm font-medium text-foreground">
                        #{pr.prNumber} {pr.title}
                      </span>
                      <Badge
                        variant={
                          pr.status === 'merged'
                            ? 'wrapped'
                            : pr.status === 'open'
                              ? 'productive'
                              : 'neutral'
                        }
                      >
                        {pr.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {pr.repositoryName} · Opened{' '}
                      {new Date(pr.openedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <a
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
                  >
                    GitHub <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>

          <PaginationBar
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            limit={data.limit}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        </>
      )}
    </div>
  );
}
