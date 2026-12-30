'use client';

import { Circle, CircleCheck, Plus, TrashBin } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { FolderCode, FolderKanban, GitBranch, Globe, Link2, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { parseDomainInput } from '@/lib/eod-review';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

const STATUS_TABS = [
  { value: 'all', labelKey: 'journeyPages.projects.statusAll' },
  { value: 'planning', labelKey: 'journeyPages.projects.statusPlanning' },
  { value: 'in_progress', labelKey: 'journeyPages.projects.statusInProgress' },
  { value: 'on_hold', labelKey: 'journeyPages.projects.statusOnHold' },
  { value: 'completed', labelKey: 'journeyPages.projects.statusCompleted' },
  { value: 'archived', labelKey: 'journeyPages.projects.statusArchived' },
] as const;

const STATUS_STRIPE: Record<string, string> = {
  planning: 'from-sky-500/60 via-sky-400 to-sky-500/30',
  in_progress: 'from-primary/60 via-primary to-primary/30',
  on_hold: 'from-amber-500/60 via-amber-400 to-amber-500/30',
  completed: 'from-emerald-500/60 via-emerald-400 to-emerald-500/30',
  archived: 'from-muted-foreground/40 via-muted-foreground/30 to-transparent',
};

export default function ProjectsPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editingLinksId, setEditingLinksId] = useState<string | null>(null);
  const [linkRepoIds, setLinkRepoIds] = useState<string[]>([]);
  const [linkWorkspace, setLinkWorkspace] = useState('');
  const [linkDomainsRaw, setLinkDomainsRaw] = useState('');

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => devtrackService.listProjects(),
  });

  const { data: reposRes } = useQuery({
    queryKey: ['projects-link-repos'],
    queryFn: () => devtrackService.listRepositories({ page: 1, limit: 100 }),
    retry: false,
  });

  const repos = useMemo(() => reposRes?.items ?? [], [reposRes]);
  const repoNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of repos) {
      map.set(r.id, r.fullName || r.name);
    }
    return map;
  }, [repos]);

  const saveLinks = useMutation({
    mutationFn: ({
      id,
      repositoryIds,
      workspaceName,
      domains,
    }: {
      id: string;
      repositoryIds: string[];
      workspaceName: string;
      domains: string[];
    }) =>
      devtrackService.updateProject(id, {
        repositoryIds,
        workspaceName: workspaceName.trim(),
        domains,
      }),
    onSuccess: () => {
      setEditingLinksId(null);
      toast.success(
        t('journeyPages.projects.toastLinksSavedTitle'),
        t('journeyPages.projects.toastLinksSavedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: () => {
      toast.error(
        t('journeyPages.projects.toastSaveFailedTitle'),
        t('journeyPages.projects.toastLinksSaveFailedDesc'),
      );
    },
  });

  const autoMapMutation = useMutation({
    mutationFn: () => devtrackService.autoMapSegments(),
    onSuccess: (res) => {
      toast.success(
        t('journeyPages.projects.toastAutoMapDoneTitle'),
        t('journeyPages.projects.toastAutoMapDoneDesc', {
          mapped: res.mapped,
          scanned: res.scanned,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: () => {
      toast.error(
        t('journeyPages.projects.toastAutoMapFailedTitle'),
        t('journeyPages.projects.toastAutoMapFailedDesc'),
      );
    },
  });

  const createProject = useMutation({
    mutationFn: () =>
      devtrackService.createProject({
        name: name.trim(),
        description: description.trim(),
        status: 'in_progress',
      }),
    onSuccess: () => {
      setName('');
      setDescription('');
      toast.success(
        t('journeyPages.projects.toastCreatedTitle'),
        t('journeyPages.projects.toastCreatedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: () => {
      toast.error(
        t('journeyPages.projects.toastCreateFailedTitle'),
        t('journeyPages.projects.toastCreateFailedDesc'),
      );
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      devtrackService.updateProject(id, { status }),
    onSuccess: () => {
      toast.info(t('journeyPages.projects.toastStatusUpdated'));
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const deleteProject = useMutation({
    mutationFn: (id: string) => devtrackService.deleteProject(id),
    onSuccess: () => {
      toast.info(t('journeyPages.projects.toastDeleted'));
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const addMilestone = useMutation({
    mutationFn: ({ projectId, title }: { projectId: string; title: string }) =>
      devtrackService.addMilestone(projectId, title),
    onSuccess: (_, vars) => {
      setMilestoneInputs((prev) => ({ ...prev, [vars.projectId]: '' }));
      toast.success(t('journeyPages.projects.toastMilestoneAdded'));
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const toggleMilestone = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      devtrackService.toggleMilestone(id, completed),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });

  const summary = useMemo(() => {
    const list = projects ?? [];
    const total = list.length;
    const inProgress = list.filter((p) => p.status === 'in_progress').length;
    const completed = list.filter((p) => p.status === 'completed').length;
    const milestonesDone = list.reduce(
      (sum, p) => sum + (p.milestones ?? []).filter((m) => m.completed).length,
      0,
    );
    const milestonesTotal = list.reduce((sum, p) => sum + (p.milestones ?? []).length, 0);
    return { total, inProgress, completed, milestonesDone, milestonesTotal };
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (projects ?? []).filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, search, statusFilter]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.projects.kicker')}
        title={t('pages.projects.title')}
        description={t('pages.projects.description')}
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={autoMapMutation.isPending}
            onClick={() => autoMapMutation.mutate()}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', autoMapMutation.isPending && 'animate-spin')} />
            {autoMapMutation.isPending
              ? t('journeyPages.projects.syncingTime')
              : t('journeyPages.projects.syncUnassignedTime')}
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ProjectMetric
          label={t('journeyPages.projects.metricTotal')}
          value={String(summary.total)}
        />
        <ProjectMetric
          label={t('journeyPages.projects.statusInProgress')}
          value={String(summary.inProgress)}
          accent="text-primary"
        />
        <ProjectMetric
          label={t('journeyPages.projects.statusCompleted')}
          value={String(summary.completed)}
          accent="text-[color:var(--success)]"
        />
        <ProjectMetric
          label={t('journeyPages.projects.metricMilestonesDone')}
          value={`${summary.milestonesDone}/${summary.milestonesTotal}`}
        />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FolderKanban className="h-4 w-4 text-primary" />
            {t('journeyPages.projects.createTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <Input
            placeholder={t('journeyPages.projects.namePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:col-span-4"
          />
          <Input
            placeholder={t('journeyPages.projects.descriptionPlaceholder')}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim() && !createProject.isPending) {
                createProject.mutate();
              }
            }}
            className="sm:col-span-6"
          />
          <Button
            type="button"
            disabled={!name.trim() || createProject.isPending}
            onClick={() => createProject.mutate()}
            className="w-full sm:col-span-2"
          >
            <Plus className="h-4 w-4" /> {t('common.create')}
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('journeyPages.projects.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                statusFilter === tab.value
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <LoadingSkeleton className="h-56" />
          <LoadingSkeleton className="h-56" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {t('journeyPages.projects.empty')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((p, idx) => {
            const doneCount = (p.milestones ?? []).filter((m) => m.completed).length;
            const totalCount = (p.milestones ?? []).length;
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.24 }}
              >
                <Card className="h-full overflow-hidden border-border/80 bg-card transition-colors hover:border-primary/40">
                  <div
                    aria-hidden="true"
                    className={cn(
                      'h-1 w-full bg-gradient-to-r',
                      STATUS_STRIPE[p.status] ?? STATUS_STRIPE.in_progress,
                    )}
                  />
                  <CardHeader>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <CardTitle className="truncate">{p.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {p.description || t('journeyPages.projects.noDescription')}
                        </CardDescription>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <AnimatedSelect
                          size="sm"
                          value={p.status}
                          onChange={(nextStatus) =>
                            updateStatus.mutate({ id: p.id, status: nextStatus })
                          }
                          options={[
                            { value: 'planning', label: t('journeyPages.projects.statusPlanning') },
                            {
                              value: 'in_progress',
                              label: t('journeyPages.projects.statusInProgress'),
                            },
                            { value: 'on_hold', label: t('journeyPages.projects.statusOnHold') },
                            {
                              value: 'completed',
                              label: t('journeyPages.projects.statusCompleted'),
                            },
                            { value: 'archived', label: t('journeyPages.projects.statusArchived') },
                          ]}
                          className="w-36"
                          ariaLabel={t('journeyPages.projects.statusAriaLabel')}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t('journeyPages.projects.deleteAriaLabel', { name: p.name })}
                          onClick={() => deleteProject.mutate(p.id)}
                        >
                          <TrashBin className="h-4 w-4 text-[color:var(--danger)]" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>
                          {t('journeyPages.projects.milestonesCount', {
                            done: doneCount,
                            total: totalCount,
                          })}
                        </span>
                        <span className="font-mono font-semibold text-foreground">
                          {p.progressPercentage}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${p.progressPercentage}%` }}
                          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-[color:var(--success)]"
                        />
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    <div className="space-y-1">
                      {(p.milestones ?? []).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            toggleMilestone.mutate({ id: m.id, completed: !m.completed })
                          }
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-elevated"
                        >
                          {m.completed ? (
                            <CircleCheck className="h-4 w-4 shrink-0 text-[color:var(--success)]" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <span
                            className={cn(
                              'min-w-0 flex-1 truncate',
                              m.completed && 'text-muted-foreground line-through',
                            )}
                          >
                            {m.title}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <Input
                        placeholder={t('journeyPages.projects.addMilestonePlaceholder')}
                        value={milestoneInputs[p.id] ?? ''}
                        onChange={(e) =>
                          setMilestoneInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          const val = (milestoneInputs[p.id] ?? '').trim();
                          if (e.key === 'Enter' && val && !addMilestone.isPending) {
                            addMilestone.mutate({ projectId: p.id, title: val });
                          }
                        }}
                        className="h-8 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={!(milestoneInputs[p.id] ?? '').trim() || addMilestone.isPending}
                        onClick={() =>
                          addMilestone.mutate({
                            projectId: p.id,
                            title: milestoneInputs[p.id].trim(),
                          })
                        }
                      >
                        {t('journeyPages.projects.addBtn')}
                      </Button>
                    </div>

                    {p.technologies.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {p.technologies.map((tech) => (
                          <Badge key={tech} variant="outline">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    ) : null}

                    {/* Project Links: GitHub Repos, Workspace, and Domains */}
                    <div className="space-y-2.5 rounded-xl border border-border/80 bg-elevated/30 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <Link2 className="h-3.5 w-3.5 text-primary" />
                          {t('journeyPages.projects.linkedSources')}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-[11px]"
                          onClick={() => {
                            if (editingLinksId === p.id) {
                              setEditingLinksId(null);
                            } else {
                              setEditingLinksId(p.id);
                              setLinkRepoIds(p.repositoryIds ?? []);
                              setLinkWorkspace(p.workspaceName ?? '');
                              setLinkDomainsRaw((p.domains ?? []).join(', '));
                            }
                          }}
                        >
                          {editingLinksId === p.id
                            ? t('common.close')
                            : t('journeyPages.projects.editLinks')}
                        </Button>
                      </div>

                      {editingLinksId === p.id ? (
                        <div className="space-y-3 pt-1 text-xs">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-foreground">
                              {t('journeyPages.projects.workspaceLabel')}
                            </label>
                            <Input
                              value={linkWorkspace}
                              onChange={(e) => setLinkWorkspace(e.target.value)}
                              placeholder={t('journeyPages.projects.workspacePlaceholder')}
                              className="h-8 font-mono text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-foreground">
                              {t('journeyPages.projects.domainsLabel')}
                            </label>
                            <Input
                              value={linkDomainsRaw}
                              onChange={(e) => setLinkDomainsRaw(e.target.value)}
                              placeholder={t('journeyPages.projects.domainsPlaceholder')}
                              className="h-8 font-mono text-xs"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-medium text-foreground">
                              {t('journeyPages.projects.linkedReposLabel', {
                                count: linkRepoIds.length,
                              })}
                            </label>
                            {repos.length === 0 ? (
                              <p className="text-[11px] text-muted-foreground">
                                {t('journeyPages.projects.noReposHint')}
                              </p>
                            ) : (
                              <div className="flex max-h-28 flex-wrap gap-1.5 overflow-auto rounded-lg border border-border bg-background/70 p-2">
                                {repos.map((repo) => {
                                  const selected = linkRepoIds.includes(repo.id);
                                  return (
                                    <button
                                      key={repo.id}
                                      type="button"
                                      onClick={() =>
                                        setLinkRepoIds((prev) =>
                                          selected
                                            ? prev.filter((id) => id !== repo.id)
                                            : [...prev, repo.id],
                                        )
                                      }
                                      className={cn(
                                        'cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition-colors',
                                        selected
                                          ? 'border-primary bg-primary/15 text-primary'
                                          : 'border-border bg-card text-muted-foreground hover:text-foreground',
                                      )}
                                    >
                                      {repo.name}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingLinksId(null)}
                            >
                              {t('common.cancel')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={saveLinks.isPending}
                              onClick={() =>
                                saveLinks.mutate({
                                  id: p.id,
                                  repositoryIds: linkRepoIds,
                                  workspaceName: linkWorkspace,
                                  domains: parseDomainInput(linkDomainsRaw),
                                })
                              }
                            >
                              {saveLinks.isPending
                                ? t('common.saving')
                                : t('journeyPages.projects.saveLinks')}
                            </Button>
                          </div>
                        </div>
                      ) : (p.repositoryIds?.length ?? 0) === 0 &&
                        !p.workspaceName &&
                        (p.domains?.length ?? 0) === 0 ? (
                        <p className="text-[11px] text-muted-foreground">
                          {t('journeyPages.projects.noLinkedSources')}
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {p.workspaceName ? (
                            <Badge variant="outline" className="gap-1 font-mono text-[10px]">
                              <FolderCode className="h-3 w-3 text-primary" />
                              {p.workspaceName}
                            </Badge>
                          ) : null}
                          {(p.repositoryIds ?? []).map((rid) => (
                            <Badge key={rid} variant="outline" className="gap-1 font-mono text-[10px]">
                              <GitBranch className="h-3 w-3 text-[color:var(--info)]" />
                              {repoNameById.get(rid) ?? rid.slice(0, 8)}
                            </Badge>
                          ))}
                          {(p.domains ?? []).map((dom) => (
                            <Badge key={dom} variant="outline" className="gap-1 font-mono text-[10px]">
                              <Globe className="h-3 w-3 text-[color:var(--success)]" />
                              {dom}
                            </Badge>
                          ))}
                        </div>
                      )}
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

function ProjectMetric({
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
