'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { Pause, Play, Stop, Stopwatch } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Flame, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

const FOCUS_PRESETS = [
  { label: 'Pomodoro', focus: 25, breakMin: 5 },
  { label: 'Deep Work', focus: 50, breakMin: 10 },
  { label: 'Sprint', focus: 90, breakMin: 15 },
];

export default function FocusSessionsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [title, setTitle] = useState('Deep Coding Session');
  const [targetMinutes, setTargetMinutes] = useState(50);
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  const { data: sessions, isLoading } = useQuery({
    queryKey: ['focus-sessions'],
    queryFn: () => devtrackService.listFocusSessions(),
  });

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [running]);

  const startMutation = useMutation({
    mutationFn: () =>
      devtrackService.createFocusSession({ title: title.trim(), targetMinutes, breakMinutes }),
    onSuccess: (created) => {
      setActiveId(created.id);
      setElapsedSeconds(0);
      setRunning(true);
      toast.success('Focus session started', `${targetMinutes}m block for "${title.trim()}".`);
      void queryClient.invalidateQueries({ queryKey: ['focus-sessions'] });
    },
    onError: () => {
      toast.error('Failed to start', 'Could not create focus session.');
    },
  });

  const endMutation = useMutation({
    mutationFn: (status: 'completed' | 'cancelled') =>
      devtrackService.updateFocusSession(activeId!, {
        status,
        actualProductiveSeconds: elapsedSeconds,
      }),
    onSuccess: (_, status) => {
      setRunning(false);
      setActiveId(null);
      setElapsedSeconds(0);
      if (status === 'completed') {
        toast.success('Focus session completed!', 'Great work staying in flow.');
      } else {
        toast.info('Session cancelled', 'Focus timer has been reset.');
      }
      void queryClient.invalidateQueries({ queryKey: ['focus-sessions'] });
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
  const remaining = Math.max(0, totalTargetSec - elapsedSeconds);
  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const progressRatio = Math.min(1, elapsedSeconds / totalTargetSec);
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Focus Sessions"
        description="Structured deep-work blocks with circular live timer — without penalizing legitimate dev tool switching."
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <FocusMetric label="Completed" value={String(stats.completed)} accent="text-primary" />
        <FocusMetric
          label="Total Focus"
          value={formatDurationSeconds(stats.totalSeconds)}
          accent="text-[color:var(--success)]"
        />
        <FocusMetric label="Longest Block" value={formatDurationSeconds(stats.longestSeconds)} />
        <FocusMetric label="Avg. Completion" value={`${stats.avgCompletion}%`} />
      </div>

      {/* Timer Card */}
      <Card className="overflow-hidden border-border/80 bg-card shadow-lg">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Stopwatch className="h-5 w-5 text-primary" />
              Focus Timer
            </CardTitle>
            <CardDescription>
              Pick a preset or configure custom focus &amp; break minutes
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {FOCUS_PRESETS.map((preset) => {
              const active =
                targetMinutes === preset.focus && breakMinutes === preset.breakMin;
              return (
                <button
                  key={preset.label}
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
                  {preset.label} ({preset.focus}/{preset.breakMin})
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
              placeholder="Session task"
              disabled={Boolean(activeId)}
            />
            <Input
              type="number"
              min={5}
              max={180}
              value={targetMinutes}
              onChange={(e) => setTargetMinutes(Math.max(5, Number(e.target.value) || 25))}
              disabled={Boolean(activeId)}
              placeholder="Focus minutes"
            />
            <Input
              type="number"
              min={1}
              max={60}
              value={breakMinutes}
              onChange={(e) => setBreakMinutes(Math.max(1, Number(e.target.value) || 5))}
              disabled={Boolean(activeId)}
              placeholder="Break minutes"
            />
          </div>

          {/* Circular Progress Countdown */}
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
                    In Flow
                  </span>
                ) : null}
                <p className="font-mono text-5xl font-bold tracking-tight text-foreground">
                  {mins}:{secs}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                  {formatDurationSeconds(elapsedSeconds)} elapsed · {breakMinutes}m break
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {!activeId ? (
                <Button
                  type="button"
                  onClick={() => startMutation.mutate()}
                  disabled={!title.trim() || startMutation.isPending}
                  className="px-6 shadow-md shadow-primary/20"
                >
                  <Play className="h-4 w-4" /> Start Focus Session
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRunning((r) => !r)}
                  >
                    {running ? (
                      <>
                        <Pause className="h-4 w-4" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" /> Resume
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    disabled={endMutation.isPending}
                    onClick={() => endMutation.mutate('completed')}
                  >
                    <Stop className="h-4 w-4" /> Complete Session
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={endMutation.isPending}
                    onClick={() => endMutation.mutate('cancelled')}
                    className="text-muted-foreground hover:text-[color:var(--danger)]"
                  >
                    <RotateCcw className="h-4 w-4" /> Cancel
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Previous Focus Sessions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Previous Focus Sessions</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/50 text-xs">
          {isLoading ? (
            <LoadingSkeleton className="h-24" />
          ) : (sessions ?? []).length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              No focus sessions recorded yet. Start your first deep-work block above.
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
                    {new Date(s.startedAt).toLocaleString()} · Target {s.targetMinutes}m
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
