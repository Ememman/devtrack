'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Clock,
  Layers,
  Link2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type ChangeEvent } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

function formatHours(minutes: number): string {
  const h = minutes / 60;
  return `${h.toFixed(1)}h`;
}

export default function CalendarPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [days, setDays] = useState<number>(14);
  const [mode, setMode] = useState<'url' | 'upload'>('url');
  const [name, setName] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [icsContent, setIcsContent] = useState('');
  const [storeTitles, setStoreTitles] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['calendar-summary', days],
    queryFn: () => devtrackService.getCalendarSummary(days),
    staleTime: 60_000,
  });

  const enableOptInMutation = useMutation({
    mutationFn: () => devtrackService.updateSettings({ optInCalendarSync: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['calendar-summary'] });
      void qc.invalidateQueries({ queryKey: ['settings'] });
      toast({ title: t('pages.calendar.optInEnabledToast'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: err.message, variant: 'error' });
    },
  });

  const addUrlMutation = useMutation({
    mutationFn: () =>
      devtrackService.addCalendarUrlSource({
        name: name.trim(),
        feedUrl: feedUrl.trim(),
        storeTitles,
      }),
    onSuccess: (res) => {
      setName('');
      setFeedUrl('');
      void qc.invalidateQueries({ queryKey: ['calendar-summary'] });
      toast({
        title: t('pages.calendar.connectedToast'),
        description: `${res.importedCount} ${t('pages.calendar.eventsImported')}`,
        variant: 'success',
      });
    },
    onError: (err: Error) => {
      toast({ title: err.message, variant: 'error' });
    },
  });

  const importIcsMutation = useMutation({
    mutationFn: () =>
      devtrackService.importCalendarIcs({
        name: name.trim(),
        icsContent,
        storeTitles,
      }),
    onSuccess: (res) => {
      setName('');
      setIcsContent('');
      void qc.invalidateQueries({ queryKey: ['calendar-summary'] });
      toast({
        title: t('pages.calendar.connectedToast'),
        description: `${res.importedCount} ${t('pages.calendar.eventsImported')}`,
        variant: 'success',
      });
    },
    onError: (err: Error) => {
      toast({ title: err.message, variant: 'error' });
    },
  });

  const syncMutation = useMutation({
    mutationFn: (id: string) => devtrackService.syncCalendarSource(id),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['calendar-summary'] });
      toast({
        title: t('pages.calendar.syncedToast'),
        description: `${res.importedCount} ${t('pages.calendar.eventsImported')}`,
        variant: 'success',
      });
    },
    onError: (err: Error) => {
      toast({ title: err.message, variant: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => devtrackService.deleteCalendarSource(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['calendar-summary'] });
      toast({ title: t('pages.calendar.removedToast'), variant: 'info' });
    },
    onError: (err: Error) => {
      toast({ title: err.message, variant: 'error' });
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!name.trim()) {
      setName(file.name.replace(/\.ics$/i, '').slice(0, 80));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIcsContent(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.calendar.kicker')}
        title={t('pages.calendar.title')}
        description={t('pages.calendar.description')}
        actions={
          <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 text-xs">
            {[7, 14, 30].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setDays(w)}
                className={cn(
                  'cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                  days === w
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {w}d
              </button>
            ))}
          </div>
        }
      />

      {isLoading || !data ? (
        <LoadingSkeleton className="h-72" />
      ) : (
        <>
          {!data.optInCalendarSync && (
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {t('pages.calendar.optInTitle')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('pages.calendar.optInDesc')}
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
                    {t('pages.calendar.enableOptIn')}
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/privacy">{t('pages.calendar.privacyCenter')}</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" />
                  {t('pages.calendar.meetingTime')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {formatHours(data.totalMeetingMinutes)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {data.totalMeetingCount} {t('pages.calendar.meetingsLabel')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-[color:var(--success)]" />
                  {t('pages.calendar.deepWorkBlocks')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {data.deepWorkBlockCount}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatHours(data.totalDeepWorkMinutes)} {t('pages.calendar.deepWorkHint')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Layers className="h-3.5 w-3.5 text-[color:var(--warning)]" />
                  {t('pages.calendar.meetingShare')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {data.meetingSharePercent}%
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('pages.calendar.fragmentationLabel')}: {data.fragmentationPercent}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  {t('pages.calendar.trackedFocus')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="font-mono text-2xl font-bold text-foreground">
                  {formatHours(data.trackedProductiveMinutes)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('pages.calendar.trackedFocusHint')}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
            <Card className="xl:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-foreground">
                  {t('pages.calendar.connectTitle')}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('pages.calendar.connectDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-1.5 rounded-xl border border-border bg-muted/30 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('url')}
                    className={cn(
                      'flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                      mode === 'url'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {t('pages.calendar.tabUrl')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('upload')}
                    className={cn(
                      'flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                      mode === 'upload'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {t('pages.calendar.tabUpload')}
                  </button>
                </div>

                <div className="space-y-3">
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('pages.calendar.namePlaceholder')}
                    disabled={!data.optInCalendarSync}
                  />

                  {mode === 'url' ? (
                    <Input
                      value={feedUrl}
                      onChange={(e) => setFeedUrl(e.target.value)}
                      placeholder={t('pages.calendar.urlPlaceholder')}
                      disabled={!data.optInCalendarSync}
                    />
                  ) : (
                    <div className="space-y-2">
                      <input
                        type="file"
                        accept=".ics,text/calendar"
                        disabled={!data.optInCalendarSync}
                        onChange={handleFileChange}
                        className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted"
                      />
                      <textarea
                        value={icsContent}
                        onChange={(e) => setIcsContent(e.target.value)}
                        rows={3}
                        placeholder={t('pages.calendar.icsPastePlaceholder')}
                        disabled={!data.optInCalendarSync}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  )}

                  <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-border bg-muted/20 p-2.5 text-xs">
                    <input
                      type="checkbox"
                      checked={!storeTitles}
                      onChange={(e) => setStoreTitles(!e.target.checked)}
                      className="mt-0.5 accent-[var(--primary)]"
                    />
                    <span className="space-y-0.5">
                      <span className="flex items-center gap-1 font-medium text-foreground">
                        <Lock className="h-3 w-3 text-primary" />
                        {t('pages.calendar.stripTitlesLabel')}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {t('pages.calendar.stripTitlesHint')}
                      </span>
                    </span>
                  </label>

                  {mode === 'url' ? (
                    <Button
                      type="button"
                      className="w-full"
                      disabled={
                        !data.optInCalendarSync ||
                        !name.trim() ||
                        !feedUrl.trim() ||
                        addUrlMutation.isPending
                      }
                      onClick={() => addUrlMutation.mutate()}
                    >
                      {addUrlMutation.isPending
                        ? t('common.saving')
                        : t('pages.calendar.connectButton')}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="w-full"
                      disabled={
                        !data.optInCalendarSync ||
                        !name.trim() ||
                        !icsContent.trim() ||
                        importIcsMutation.isPending
                      }
                      onClick={() => importIcsMutation.mutate()}
                    >
                      {importIcsMutation.isPending
                        ? t('common.saving')
                        : t('pages.calendar.importButton')}
                    </Button>
                  )}
                </div>

                {data.sources.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-semibold text-foreground">
                      {t('pages.calendar.connectedSources')}
                    </p>
                    <div className="space-y-2">
                      {data.sources.map((src) => (
                        <div
                          key={src.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{src.name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {src.eventCount} {t('pages.calendar.eventsLabel')} ·{' '}
                              {src.storeTitles
                                ? t('pages.calendar.titlesIncluded')
                                : t('pages.calendar.busyOnly')}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {src.provider === 'ics_url' && (
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={t('common.sync')}
                                disabled={syncMutation.isPending}
                                onClick={() => syncMutation.mutate(src.id)}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={t('common.delete')}
                              disabled={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate(src.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[color:var(--danger)]" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="xl:col-span-3">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-foreground">
                  {t('pages.calendar.dailyBreakdownTitle')}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('pages.calendar.dailyBreakdownDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">{t('pages.calendar.colDate')}</th>
                        <th className="px-3 py-2.5 text-right font-medium">
                          {t('pages.calendar.colMeetings')}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                          {t('pages.calendar.colDeepWork')}
                        </th>
                        <th className="px-4 py-2.5 text-right font-medium">
                          {t('pages.calendar.colTrackedFocus')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.daily.map((day) => {
                        const meetingBarPct = Math.min(100, Math.round((day.meetingMinutes / 480) * 100));
                        const focusBarPct = Math.min(100, Math.round((day.productiveMinutes / 480) * 100));
                        return (
                          <tr key={day.date} className="hover:bg-muted/30">
                            <td className="px-4 py-2.5">
                              <div className="font-mono text-foreground">{day.date}</div>
                              <div className="mt-1 flex h-1.5 w-32 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="bg-[color:var(--warning)]"
                                  style={{ width: `${meetingBarPct}%` }}
                                />
                                <div
                                  className="bg-primary"
                                  style={{ width: `${focusBarPct}%` }}
                                />
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-foreground">
                              {formatHours(day.meetingMinutes)}{' '}
                              <span className="text-[10px] text-muted-foreground">
                                ({day.meetingCount})
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[color:var(--success)]">
                              {day.deepWorkBlocks} ({formatHours(day.deepWorkMinutes)})
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-primary">
                              {formatHours(day.productiveMinutes)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {data.recentEvents.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-foreground">
                  {t('pages.calendar.recentBlocks')}
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                {data.recentEvents.slice(0, 12).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant={ev.isMeeting ? 'development' : 'neutral'}>
                        {ev.isAllDay
                          ? t('pages.calendar.allDayBadge')
                          : t('pages.calendar.meetingBadge')}
                      </Badge>
                      <span className="font-medium text-foreground">
                        {ev.title ?? t('pages.calendar.redactedBlockTitle')}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {new Date(ev.startedAt).toLocaleString()} · {ev.durationMinutes}m
                    </span>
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
