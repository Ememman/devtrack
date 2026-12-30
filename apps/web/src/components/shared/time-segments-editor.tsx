'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderSync, HelpCircle, Merge, Plus, RotateCcw, Scissors, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CraftCheckbox } from '@/components/ui/craft-transitions';
import { Input } from '@/components/ui/input';
import { LOCALE_METADATA } from '@/i18n/config';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

interface UndoPayload {
  label: string;
  deleteIds?: string[];
  restoreDocs?: Array<Record<string, unknown>>;
}

export function TimeSegmentsEditor({ date }: { date?: string }) {
  const { locale, t } = useI18n();
  const queryClient = useQueryClient();
  const toast = useToast();

  const formatClassification = (value: string) => {
    if (value === 'productive' || value === 'neutral' || value === 'distracting' || value === 'idle') {
      return t(`activityPage.segments.classifications.${value}`);
    }
    return value;
  };

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [undoAction, setUndoAction] = useState<UndoPayload | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);

  const ROW_HEIGHT = 64;
  const VIEWPORT_HEIGHT = 448;
  const OVERSCAN = 6;
  const segmentsQueryKey = ['desktop-segments-editor', date] as const;

  const [newApp, setNewApp] = useState('Visual Studio Code');
  const [newClass, setNewClass] = useState<'productive' | 'neutral' | 'distracting'>('productive');
  const [newStart, setNewStart] = useState(() => {
    const d = new Date(Date.now() - 30 * 60_000);
    return d.toISOString().slice(0, 16);
  });
  const [newEnd, setNewEnd] = useState(() => new Date().toISOString().slice(0, 16));
  const [newProjectId, setNewProjectId] = useState('');

  const { data: segmentsData } = useQuery({
    queryKey: segmentsQueryKey,
    queryFn: () => devtrackService.listDesktopSegments({ date: date || undefined, limit: 100 }),
    staleTime: 30_000,
  });

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => devtrackService.listProjects(),
  });

  const { data: unassigned } = useQuery({
    queryKey: ['unassigned-segments-summary'],
    queryFn: () => devtrackService.getUnassignedSummary(),
  });

  const autoMapMutation = useMutation({
    mutationFn: () => devtrackService.autoMapSegments(),
    onSuccess: (res) => {
      invalidateAll();
      void queryClient.invalidateQueries({ queryKey: ['unassigned-segments-summary'] });
      toast.success(
        t('activityPage.segments.toast.autoMapTitle'),
        t('activityPage.segments.toast.autoMapDesc', { mapped: res.mapped, scanned: res.scanned }),
      );
    },
    onError: () =>
      toast.error(
        t('activityPage.segments.toast.autoMapFailTitle'),
        t('activityPage.segments.toast.autoMapFailDesc'),
      ),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['desktop-segments-editor'] });
    void queryClient.invalidateQueries({ queryKey: ['productivity'] });
    void queryClient.invalidateQueries({ queryKey: ['timeline'] });
  };

  const addMutation = useMutation({
    mutationFn: () =>
      devtrackService.createManualSegment({
        appName: newApp,
        classification: newClass,
        startedAt: new Date(newStart).toISOString(),
        endedAt: new Date(newEnd).toISOString(),
        projectId: newProjectId || null,
      }),
    onSuccess: (res) => {
      const createdId = String(res.segment._id ?? '');
      if (createdId) {
        setUndoAction({ label: t('activityPage.segments.undo.addedManual'), deleteIds: [createdId] });
      }
      setShowAdd(false);
      invalidateAll();
      toast.success(
        t('activityPage.segments.toast.manualAddedTitle'),
        t('activityPage.segments.toast.manualAddedDesc'),
      );
    },
    onError: (e: Error) => toast.error(t('activityPage.segments.toast.addFailedTitle'), e.message),
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ id, projectId }: { id: string; projectId: string | null }) =>
      devtrackService.updateSegment(id, { projectId }),
    onMutate: async ({ id, projectId }) => {
      await queryClient.cancelQueries({ queryKey: segmentsQueryKey });
      const previous = queryClient.getQueryData<typeof segmentsData>(segmentsQueryKey);
      if (previous) {
        queryClient.setQueryData(segmentsQueryKey, {
          ...previous,
          items: previous.items.map((item) =>
            item._id === id ? { ...item, projectId } : item,
          ),
        });
      }
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(segmentsQueryKey, ctx.previous);
      }
      toast.error(
        t('activityPage.segments.toast.reassignFailTitle'),
        t('activityPage.segments.toast.reassignFailDesc'),
      );
    },
    onSuccess: (res) => {
      setUndoAction({ label: t('activityPage.segments.undo.reassignedProject'), restoreDocs: [res.previous] });
    },
    onSettled: () => {
      invalidateAll();
    },
  });

  const splitMutation = useMutation({
    mutationFn: ({ id, splitAt }: { id: string; splitAt: string }) =>
      devtrackService.splitSegment(id, splitAt),
    onSuccess: (res) => {
      const secondId = String(res.second._id ?? '');
      setUndoAction({
        label: t('activityPage.segments.undo.splitSegment'),
        deleteIds: secondId ? [secondId] : [],
        restoreDocs: [res.original],
      });
      invalidateAll();
      toast.success(
        t('activityPage.segments.toast.splitTitle'),
        t('activityPage.segments.toast.splitDesc'),
      );
    },
    onError: (e: Error) => toast.error(t('activityPage.segments.toast.splitFailTitle'), e.message),
  });

  const mergeMutation = useMutation({
    mutationFn: (ids: string[]) => devtrackService.mergeSegments(ids),
    onSuccess: (res) => {
      const mergedId = String(res.merged._id ?? '');
      setUndoAction({
        label: t('activityPage.segments.undo.mergedSegments', { count: res.originals.length }),
        deleteIds: mergedId ? [mergedId] : [],
        restoreDocs: res.originals,
      });
      setSelectedIds([]);
      invalidateAll();
      toast.success(
        t('activityPage.segments.toast.mergedTitle'),
        t('activityPage.segments.toast.mergedDesc', { count: res.originals.length }),
      );
    },
    onError: (e: Error) => toast.error(t('activityPage.segments.toast.mergeFailTitle'), e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => devtrackService.deleteSegment(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: segmentsQueryKey });
      const previous = queryClient.getQueryData<typeof segmentsData>(segmentsQueryKey);
      if (previous) {
        queryClient.setQueryData(segmentsQueryKey, {
          ...previous,
          items: previous.items.filter((item) => item._id !== id),
          total: Math.max(0, previous.total - 1),
        });
      }
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(segmentsQueryKey, ctx.previous);
      }
      toast.error(
        t('activityPage.segments.toast.deleteFailTitle'),
        t('activityPage.segments.toast.deleteFailDesc'),
      );
    },
    onSuccess: (res) => {
      setUndoAction({ label: t('activityPage.segments.undo.deletedSegment'), restoreDocs: [res.previous] });
      setSelectedIds((prev) => prev.filter((x) => x !== String(res.previous._id)));
      toast.info(
        t('activityPage.segments.toast.deletedTitle'),
        t('activityPage.segments.toast.deletedDesc'),
      );
    },
    onSettled: () => {
      invalidateAll();
    },
  });

  const undoMutation = useMutation({
    mutationFn: (payload: UndoPayload) =>
      devtrackService.restoreSegments({
        deleteIds: payload.deleteIds,
        restoreDocs: payload.restoreDocs,
      }),
    onSuccess: () => {
      setUndoAction(null);
      invalidateAll();
      toast.success(
        t('activityPage.segments.toast.undoneTitle'),
        t('activityPage.segments.toast.undoneDesc'),
      );
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const items = segmentsData?.items ?? [];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-sm">{t('activityPage.segments.title')}</CardTitle>
          <CardDescription className="text-xs">
            {t('activityPage.segments.description')}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {unassigned && unassigned.totalSeconds > 0 && (
            <Badge variant="outline" className="text-[11px]">
              {t('activityPage.segments.unassignedBadge', {
                duration: formatDurationSeconds(unassigned.totalSeconds),
              })}
            </Badge>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={autoMapMutation.isPending}
            onClick={() => autoMapMutation.mutate()}
          >
            <FolderSync className="h-3.5 w-3.5" />
            {autoMapMutation.isPending
              ? t('activityPage.segments.mapping')
              : t('activityPage.segments.autoMapProjects')}
          </Button>
          {undoAction && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={undoMutation.isPending}
              onClick={() => undoMutation.mutate(undoAction)}
            >
              <RotateCcw className="h-3.5 w-3.5" />{' '}
              {t('activityPage.segments.undoButton', { label: undoAction.label })}
            </Button>
          )}
          {selectedIds.length >= 2 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={mergeMutation.isPending}
              onClick={() => mergeMutation.mutate(selectedIds)}
            >
              <Merge className="h-3.5 w-3.5" />{' '}
              {t('activityPage.segments.mergeButton', { count: selectedIds.length })}
            </Button>
          )}
          <Button type="button" size="sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="h-3.5 w-3.5" /> {t('activityPage.segments.addManualEntry')}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {showAdd && (
          <div className="grid gap-2.5 rounded-xl border border-border bg-elevated/40 p-3.5 sm:grid-cols-2 lg:grid-cols-6">
            <Input
              value={newApp}
              onChange={(e) => setNewApp(e.target.value)}
              placeholder={t('activityPage.segments.appPlaceholder')}
              className="lg:col-span-2"
            />
            <select
              value={newClass}
              onChange={(e) => setNewClass(e.target.value as 'productive' | 'neutral' | 'distracting')}
              className="h-10 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
            >
              <option value="productive">{t('activityPage.segments.classifications.productive')}</option>
              <option value="neutral">{t('activityPage.segments.classifications.neutral')}</option>
              <option value="distracting">{t('activityPage.segments.classifications.distracting')}</option>
            </select>
            <Input
              type="datetime-local"
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
            />
            <Input
              type="datetime-local"
              value={newEnd}
              onChange={(e) => setNewEnd(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              disabled={addMutation.isPending || !newApp.trim()}
              onClick={() => addMutation.mutate()}
            >
              {t('activityPage.segments.saveEntry')}
            </Button>
          </div>
        )}

        {items.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            {t('activityPage.segments.empty')}
          </p>
        ) : (
          (() => {
            const shouldVirtualize = items.length > 20;
            const startIdx = shouldVirtualize
              ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN)
              : 0;
            const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2;
            const endIdx = shouldVirtualize
              ? Math.min(items.length, startIdx + visibleCount)
              : items.length;
            const visibleItems = items.slice(startIdx, endIdx);
            const topPad = shouldVirtualize ? startIdx * ROW_HEIGHT : 0;
            const bottomPad = shouldVirtualize
              ? Math.max(0, (items.length - endIdx) * ROW_HEIGHT)
              : 0;

            return (
              <div
                role="region"
                aria-label={t('activityPage.segments.listAria')}
                tabIndex={0}
                onScroll={
                  shouldVirtualize
                    ? (e) => setScrollTop(e.currentTarget.scrollTop)
                    : undefined
                }
                className={
                  shouldVirtualize
                    ? 'max-h-[448px] overflow-y-auto pr-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                    : 'text-xs'
                }
              >
                {topPad > 0 ? <div style={{ height: topPad }} aria-hidden="true" /> : null}
                <div className="divide-y divide-border">
                  {visibleItems.map((seg) => {
                    const midpointIso = new Date(
                      (new Date(seg.startedAt).getTime() + new Date(seg.endedAt).getTime()) / 2,
                    ).toISOString();
                    return (
                      <div
                        key={seg._id}
                        className="flex min-h-[64px] flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CraftCheckbox
                            ariaLabel={t('activityPage.segments.selectAria', { app: seg.appName })}
                            checked={selectedIds.includes(seg._id)}
                            onChange={() => toggleSelect(seg._id)}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate font-semibold text-foreground">
                                {seg.domain ?? seg.appName}
                              </span>
                              <Badge
                                variant={
                                  seg.classification === 'productive'
                                    ? 'productive'
                                    : seg.classification === 'distracting'
                                      ? 'distracting'
                                      : 'neutral'
                                }
                              >
                                {formatClassification(seg.classification)}
                              </Badge>
                              {seg.isManual && (
                                <Badge variant="outline">
                                  {t('activityPage.segments.manualBadge')}
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              {new Date(seg.startedAt).toLocaleTimeString(
                                LOCALE_METADATA[locale].bcp47,
                                {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                },
                              )}{' '}
                              –{' '}
                              {new Date(seg.endedAt).toLocaleTimeString(
                                LOCALE_METADATA[locale].bcp47,
                                {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                },
                              )}{' '}
                              · {formatDurationSeconds(seg.durationSeconds)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <AnimatedSelect
                            size="sm"
                            ariaLabel={t('activityPage.segments.assignProjectAria', { app: seg.appName })}
                            value={seg.projectId ?? ''}
                            onChange={(val) =>
                              updateProjectMutation.mutate({
                                id: seg._id,
                                projectId: val || null,
                              })
                            }
                            options={[
                              { value: '', label: t('activityPage.segments.unassignedProject') },
                              ...(projects ?? []).map((p) => ({
                                value: p.id,
                                label: p.name,
                              })),
                            ]}
                            className="w-44"
                          />
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={t('activityPage.segments.explainAria', { app: seg.appName })}
                            title={t('activityPage.segments.explainTitle')}
                            onClick={async () => {
                              try {
                                const res = await devtrackService.explainClassification({
                                  appName: seg.appName,
                                  domain: seg.domain,
                                  projectId: seg.projectId ?? null,
                                });
                                toast.info(
                                  t('activityPage.segments.toast.classifiedAs', {
                                    classification: formatClassification(res.classification),
                                    source: res.source.replace('_', ' '),
                                  }),
                                  res.reason,
                                  6500,
                                );
                              } catch {
                                toast.error(t('activityPage.segments.toast.explainFailTitle'));
                              }
                            }}
                          >
                            <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={t('activityPage.segments.splitAria', { app: seg.appName })}
                            title={t('activityPage.segments.splitTitle')}
                            disabled={seg.durationSeconds < 10 || splitMutation.isPending}
                            onClick={() =>
                              splitMutation.mutate({ id: seg._id, splitAt: midpointIso })
                            }
                          >
                            <Scissors className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={t('activityPage.segments.deleteAria', { app: seg.appName })}
                            title={t('activityPage.segments.deleteTitle')}
                            disabled={deleteMutation.isPending}
                            onClick={() => deleteMutation.mutate(seg._id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[color:var(--danger)]" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {bottomPad > 0 ? <div style={{ height: bottomPad }} aria-hidden="true" /> : null}
              </div>
            );
          })()
        )}
      </CardContent>
    </Card>
  );
}
