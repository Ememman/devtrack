'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, TargetDart, TrashBin } from '@gravity-ui/icons';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function GoalsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'manual' | 'auto_github'>('manual');
  const [metricKey, setMetricKey] = useState('commits');
  const [targetValue, setTargetValue] = useState(10);

  const { data: goals } = useQuery({
    queryKey: ['goals'],
    queryFn: () => devtrackService.listGoals(),
  });

  const createGoal = useMutation({
    mutationFn: () =>
      devtrackService.createGoal({
        title,
        type,
        metricKey: type === 'auto_github' ? metricKey : undefined,
        targetValue,
        unit: type === 'auto_github' ? metricKey : 'steps',
      }),
    onSuccess: () => {
      setTitle('');
      void queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });

  const incrementGoal = useMutation({
    mutationFn: ({ id, currentValue }: { id: string; currentValue: number }) =>
      devtrackService.updateGoal(id, { currentValue }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  const deleteGoal = useMutation({
    mutationFn: (id: string) => devtrackService.deleteGoal(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Developer Goals"
        description="Set automatic GitHub-backed milestones or manual learning goals."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">New Goal</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Input
            placeholder="e.g., Merge 10 pull requests or Learn NestJS"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-w-60 flex-1"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'manual' | 'auto_github')}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="manual">Manual Goal</option>
            <option value="auto_github">Auto GitHub Metric</option>
          </select>
          {type === 'auto_github' ? (
            <select
              value={metricKey}
              onChange={(e) => setMetricKey(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="commits">Commits</option>
              <option value="repositories">Repositories</option>
              <option value="merged_prs">Merged PRs</option>
              <option value="completed_projects">Completed Projects</option>
            </select>
          ) : null}
          <Input
            type="number"
            min={1}
            value={targetValue}
            onChange={(e) => setTargetValue(Number(e.target.value))}
            className="w-24"
          />
          <Button
            type="button"
            disabled={!title.trim() || createGoal.isPending}
            onClick={() => createGoal.mutate()}
          >
            <Plus className="h-4 w-4" /> Add Goal
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {(goals ?? []).map((g) => {
          const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
          return (
            <Card key={g.id} className="border-border/70 bg-card/80">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TargetDart className="h-4 w-4 text-primary" />
                    <span className="font-medium text-foreground">{g.title}</span>
                    <Badge variant={g.status === 'completed' ? 'productive' : 'development'}>
                      {g.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {g.type === 'manual' ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          incrementGoal.mutate({ id: g.id, currentValue: g.currentValue + 1 })
                        }
                      >
                        +1 Progress
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteGoal.mutate(g.id)}
                    >
                      <TrashBin className="h-4 w-4 text-[color:var(--danger)]" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-xs text-muted-foreground">
                    <span>
                      {g.currentValue} / {g.targetValue} {g.unit}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
