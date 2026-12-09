'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Circle, CircleCheck, Plus, TrashBin } from '@gravity-ui/icons';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => devtrackService.listProjects(),
  });

  const createProject = useMutation({
    mutationFn: () =>
      devtrackService.createProject({ name, description, status: 'in_progress' }),
    onSuccess: () => {
      setName('');
      setDescription('');
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      devtrackService.updateProject(id, { status }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });

  const deleteProject = useMutation({
    mutationFn: (id: string) => devtrackService.deleteProject(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });

  const addMilestone = useMutation({
    mutationFn: ({ projectId, title }: { projectId: string; title: string }) =>
      devtrackService.addMilestone(projectId, title),
    onSuccess: (_, vars) => {
      setMilestoneInputs((prev) => ({ ...prev, [vars.projectId]: '' }));
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const toggleMilestone = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      devtrackService.toggleMilestone(id, completed),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Projects & Milestones"
        description="Track personal projects, link repositories, and measure progress via milestones."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Create Project</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Input
            placeholder="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="max-w-xs"
          />
          <Input
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="max-w-md flex-1"
          />
          <Button
            type="button"
            disabled={!name.trim() || createProject.isPending}
            onClick={() => createProject.mutate()}
          >
            <Plus className="h-4 w-4" /> Create
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(projects ?? []).map((p) => (
          <Card key={p.id} className="border-border/70 bg-card/80">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>{p.name}</CardTitle>
                  <CardDescription className="mt-1">
                    {p.description || 'No description'}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <AnimatedSelect
                    size="sm"
                    value={p.status}
                    onChange={(nextStatus) =>
                      updateStatus.mutate({ id: p.id, status: nextStatus })
                    }
                    options={[
                      { value: 'planning', label: 'Planning' },
                      { value: 'in_progress', label: 'In Progress' },
                      { value: 'on_hold', label: 'On Hold' },
                      { value: 'completed', label: 'Completed' },
                      { value: 'archived', label: 'Archived' },
                    ]}
                    className="w-36"
                    ariaLabel="Project status"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteProject.mutate(p.id)}
                  >
                    <TrashBin className="h-4 w-4 text-[color:var(--danger)]" />
                  </Button>
                </div>
              </div>
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Progress</span>
                  <span className="font-mono">{p.progressPercentage}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-[color:var(--success)] transition-all"
                    style={{ width: `${p.progressPercentage}%` }}
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                {(p.milestones ?? []).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      toggleMilestone.mutate({ id: m.id, completed: !m.completed })
                    }
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs hover:bg-accent"
                  >
                    {m.completed ? (
                      <CircleCheck className="h-4 w-4 text-[color:var(--success)]" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className={m.completed ? 'line-through text-muted-foreground' : ''}>
                      {m.title}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Add milestone..."
                  value={milestoneInputs[p.id] ?? ''}
                  onChange={(e) =>
                    setMilestoneInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!(milestoneInputs[p.id] ?? '').trim()}
                  onClick={() =>
                    addMilestone.mutate({
                      projectId: p.id,
                      title: milestoneInputs[p.id].trim(),
                    })
                  }
                >
                  Add
                </Button>
              </div>
              {p.technologies.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {p.technologies.map((t) => (
                    <Badge key={t} variant="outline">
                      {t}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
