'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pause, Play, Stop, Stopwatch } from '@gravity-ui/icons';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function FocusSessionsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('Deep Coding Session');
  const [targetMinutes, setTargetMinutes] = useState(50);
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  const { data: sessions } = useQuery({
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
      devtrackService.createFocusSession({ title, targetMinutes, breakMinutes }),
    onSuccess: (created) => {
      setActiveId(created.id);
      setElapsedSeconds(0);
      setRunning(true);
      void queryClient.invalidateQueries({ queryKey: ['focus-sessions'] });
    },
  });

  const endMutation = useMutation({
    mutationFn: (status: 'completed' | 'cancelled') =>
      devtrackService.updateFocusSession(activeId!, {
        status,
        actualProductiveSeconds: elapsedSeconds,
      }),
    onSuccess: () => {
      setRunning(false);
      setActiveId(null);
      setElapsedSeconds(0);
      void queryClient.invalidateQueries({ queryKey: ['focus-sessions'] });
    },
  });

  const remaining = Math.max(0, targetMinutes * 60 - elapsedSeconds);
  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Focus Sessions"
        description="Default 50-minute focus / 10-minute break sessions without penalizing legitimate dev tool switching."
      />

      <Card className="border-border/70 bg-card/90">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stopwatch className="h-5 w-5 text-primary" />
            Focus Timer
          </CardTitle>
          <CardDescription>Configure your target duration and start a focus block</CardDescription>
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
              onChange={(e) => setTargetMinutes(Number(e.target.value))}
              disabled={Boolean(activeId)}
              placeholder="Focus minutes"
            />
            <Input
              type="number"
              min={1}
              max={60}
              value={breakMinutes}
              onChange={(e) => setBreakMinutes(Number(e.target.value))}
              disabled={Boolean(activeId)}
              placeholder="Break minutes"
            />
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-background/70 py-10">
            <p className="font-mono text-6xl font-bold tracking-tight text-foreground">
              {mins}:{secs}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Elapsed: {formatDurationSeconds(elapsedSeconds)} · Break: {breakMinutes}m
            </p>
            <div className="mt-6 flex gap-3">
              {!activeId ? (
                <Button
                  type="button"
                  onClick={() => startMutation.mutate()}
                  disabled={!title.trim() || startMutation.isPending}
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
                    onClick={() => endMutation.mutate('completed')}
                  >
                    <Stop className="h-4 w-4" /> Complete Session
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Previous Focus Sessions</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/50 text-xs">
          {(sessions ?? []).length === 0 ? (
            <p className="py-4 text-muted-foreground">No focus sessions recorded yet.</p>
          ) : (
            (sessions ?? []).map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{s.title}</p>
                  <p className="text-muted-foreground">
                    {new Date(s.startedAt).toLocaleString()} · Target {s.targetMinutes}m
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono">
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
