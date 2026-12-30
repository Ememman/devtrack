'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { Pause, Play, Stop, Stopwatch } from '@gravity-ui/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { BookOpen, Flame, PictureInPicture2, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfettiBurst } from '@/components/ui/craft-transitions';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useFocusTimer } from '@/providers/focus-timer-provider';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

const FOCUS_PRESETS = [
  { labelKey: 'journeyPages.focusSessions.presetPomodoro', focus: 25, breakMin: 5 },
  { labelKey: 'journeyPages.focusSessions.presetDeepWork', focus: 50, breakMin: 10 },
  { labelKey: 'journeyPages.focusSessions.presetSprint', focus: 90, breakMin: 15 },
];

export default function FocusSessionsPage() {
  const { t } = useI18n();
  const {
    activeId,
    title,
    targetMinutes,
    breakMinutes,
    elapsedSeconds,
    remainingSeconds,
    running,
    isStarting,
    isEnding,
    isPipSupported,
    isPipOpen,
    setTitle,
    setTargetMinutes,
    setBreakMinutes,
    startSession,
    toggleRunning,
    completeSession,
    cancelSession,
    openPipOverlay,
    closePipOverlay,
  } = useFocusTimer();

  const { data: sessions, isLoading } = useQuery({
    queryKey: ['focus-sessions'],
    queryFn: () => devtrackService.listFocusSessions(),
  });

  const [eodNote, setEodNote] = useState('');
  const [eodTomorrow, setEodTomorrow] = useState('');
  const [eodSaved, setEodSaved] = useState(false);
  const [confettiTrigger, setConfettiTrigger] = useState(0);

  const saveEodReflection = useMutation({
    mutationFn: () =>
      devtrackService.createJournal({
        title: t('journeyPages.focusSessions.eodJournalTitle', {
          date: new Date().toLocaleDateString(),
        }),
        description: eodNote.trim(),
        category: 'reflection',
        date: new Date().toISOString(),
        tomorrowsGoals: eodTomorrow.trim() || undefined,
      }),
    onSuccess: () => {
      setEodNote('');
      setEodTomorrow('');
      setEodSaved(true);
      setConfettiTrigger((c) => c + 1);
    },
  });

  const stats = useMemo(() => {
    const list = sessions ?? [];
    const completed = list.filter((s) => s.status === 'completed').length;
    const totalSeconds = list.reduce((sum, s) => sum + s.actualProductiveSeconds, 0);
    const longestSeconds = list.reduce(
      (max, s) => Math.max(max, s.actualProductiveSeconds),
      0,
    );
    const avgCompletion =
      list.length > 0
        ? Math.round(list.reduce((sum, s) => sum + s.completionPercentage, 0) / list.length)
        : 0;
    return { completed, totalSeconds, longestSeconds, avgCompletion };
  }, [sessions]);

  const totalTargetSec = Math.max(1, targetMinutes * 60);
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const progressRatio = Math.min(1, elapsedSeconds / totalTargetSec);
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  return (
    <div className="w-full space-y-6">
      <ConfettiBurst trigger={confettiTrigger} />
      <PageHeader
        kicker={t('pages.focusSessions.kicker')}
        title={t('pages.focusSessions.title')}
        description={t('pages.focusSessions.description')}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <FocusMetric
          label={t('journeyPages.focusSessions.metricCompleted')}
          value={String(stats.completed)}
          accent="text-primary"
        />
        <FocusMetric
          label={t('journeyPages.focusSessions.metricTotalFocus')}
          value={formatDurationSeconds(stats.totalSeconds)}
          accent="text-[color:var(--success)]"
        />
        <FocusMetric
          label={t('journeyPages.focusSessions.metricLongestBlock')}
          value={formatDurationSeconds(stats.longestSeconds)}
        />
        <FocusMetric
          label={t('journeyPages.focusSessions.metricAvgCompletion')}
          value={`${stats.avgCompletion}%`}
        />
      </div>

      <Card className="overflow-hidden border-border/80 bg-card shadow-lg">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Stopwatch className="h-5 w-5 text-primary" />
              {t('journeyPages.focusSessions.timerTitle')}
            </CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {FOCUS_PRESETS.map((preset) => {
              const active =
                targetMinutes === preset.focus && breakMinutes === preset.breakMin;
              return (
                <button
                  key={preset.labelKey}
                  type="button"
                  disabled={Boolean(activeId)}
                  onClick={() => {
                    setTargetMinutes(preset.focus);
                    setBreakMinutes(preset.breakMin);
                  }}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50',
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-elevated/60 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {t(preset.labelKey)} ({preset.focus}/{preset.breakMin})
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('journeyPages.focusSessions.taskPlaceholder')}
              disabled={Boolean(activeId)}
            />
            <Input
              type="number"
              min={5}
              max={180}
              value={targetMinutes}
              onChange={(e) => setTargetMinutes(Math.max(5, Number(e.target.value) || 25))}
              disabled={Boolean(activeId)}
              placeholder={t('journeyPages.focusSessions.focusMinutesPlaceholder')}
            />
            <Input
              type="number"
              min={1}
              max={60}
              value={breakMinutes}
              onChange={(e) => setBreakMinutes(Math.max(1, Number(e.target.value) || 5))}
              disabled={Boolean(activeId)}
              placeholder={t('journeyPages.focusSessions.breakMinutesPlaceholder')}
            />
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-elevated/35 py-8">
            <div className="relative flex h-56 w-56 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 210 210">
                <circle
                  cx="105"
                  cy="105"
                  r={radius}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="105"
                  cy="105"
                  r={radius}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                {running ? (
                  <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                    <Flame className="h-3 w-3 animate-pulse" />
                    {t('journeyPages.focusSessions.inFlow')}
                  </span>
                ) : null}
                <p className="font-mono text-5xl font-bold tracking-tight text-foreground">
                  {mins}:{secs}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                  {t('journeyPages.focusSessions.elapsedBreak', {
                    elapsed: formatDurationSeconds(elapsedSeconds),
                    breakMin: breakMinutes,
                  })}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {!activeId ? (
                <Button
                  type="button"
                  onClick={startSession}
                  disabled={!title.trim() || isStarting}
                  className="px-6 shadow-md shadow-primary/20"
                >
                  <Play className="h-4 w-4" /> {t('journeyPages.focusSessions.startSession')}
                </Button>
              ) : (
                <>
                  <Button type="button" variant="outline" onClick={toggleRunning}>
                    {running ? (
                      <>
                        <Pause className="h-4 w-4" /> {t('journeyPages.focusSessions.pause')}
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" /> {t('journeyPages.focusSessions.resume')}
                      </>
                    )}
                  </Button>
                  {isPipSupported ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => (isPipOpen ? closePipOverlay() : void openPipOverlay())}
                    >
                      <PictureInPicture2 className="h-4 w-4 text-primary" />
                      {isPipOpen
                        ? t('journeyPages.focusSessions.closePopOut')
                        : t('journeyPages.focusSessions.popOutOverApps')}
                    </Button>
                  ) : null}
                  <Button type="button" disabled={isEnding} onClick={completeSession}>
                    <Stop className="h-4 w-4" /> {t('journeyPages.focusSessions.completeSession')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isEnding}
                    onClick={cancelSession}
                    className="text-muted-foreground hover:text-[color:var(--danger)]"
                  >
                    <RotateCcw className="h-4 w-4" /> {t('common.cancel')}
                  </Button>
                </>
              )}
            </div>

            {activeId ? (
              <p className="mt-3 px-4 text-center text-[11px] text-muted-foreground">
                {t('journeyPages.focusSessions.floatingHintPrefix')}{' '}
                <strong className="text-foreground">
                  {t('journeyPages.focusSessions.popOutOverApps')}
                </strong>{' '}
                {t('journeyPages.focusSessions.floatingHintSuffix')}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            {t('journeyPages.focusSessions.previousTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/50 text-xs">
          {isLoading ? (
            <LoadingSkeleton className="h-24" />
          ) : (sessions ?? []).length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              {t('journeyPages.focusSessions.emptyPrevious')}
            </p>
          ) : (
            (sessions ?? []).map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{s.title}</p>
                  <p className="text-muted-foreground">
                    {t('journeyPages.focusSessions.sessionMeta', {
                      startedAt: new Date(s.startedAt).toLocaleString(),
                      targetMinutes: s.targetMinutes,
                    })}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="font-mono text-foreground">
                    {formatDurationSeconds(s.actualProductiveSeconds)}
                  </span>
                  <Badge variant={s.status === 'completed' ? 'productive' : 'idle'}>
                    {s.status} ({s.completionPercentage}%)
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpen className="h-4 w-4 text-primary" />
            {t('journeyPages.focusSessions.eodPromptTitle')}
          </CardTitle>
          <CardDescription className="text-xs">
            {t('journeyPages.focusSessions.eodPromptDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            value={eodNote}
            onChange={(e) => {
              setEodNote(e.target.value);
              setEodSaved(false);
            }}
            placeholder={t('journeyPages.focusSessions.eodNotePlaceholder')}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={eodTomorrow}
              onChange={(e) => setEodTomorrow(e.target.value)}
              placeholder={t('journeyPages.focusSessions.eodTomorrowPlaceholder')}
              className="sm:flex-1"
            />
            <Button
              type="button"
              size="sm"
              disabled={!eodNote.trim() || saveEodReflection.isPending}
              onClick={() => saveEodReflection.mutate()}
            >
              {saveEodReflection.isPending
                ? t('common.saving')
                : t('journeyPages.focusSessions.logToJournal')}
            </Button>
          </div>
          {eodSaved && (
            <p className="text-xs text-[color:var(--success)]">
              {t('journeyPages.focusSessions.eodSaved')}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FocusMetric({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className={cn('mt-1 text-2xl font-bold text-foreground', accent)}>{value}</p>
      </CardContent>
    </Card>
  );
}
