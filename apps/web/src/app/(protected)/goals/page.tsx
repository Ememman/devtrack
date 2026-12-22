'use client';

import { Plus, TargetDart, TrashBin } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CheckCircle2, Minus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function GoalsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'manual' | 'auto_github'>('manual');
  const [metricKey, setMetricKey] = useState('commits');
  const [targetValue, setTargetValue] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');

  const { data: goals, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => devtrackService.listGoals(),
  });

  const createGoal = useMutation({
    mutationFn: () =>
      devtrackService.createGoal({
        title: title.trim(),
        type,
        metricKey: type === 'auto_github' ? metricKey : undefined,
        targetValue: Math.max(1, targetValue),
        unit: type === 'auto_github' ? metricKey.replace('_', ' ') : 'steps',
      }),
    onSuccess: () => {
      setTitle('');
      toast.success('Goal created', 'Added to your developer milestones.');
      void queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
    onError: () => {
      toast.error('Failed to create goal', 'Please check your input and try again.');
    },
  });

  const updateProgress = useMutation({
    mutationFn: ({ id, currentValue }: { id: string; currentValue: number }) =>
      devtrackService.updateGoal(id, { currentValue: Math.max(0, currentValue) }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  const deleteGoal = useMutation({
    mutationFn: (id: string) => devtrackService.deleteGoal(id),
    onSuccess: () => {
      toast.info('Goal removed');
      void queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });

  const summary = useMemo(() => {
    const list = goals ?? [];
    const total = list.length;
    const completed = list.filter((g) => g.status === 'completed').length;
    const active = total - completed;
    const avgPct =
      total > 0
        ? Math.round(
            list.reduce(
              (sum, g) => sum + Math.min(100, (g.currentValue / Math.max(1, g.targetValue)) * 100),
              0,
            ) / total,
          )
        : 0;
    return { total, completed, active, avgPct };
  }, [goals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (goals ?? []).filter((g) => {
      if (statusFilter === 'completed' && g.status !== 'completed') return false;
      if (statusFilter === 'active' && g.status === 'completed') return false;
      if (!q) return true;
      return g.title.toLowerCase().includes(q) || g.unit.toLowerCase().includes(q);
    });
  }, [goals, search, statusFilter]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker="Journey"
        title="Developer Goals"
        backLink={{ href: '/dashboard', label: 'Back to Dashboard' }}
        quickLinks={[
          { href: '/achievements', label: 'Achievements' },
          { href: '/projects', label: 'Projects' },
        ]}
        badge={
          <Badge variant="outline" className="font-mono text-[11px]">
            {summary.completed} / {summary.total} completed
          </Badge>
        }
        description="GitHub-backed & manual engineering milestones."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricBox label="Total Goals" value={String(summary.total)} />
        <MetricBox label="In Progress" value={String(summary.active)} accent="text-primary" />
        <MetricBox
          label="Completed"
          value={String(summary.completed)}
          accent="text-[color:var(--success)]"
        />
        <MetricBox label="Avg. Completion" value={`${summary.avgPct}%`} />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <TargetDart className="h-4 w-4 text-primary" />
            Create New Goal
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <Input
            placeholder="e.g., Merge 10 pull requests or Ship DevTrack v1"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && title.trim() && !createGoal.isPending) {
                createGoal.mutate();
              }
            }}
            className="sm:col-span-2 lg:col-span-4"
          />
          <AnimatedSelect
            value={type}
            onChange={(val) => setType(val as 'manual' | 'auto_github')}
            options={[
              { value: 'manual', label: 'Manual Goal' },
              { value: 'auto_github', label: 'Auto GitHub Metric' },
            ]}
            className="w-full lg:col-span-3"
            ariaLabel="Goal type"
          />
          {type === 'auto_github' ? (
            <AnimatedSelect
              value={metricKey}
              onChange={setMetricKey}
              options={[
                { value: 'commits', label: 'Commits' },
                { value: 'repositories', label: 'Repositories' },
                { value: 'merged_prs', label: 'Merged PRs' },
                { value: 'completed_projects', label: 'Completed Projects' },
              ]}
              className="w-full lg:col-span-2"
              ariaLabel="GitHub metric"
            />
          ) : null}
          <Input
            type="number"
            min={1}
            value={targetValue}
            onChange={(e) => setTargetValue(Math.max(1, Number(e.target.value) || 1))}
            placeholder="Target"
            className={cn('w-full font-mono', type === 'auto_github' ? 'lg:col-span-1' : 'lg:col-span-3')}
          />
          <Button
            type="button"
            disabled={!title.trim() || createGoal.isPending}
            onClick={() => createGoal.mutate()}
            className="w-full sm:col-span-2 lg:col-span-2"
          >
            <Plus className="h-4 w-4" /> Add Goal
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search goals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors',
                statusFilter === tab
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <LoadingSkeleton className="h-24" />
          <LoadingSkeleton className="h-24" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No goals found. Create your first milestone above.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((g, idx) => {
            const pct = Math.min(
              100,
              Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100),
            );
            const done = g.status === 'completed' || pct >= 100;
            return (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.22 }}
              >
                <Card
                  className={cn(
                    'transition-colors',
                    done
                      ? 'border-[color:var(--success)]/40 bg-[color:var(--success)]/[0.05]'
                      : 'border-border/80 bg-card hover:border-primary/40',
                  )}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[color:var(--success)]" />
                        ) : (
                          <TargetDart className="h-4 w-4 shrink-0 text-primary" />
                        )}
                        <span className="truncate font-semibold text-foreground">{g.title}</span>
                        <Badge variant={done ? 'productive' : 'development'}>
                          {done ? 'completed' : g.status}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {g.type === 'auto_github' ? 'Auto GitHub' : 'Manual'}
                        </Badge>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {g.type === 'manual' ? (
                          <>
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              disabled={g.currentValue <= 0 || updateProgress.isPending}
                              aria-label="Decrease progress"
                              onClick={() =>
                                updateProgress.mutate({
                                  id: g.id,
                                  currentValue: g.currentValue - 1,
                                })
                              }
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              disabled={updateProgress.isPending}
                              onClick={() =>
                                updateProgress.mutate({
                                  id: g.id,
                                  currentValue: g.currentValue + 1,
                                })
                              }
                            >
                              +1 Progress
                            </Button>
                          </>
                        ) : null}
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${g.title}`}
                          onClick={() => deleteGoal.mutate(g.id)}
                        >
                          <TrashBin className="h-4 w-4 text-[color:var(--danger)]" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between font-mono text-xs text-muted-foreground">
                        <span>
                          {g.currentValue} / {g.targetValue} {g.unit}
                        </span>
                        <span className="font-semibold text-foreground">{pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                          className={cn(
                            'h-full rounded-full',
                            done ? 'bg-[color:var(--success)]' : 'bg-primary',
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MetricBox({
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
