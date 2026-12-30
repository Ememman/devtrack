'use client';

import type { AttentionCategory } from '@devtrack/shared-types';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitPullRequest,
  Inbox,
} from 'lucide-react';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function AttentionInboxPage() {
  const { t } = useI18n();
  const [category, setCategory] = useState<'all' | AttentionCategory>('all');
  const [staleDays, setStaleDays] = useState<number>(5);

  const { data, isLoading } = useQuery({
    queryKey: ['attention-inbox', staleDays],
    queryFn: () => devtrackService.getAttentionInbox(staleDays),
    staleTime: 60_000,
  });

  const filtered = (data?.items ?? []).filter((item) =>
    category === 'all' ? true : item.category === category,
  );

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.inbox.kicker')}
        title={t('pages.inbox.title')}
        description={t('pages.inbox.description')}
        actions={
          <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card p-1 text-xs">
            <span className="px-2 text-[11px] text-muted-foreground">
              {t('pages.inbox.staleThreshold')}:
            </span>
            {[3, 5, 7, 14].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setStaleDays(d)}
                className={cn(
                  'cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                  staleDays === d
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t('codePages.inbox.daysShort', { count: d })}
              </button>
            ))}
          </div>
        }
      />

      {isLoading || !data ? (
        <LoadingSkeleton className="h-64" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="border-[color:var(--danger)]/35">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 text-[color:var(--danger)]" />
                  {t('pages.inbox.failingCi')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-foreground">{data.counts.failingCi}</p>
              </CardContent>
            </Card>

            <Card className="border-primary/35">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <GitPullRequest className="h-3.5 w-3.5 text-primary" />
                  {t('pages.inbox.reviewsNeeded')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-foreground">{data.counts.reviewNeeded}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-[color:var(--warning)]" />
                  {t('pages.inbox.stalePrs')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-foreground">{data.counts.stalePr}</p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `${t('pages.inbox.filterAll')} (${data.totalCount})` },
                { id: 'failing_ci', label: `${t('pages.inbox.failingCi')} (${data.counts.failingCi})` },
                { id: 'review_needed', label: `${t('pages.inbox.reviewsNeeded')} (${data.counts.reviewNeeded})` },
                { id: 'stale_pr', label: `${t('pages.inbox.stalePrs')} (${data.counts.stalePr})` },
              ] as const
            ).map((pill) => (
              <Button
                key={pill.id}
                type="button"
                size="sm"
                variant={category === pill.id ? 'default' : 'outline'}
                onClick={() => setCategory(pill.id)}
              >
                {pill.label}
              </Button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center gap-2 p-10 text-center">
                <CheckCircle2 className="h-8 w-8 text-[color:var(--success)]" />
                <p className="text-sm font-semibold text-foreground">{t('pages.inbox.allClearTitle')}</p>
                <p className="max-w-md text-xs text-muted-foreground">{t('pages.inbox.allClearDesc')}</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="divide-y divide-border p-0">
                {filtered.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            item.severity === 'critical'
                              ? 'distracting'
                              : item.severity === 'high'
                                ? 'development'
                                : 'neutral'
                          }
                        >
                          {item.category === 'failing_ci'
                            ? t('pages.inbox.failingCi')
                            : item.category === 'review_needed'
                              ? t('pages.inbox.reviewsNeeded')
                              : t('pages.inbox.stalePrs')}
                        </Badge>
                        <span className="font-mono text-xs text-muted-foreground">
                          {item.repositoryName} #{item.prNumber}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          · {t('codePages.inbox.daysShort', { count: item.ageDays })}
                        </span>
                      </div>
                      <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.reason}</p>
                    </div>

                    <Button asChild size="sm" variant="outline" className="shrink-0">
                      <a href={item.url} target="_blank" rel="noreferrer">
                        <Inbox className="h-3.5 w-3.5" />
                        {t('pages.inbox.openPr')}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
