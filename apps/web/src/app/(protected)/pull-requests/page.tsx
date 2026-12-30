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
import { LOCALE_METADATA } from '@/i18n/config';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function PullRequestsPage() {
  const { locale, t } = useI18n();
  const bcp47 = LOCALE_METADATA[locale].bcp47;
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
        kicker={t('pages.pullRequests.kicker')}
        title={t('pages.pullRequests.title')}
        badge={
          data ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {t('common.total', { count: data.total })}
            </Badge>
          ) : null
        }
        description={t('pages.pullRequests.description')}
      />

      {metrics ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {t('codePages.pullRequests.metrics.medianCycle')}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                {metrics.medianPrCycleTimeHours !== null
                  ? `${metrics.medianPrCycleTimeHours}h`
                  : '—'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t('codePages.pullRequests.metrics.avgAndMerged', {
                  avg: metrics.avgPrCycleTimeHours !== null ? `${metrics.avgPrCycleTimeHours}h` : '—',
                  count: metrics.mergedPrCount,
                })}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {t('codePages.pullRequests.metrics.mergeRate')}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-primary">
                {metrics.mergeRatePercent !== null ? `${metrics.mergeRatePercent}%` : '—'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t('codePages.pullRequests.metrics.closedUnmerged', {
                  count: metrics.closedUnmergedPrCount,
                })}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {t('codePages.pullRequests.metrics.openWipAge')}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                {metrics.avgOpenWipAgeHours !== null ? `${metrics.avgOpenWipAgeHours}h` : '—'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t('codePages.pullRequests.metrics.openAndOldest', {
                  count: metrics.openPrCount,
                  oldest:
                    metrics.oldestOpenWipAgeHours !== null
                      ? `${metrics.oldestOpenWipAgeHours}h`
                      : '—',
                })}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {t('codePages.pullRequests.metrics.commitSizeMix')}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[11px]">
                <Badge variant="outline">XS {metrics.commitSizeDistribution.xs}</Badge>
                <Badge variant="outline">S {metrics.commitSizeDistribution.s}</Badge>
                <Badge variant="outline">M {metrics.commitSizeDistribution.m}</Badge>
                <Badge variant="outline">L {metrics.commitSizeDistribution.l}</Badge>
                <Badge variant="outline">XL {metrics.commitSizeDistribution.xl}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('codePages.pullRequests.metrics.commits90d', {
                  count:
                    metrics.commitSizeDistribution.xs +
                    metrics.commitSizeDistribution.s +
                    metrics.commitSizeDistribution.m +
                    metrics.commitSizeDistribution.l +
                    metrics.commitSizeDistribution.xl +
                    metrics.commitSizeDistribution.unknown,
                })}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Magnifier className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('codePages.pullRequests.searchPlaceholder')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5">
          {(['', 'open', 'merged', 'closed'] as const).map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                status === s
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-elevated/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              {t(`codePages.status.${s || 'all'}`)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton className="h-48" />
      ) : !data?.items.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {t('codePages.pullRequests.empty')}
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
                        {pr.status === 'open' || pr.status === 'merged' || pr.status === 'closed'
                          ? t(`codePages.status.${pr.status}`)
                          : pr.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('codePages.pullRequests.openedMeta', {
                        repo: pr.repositoryName,
                        date: new Date(pr.openedAt).toLocaleDateString(bcp47),
                      })}
                    </p>
                  </div>
                  <a
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
                  >
                    {t('codePages.common.github')} <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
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
