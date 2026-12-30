'use client';

import {
  ArrowUpRightFromSquare,
  CodeCommitHorizontal,
  Magnifier,
} from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';

const CommitsBarChart = dynamic(
  () => import('@/components/shared/charts-lazy').then((m) => m.CommitsBarChart),
  { ssr: false, loading: () => <LoadingSkeleton className="h-full w-full" /> },
);
import { PaginationBar } from '@/components/shared/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LOCALE_METADATA } from '@/i18n/config';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function CommitsPage() {
  const { locale, t } = useI18n();
  const bcp47 = LOCALE_METADATA[locale].bcp47;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const { data, isLoading } = useQuery({
    queryKey: ['commits', search, page, limit],
    queryFn: () =>
      devtrackService.listCommits({
        search: search || undefined,
        page,
        limit,
      }),
  });

  const { data: ghSummary } = useQuery({
    queryKey: ['activities', 'summary'],
    queryFn: () => devtrackService.getActivitiesSummary(),
  });

  const frequencyData = useMemo(() => {
    const heatmap = ghSummary?.heatmap ?? {};
    const today = new Date();
    const out: Array<{ day: string; commits: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      out.push({
        day: d.toLocaleDateString(bcp47, { month: 'short', day: 'numeric' }),
        commits: heatmap[key] ?? 0,
      });
    }
    return out;
  }, [ghSummary, bcp47]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.commits.kicker')}
        title={t('pages.commits.title')}
        badge={
          data ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {t('common.total', { count: data.total })}
            </Badge>
          ) : null
        }
        description={t('pages.commits.description')}
      />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t('codePages.commits.velocityTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="h-44">
          <CommitsBarChart
            data={frequencyData.map((d) => ({ date: d.day, count: d.commits }))}
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Magnifier className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('codePages.commits.searchPlaceholder')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        {data ? (
          <span className="font-mono text-xs text-muted-foreground">
            {t('codePages.commits.showingCount', { shown: data.items.length, total: data.total })}
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <LoadingSkeleton className="h-48" />
      ) : !data?.items.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {t('codePages.commits.empty')}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2">
            {data.items.map((c) => (
              <Card key={c.id} className="transition-colors hover:border-primary/40">
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <CodeCommitHorizontal className="h-4 w-4 shrink-0 text-primary" />
                      <p className="truncate text-sm font-medium text-foreground">
                        {c.message}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="outline">{c.repositoryName}</Badge>
                      <span className="font-mono">{c.sha.slice(0, 7)}</span>
                      <span>{new Date(c.committedAt).toLocaleString(bcp47)}</span>
                    </div>
                  </div>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
                  >
                    {t('codePages.commits.view')} <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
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
