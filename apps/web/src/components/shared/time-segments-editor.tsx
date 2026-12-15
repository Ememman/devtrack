'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderSync, Merge, Plus, RotateCcw, Scissors, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

interface UndoPayload {
  label: string;
  deleteIds?: string[];
  restoreDocs?: Array<Record<string, unknown>>;
}

export function TimeSegmentsEditor({ date }: { date?: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [undoAction, setUndoAction] = useState<UndoPayload | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [newApp, setNewApp] = useState('Visual Studio Code');
  const [newClass, setNewClass] = useState<'productive' | 'neutral' | 'distracting'>('productive');
  const [newStart, setNewStart] = useState(() => {
    const d = new Date(Date.now() - 30 * 60_000);
    return d.toISOString().slice(0, 16);
  });
  const [newEnd, setNewEnd] = useState(() => new Date().toISOString().slice(0, 16));
  const [newProjectId, setNewProjectId] = useState('');

  const { data: segmentsData } = useQuery({
    queryKey: ['desktop-segments-editor', date],
    queryFn: () => devtrackService.listDesktopSegments({ date: date || undefined, limit: 25 }),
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
        'Auto-mapping complete',
        `Matched ${res.mapped} of ${res.scanned} unassigned segment(s) to projects.`,
      );
    },
    onError: () => toast.error('Auto-map failed', 'Could not map segments to projects.'),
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
        setUndoAction({ label: 'Added manual entry', deleteIds: [createdId] });
      }
      setShowAdd(false);
      invalidateAll();
      toast.success('Manual entry added', 'Your activity segment has been recorded.');
    },
    onError: (e: Error) => toast.error('Could not add entry', e.message),
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ id, projectId }: { id: string; projectId: string | null }) =>
      devtrackService.updateSegment(id, { projectId }),
    onSuccess: (res) => {
      setUndoAction({ label: 'Reassigned project', restoreDocs: [res.previous] });
      invalidateAll();
    },
  });

  const splitMutation = useMutation({
    mutationFn: ({ id, splitAt }: { id: string; splitAt: string }) =>
      devtrackService.splitSegment(id, splitAt),
    onSuccess: (res) => {
      const secondId = String(res.second._id ?? '');
      setUndoAction({
        label: 'Split segment',
        deleteIds: secondId ? [secondId] : [],
        restoreDocs: [res.original],
      });
      invalidateAll();
      toast.success('Segment split', 'Split cleanly at the midpoint.');
    },
    onError: (e: Error) => toast.error('Split failed', e.message),
  });

  const mergeMutation = useMutation({
    mutationFn: (ids: string[]) => devtrackService.mergeSegments(ids),
    onSuccess: (res) => {
      const mergedId = String(res.merged._id ?? '');
      setUndoAction({
        label: `Merged ${res.originals.length} segments`,
        deleteIds: mergedId ? [mergedId] : [],
        restoreDocs: res.originals,
      });
      setSelectedIds([]);
      invalidateAll();
      toast.success('Segments merged', `Combined ${res.originals.length} segments into one.`);
    },
    onError: (e: Error) => toast.error('Merge failed', e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => devtrackService.deleteSegment(id),
    onSuccess: (res) => {
      setUndoAction({ label: 'Deleted segment', restoreDocs: [res.previous] });
      setSelectedIds((prev) => prev.filter((x) => x !== String(res.previous._id)));
      invalidateAll();
      toast.info('Segment deleted', 'Click Undo to restore it.');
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
      toast.success('Change undone', 'Restored previous segment state.');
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
          <CardTitle className="text-sm">Manual Time Correction &amp; Project Assignment</CardTitle>
          <CardDescription className="text-xs">
            Add missing sessions, split or merge segments, assign to projects, or undo your last change.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {unassigned && unassigned.totalSeconds > 0 && (
            <Badge variant="outline" className="text-[11px]">
              Unassigned (14d): {formatDurationSeconds(unassigned.totalSeconds)}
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
            {autoMapMutation.isPending ? 'Mapping…' : 'Auto-Map Projects'}
          </Button>
          {undoAction && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={undoMutation.isPending}
              onClick={() => undoMutation.mutate(undoAction)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Undo ({undoAction.label})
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
              <Merge className="h-3.5 w-3.5" /> Merge ({selectedIds.length})
            </Button>
          )}
          <Button type="button" size="sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="h-3.5 w-3.5" /> Add Manual Entry
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {showAdd && (
          <div className="grid gap-2.5 rounded-xl border border-border bg-elevated/40 p-3.5 sm:grid-cols-2 lg:grid-cols-6">
            <Input
              value={newApp}
              onChange={(e) => setNewApp(e.target.value)}
              placeholder="App or activity name"
              className="lg:col-span-2"
            />
            <select
              value={newClass}
              onChange={(e) => setNewClass(e.target.value as 'productive' | 'neutral' | 'distracting')}
              className="h-10 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
            >
              <option value="productive">Productive</option>
              <option value="neutral">Neutral</option>
              <option value="distracting">Distracting</option>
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
              Save Entry
            </Button>
          </div>
        )}

        {items.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            No raw desktop/browser segments recorded for this filter yet.
          </p>
        ) : (
          <div className="divide-y divide-border text-xs">
            {items.map((seg) => {
              const midpointIso = new Date(
                (new Date(seg.startedAt).getTime() + new Date(seg.endedAt).getTime()) / 2,
              ).toISOString();
              return (
                <div
                  key={seg._id}
                  className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${seg.appName}`}
                      checked={selectedIds.includes(seg._id)}
                      onChange={() => toggleSelect(seg._id)}
                      className="h-4 w-4 accent-primary"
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
                          {seg.classification}
                        </Badge>
                        {seg.isManual && <Badge variant="outline">manual</Badge>}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(seg.startedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        –{' '}
                        {new Date(seg.endedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {formatDurationSeconds(seg.durationSeconds)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={`Assign project for ${seg.appName}`}
                      value={seg.projectId ?? ''}
                      onChange={(e) =>
                        updateProjectMutation.mutate({
                          id: seg._id,
                          projectId: e.target.value || null,
                        })
                      }
                      className="h-8 rounded-md border border-border bg-surface px-2 text-[11px] text-foreground"
                    >
                      <option value="">Unassigned project</option>
                      {(projects ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Split at midpoint"
                      disabled={seg.durationSeconds < 10 || splitMutation.isPending}
                      onClick={() => splitMutation.mutate({ id: seg._id, splitAt: midpointIso })}
                    >
                      <Scissors className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Delete segment"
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
        )}
      </CardContent>
    </Card>
  );
}
