'use client';

import type { AiSummaryProviderMode, AiSummaryScope } from '@devtrack/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Copy,
  Eye,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function AiSummariesPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [scope, setScope] = useState<AiSummaryScope>('weekly_recap');
  const [days, setDays] = useState<number>(7);
  const [maskRepoNames, setMaskRepoNames] = useState(true);
  const [includeLanguages, setIncludeLanguages] = useState(true);
  const [includeCalendarMetrics, setIncludeCalendarMetrics] = useState(true);
  const [providerMode, setProviderMode] = useState<AiSummaryProviderMode>('local');
  const [reviewed, setReviewed] = useState(false);

  const listQuery = useQuery({
    queryKey: ['ai-summaries'],
    queryFn: () => devtrackService.listAiSummaries(),
    staleTime: 30_000,
  });

  const previewQuery = useQuery({
    queryKey: [
      'ai-summaries-preview',
      scope,
      days,
      maskRepoNames,
      includeLanguages,
      includeCalendarMetrics,
    ],
    queryFn: () =>
      devtrackService.previewAiSummary({
        scope,
        days,
        maskRepoNames,
        includeLanguages,
        includeCalendarMetrics,
      }),
    staleTime: 15_000,
  });

  // Reset confirmation checkbox whenever the exact payload hash changes
  useEffect(() => {
    setReviewed(false);
  }, [previewQuery.data?.payloadHash]);

  const enableOptInMutation = useMutation({
    mutationFn: () => devtrackService.updateSettings({ optInAiSummaries: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['ai-summaries'] });
      void qc.invalidateQueries({ queryKey: ['settings'] });
      toast({ title: t('pages.aiSummaries.optInEnabledToast'), variant: 'success' });
    },
    onError: (err: Error) => toast({ title: err.message, variant: 'error' }),
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      devtrackService.generateAiSummary({
        scope,
        days,
        maskRepoNames,
        includeLanguages,
        includeCalendarMetrics,
        confirmPreviewHash: previewQuery.data?.payloadHash ?? '',
        providerMode,
      }),
    onSuccess: () => {
      setReviewed(false);
      void qc.invalidateQueries({ queryKey: ['ai-summaries'] });
      toast({ title: t('pages.aiSummaries.generatedToast'), variant: 'success' });
    },
    onError: (err: Error) => toast({ title: err.message, variant: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => devtrackService.deleteAiSummary(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['ai-summaries'] });
      toast({ title: t('pages.aiSummaries.deletedToast'), variant: 'info' });
    },
    onError: (err: Error) => toast({ title: err.message, variant: 'error' }),
  });

  const copyMarkdown = async (markdown: string) => {
    try {
      await navigator.clipboard.writeText(markdown);
      toast({ title: t('pages.aiSummaries.copiedToast'), variant: 'success' });
    } catch {
      toast({ title: t('recapsPages.aiSummaries.copyFailed'), variant: 'error' });
    }
  };

  const optInEnabled = listQuery.data?.optInAiSummaries ?? false;
  const providerConfigured = listQuery.data?.providerConfigured ?? false;

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.aiSummaries.kicker')}
        title={t('pages.aiSummaries.title')}
        description={t('pages.aiSummaries.description')}
      />

      {listQuery.isLoading ? (
        <LoadingSkeleton className="h-72" />
      ) : (
        <>
          {!optInEnabled && (
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {t('pages.aiSummaries.optInTitle')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('pages.aiSummaries.optInDesc')}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={enableOptInMutation.isPending}
                    onClick={() => enableOptInMutation.mutate()}
                  >
                    {t('pages.aiSummaries.enableOptIn')}
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/privacy">{t('pages.aiSummaries.privacyCenter')}</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
            <Card className="xl:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Sparkles className="h-4 w-4 text-primary" />
                  {t('pages.aiSummaries.configTitle')}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('pages.aiSummaries.configDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <p className="font-medium text-foreground">{t('pages.aiSummaries.scopeLabel')}</p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        { id: 'weekly_recap', label: t('pages.aiSummaries.scopeWeekly') },
                        { id: 'standup_brief', label: t('pages.aiSummaries.scopeStandup') },
                        { id: 'retro_insights', label: t('pages.aiSummaries.scopeRetro') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScope(opt.id)}
                        className={cn(
                          'cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors',
                          scope === opt.id
                            ? 'border-primary bg-primary/10 text-foreground'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-medium text-foreground">{t('pages.aiSummaries.windowLabel')}</p>
                  <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/30 p-1">
                    {[7, 14, 30].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setDays(w)}
                        className={cn(
                          'flex-1 cursor-pointer rounded-lg px-2.5 py-1.5 font-medium transition-colors',
                          days === w
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {w}d
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-border pt-3">
                  <p className="font-medium text-foreground">
                    {t('pages.aiSummaries.privacyControls')}
                  </p>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={maskRepoNames}
                      onChange={(e) => setMaskRepoNames(e.target.checked)}
                      className="accent-[var(--primary)]"
                    />
                    <span>{t('pages.aiSummaries.maskRepos')}</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeLanguages}
                      onChange={(e) => setIncludeLanguages(e.target.checked)}
                      className="accent-[var(--primary)]"
                    />
                    <span>{t('pages.aiSummaries.includeLanguages')}</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeCalendarMetrics}
                      onChange={(e) => setIncludeCalendarMetrics(e.target.checked)}
                      className="accent-[var(--primary)]"
                    />
                    <span>{t('pages.aiSummaries.includeCalendar')}</span>
                  </label>
                </div>

                <div className="space-y-1.5 border-t border-border pt-3">
                  <p className="font-medium text-foreground">{t('pages.aiSummaries.engineLabel')}</p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setProviderMode('local')}
                      className={cn(
                        'flex-1 cursor-pointer rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                        providerMode === 'local'
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border text-muted-foreground',
                      )}
                    >
                      {t('pages.aiSummaries.engineLocal')}
                    </button>
                    <button
                      type="button"
                      disabled={!providerConfigured}
                      onClick={() => setProviderMode('provider')}
                      className={cn(
                        'flex-1 cursor-pointer rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                        providerMode === 'provider'
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border text-muted-foreground',
                      )}
                    >
                      {providerConfigured
                        ? `${t('pages.aiSummaries.engineProvider')} (${listQuery.data?.providerModel})`
                        : t('pages.aiSummaries.engineProviderUnconfigured')}
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
                  <input
                    type="checkbox"
                    checked={reviewed}
                    disabled={!optInEnabled || !previewQuery.data}
                    onChange={(e) => setReviewed(e.target.checked)}
                    className="mt-0.5 accent-[var(--primary)]"
                  />
                  <span className="text-[11px] text-foreground">
                    {t('pages.aiSummaries.confirmReviewLabel')}
                  </span>
                </label>

                <Button
                  type="button"
                  className="w-full"
                  disabled={
                    !optInEnabled ||
                    !reviewed ||
                    !previewQuery.data?.payloadHash ||
                    generateMutation.isPending
                  }
                  onClick={() => generateMutation.mutate()}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generateMutation.isPending
                    ? t('pages.aiSummaries.generating')
                    : t('pages.aiSummaries.generateButton')}
                </Button>
              </CardContent>
            </Card>

            <Card className="xl:col-span-3">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Eye className="h-4 w-4 text-primary" />
                      {t('pages.aiSummaries.previewTitle')}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {t('pages.aiSummaries.previewDesc')}
                    </CardDescription>
                  </div>
                  {previewQuery.data && (
                    <Badge variant="neutral" className="font-mono text-[10px]">
                      {previewQuery.data.payloadBytes} B · SHA-256:{' '}
                      {previewQuery.data.payloadHash.slice(0, 12)}…
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {previewQuery.isLoading || !previewQuery.data ? (
                  <LoadingSkeleton className="h-48" />
                ) : (
                  <>
                    <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-muted/40 p-3.5 font-mono text-[11px] leading-relaxed text-foreground">
                      {previewQuery.data.payloadJson}
                    </pre>

                    <div className="space-y-2 rounded-xl border border-border bg-card p-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <Lock className="h-3.5 w-3.5 text-[color:var(--success)]" />
                        {t('pages.aiSummaries.neverSentTitle')}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {previewQuery.data.neverIncluded.map((item) => (
                          <Badge key={item} variant="neutral" className="text-[10px]">
                            {item}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">
                {t('pages.aiSummaries.historyTitle')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(listQuery.data?.items ?? []).length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-8 text-center">
                  <CheckCircle2 className="h-7 w-7 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">
                    {t('pages.aiSummaries.emptyHistoryTitle')}
                  </p>
                  <p className="max-w-md text-xs text-muted-foreground">
                    {t('pages.aiSummaries.emptyHistoryDesc')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(listQuery.data?.items ?? []).map((item) => (
                    <div
                      key={item.id}
                      className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="development">{item.scope}</Badge>
                          <Badge variant="neutral">
                            {item.providerMode === 'local'
                              ? t('pages.aiSummaries.engineLocal')
                              : item.modelName}
                          </Badge>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {item.days}d · SHA-256:{item.payloadHash.slice(0, 10)} ·{' '}
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void copyMarkdown(item.summaryMarkdown)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {t('common.copy')}
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={t('common.delete')}
                            disabled={deleteMutation.isPending}
                            onClick={() => deleteMutation.mutate(item.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[color:var(--danger)]" />
                          </Button>
                        </div>
                      </div>
                      <pre className="whitespace-pre-wrap rounded-xl border border-border bg-card p-3.5 font-sans text-xs leading-relaxed text-foreground">
                        {item.summaryMarkdown}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
