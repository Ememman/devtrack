'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { ArrowsRotateRight, ArrowUpRightFromSquare, Magnifier } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { DatePicker } from '@/components/shared/date-picker';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { PaginationBar } from '@/components/shared/pagination-bar';
import { TimeSegmentsEditor } from '@/components/shared/time-segments-editor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DissolveClearInput,
  TextStateSwap,
} from '@/components/ui/craft-transitions';
import { useGitHubSync } from '@/hooks/use-github-sync';
import { LOCALE_METADATA } from '@/i18n/config';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

const SOURCES = ['', 'github', 'desktop', 'browser', 'journal', 'focus'] as const;

export default function ActivityPage() {
  const { locale, t } = useI18n();
  const { isSyncing, requestSync } = useGitHubSync();
  const [date, setDate] = useState('');
  const [source, setSource] = useState<string>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const d = params.get('date');
    const s = params.get('source');
    const q = params.get('search');
    const p = Number(params.get('page'));
    if (d) setDate(d);
    if (s) setSource(s);
    if (q) setSearch(q);
    if (Number.isFinite(p) && p > 1) setPage(p);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (source) params.set('source', source);
    if (search) params.set('search', search);
    if (page > 1) params.set('page', String(page));
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [date, source, search, page]);

  const { data, isLoading } = useQuery({
    queryKey: ['timeline', date, source, search, page, limit],
    queryFn: () =>
      devtrackService.getTimeline({
        date: date || undefined,
        source: source || undefined,
        search: search || undefined,
        page,
        limit,
      }),
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.activity.kicker')}
        title={t('pages.activity.title')}
        description={t('pages.activity.description')}
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={requestSync}
            aria-disabled={isSyncing}
            title={isSyncing ? t('activityPage.syncInProgress') : t('activityPage.syncGithub')}
            className={isSyncing ? 'cursor-not-allowed opacity-60' : undefined}
          >
            <ArrowsRotateRight
              className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
            />
            <TextStateSwap stateKey={isSyncing ? 'syncing' : 'idle'}>
              {isSyncing ? t('activityPage.syncingGithub') : t('activityPage.syncGithub')}
            </TextStateSwap>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="w-full sm:min-w-56 sm:max-w-xs sm:flex-1">
          <DissolveClearInput
            placeholder={t('activityPage.searchPlaceholder')}
            value={search}
            leadingIcon={<Magnifier className="h-3.5 w-3.5" />}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
          />
        </div>

        <DatePicker
          value={date}
          onChange={(val) => {
            setDate(val);
            setPage(1);
          }}
        />

        <div className="flex flex-wrap gap-1.5">
          {SOURCES.map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => {
                setSource(s);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                source === s
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {t(`activityPage.sources.${s || 'all'}`)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <LoadingSkeleton className="h-16" />
          <LoadingSkeleton className="h-16" />
          <LoadingSkeleton className="h-16" />
        </div>
      ) : !data?.items.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {t('activityPage.empty')}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2.5">
            {data.items.map((ev) => (
              <Card key={ev.id} className="transition-colors hover:border-primary/40">
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        {new Date(ev.occurredAt).toLocaleString(LOCALE_METADATA[locale].bcp47)}
                      </span>
                      <Badge
                        variant={
                          ev.category === 'productive'
                            ? 'productive'
                            : ev.category === 'distracting'
                              ? 'distracting'
                              : ev.category === 'idle'
                                ? 'idle'
                                : ev.source === 'github'
                                  ? 'development'
                                  : 'neutral'
                        }
                      >
                        {ev.source} · {ev.category ?? ev.type}
                      </Badge>
                    </div>
                    <p className="truncate text-sm font-medium text-foreground">
                      {ev.title}
                    </p>
                    {ev.subtitle ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {ev.subtitle}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {ev.durationSeconds ? (
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatDurationSeconds(ev.durationSeconds)}
                      </span>
                    ) : null}
                    {ev.url ? (
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        {t('activityPage.view')} <ArrowUpRightFromSquare className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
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

      <TimeSegmentsEditor date={date || undefined} />
    </div>
  );
}
