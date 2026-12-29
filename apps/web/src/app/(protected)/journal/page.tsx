'use client';

import { BookOpen, Magnifier, Pencil, Plus, TrashBin } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CalendarDays, Sparkles, Tag } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { buildEndOfDayDraft } from '@/lib/eod-review';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

const CATEGORIES = [
  { value: 'learned', label: 'Learned' },
  { value: 'worked_on', label: 'Worked On' },
  { value: 'completed', label: 'Completed' },
  { value: 'challenge', label: 'Challenge' },
  { value: 'problem_solved', label: 'Problem Solved' },
  { value: 'reflection', label: 'Reflection' },
  { value: 'goal', label: 'Goal' },
];

export default function JournalPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('learned');
  const [tagsRaw, setTagsRaw] = useState('');
  const [tomorrowsGoals, setTomorrowsGoals] = useState('');
  const [draftingEod, setDraftingEod] = useState(false);

  const handleDraftEndOfDay = async () => {
    setDraftingEod(true);
    try {
      const [commitsRes, prsRes, productivity, focusSessions, ideSummary] = await Promise.all([
        devtrackService.listCommits({ page: 1, limit: 50 }).catch(() => null),
        devtrackService.listPullRequests({ page: 1, limit: 30 }).catch(() => null),
        devtrackService.getProductivity('daily').catch(() => null),
        devtrackService.listFocusSessions().catch(() => []),
        devtrackService.getIdeTelemetrySummary(1).catch(() => null),
      ]);

      const draft = buildEndOfDayDraft({
        commits: commitsRes?.items ?? [],
        pullRequests: prsRes?.items ?? [],
        productivity,
        focusSessions: focusSessions ?? [],
        ideSummary,
      });

      setEditingId(null);
      setTitle(draft.title);
      setCategory(draft.category);
      setDescription(draft.description);
      setTagsRaw(draft.tags.join(', '));
      setTomorrowsGoals(draft.tomorrowsGoals);

      if (draft.signalCount > 0) {
        toast.success(
          'End-of-Day draft ready',
          `Compiled ${draft.signalCount} signal${draft.signalCount === 1 ? '' : 's'} from today. Edit and save when ready.`,
        );
      } else {
        toast.info(
          'Draft template ready',
          'No commits, PRs, or active time recorded today yet — add your reflection below.',
        );
      }
    } catch {
      toast.error('Draft failed', 'Could not load today’s activity signals.');
    } finally {
      setDraftingEod(false);
    }
  };

  const { data: entries, isLoading } = useQuery({
    queryKey: ['journal', search, filterCategory],
    queryFn: () =>
      devtrackService.listJournal({
        search: search || undefined,
        category: filterCategory || undefined,
      }),
  });

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('learned');
    setTagsRaw('');
    setTomorrowsGoals('');
  };

  const saveEntry = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        tags: tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        tomorrowsGoals: tomorrowsGoals.trim() || undefined,
      };
      return editingId
        ? devtrackService.updateJournal(editingId, payload)
        : devtrackService.createJournal(payload);
    },
    onSuccess: () => {
      const wasEditing = Boolean(editingId);
      resetForm();
      toast.success(
        wasEditing ? 'Journal entry updated' : 'Journal entry saved',
        'Recorded in your developer log.',
      );
      void queryClient.invalidateQueries({ queryKey: ['journal'] });
    },
    onError: () => {
      toast.error('Save failed', 'Could not save journal entry.');
    },
  });

  const deleteEntry = useMutation({
    mutationFn: (id: string) => devtrackService.deleteJournal(id),
    onSuccess: () => {
      toast.info('Entry deleted');
      void queryClient.invalidateQueries({ queryKey: ['journal'] });
    },
  });

  const stats = useMemo(() => {
    const list = entries ?? [];
    const now = new Date();
    const thisMonth = list.filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const tagSet = new Set<string>();
    let withGoals = 0;
    for (const e of list) {
      e.tags.forEach((t) => tagSet.add(t.toLowerCase()));
      if (e.tomorrowsGoals) withGoals++;
    }
    return { total: list.length, thisMonth, uniqueTags: tagSet.size, withGoals };
  }, [entries]);

  const wordCount = description.trim() ? description.trim().split(/\s+/).length : 0;

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.journal.kicker')}
        title={t('pages.journal.title')}
        description={t('pages.journal.description')}
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={draftingEod}
            onClick={() => void handleDraftEndOfDay()}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {draftingEod ? 'Drafting Review…' : 'Draft End-of-Day Review'}
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <JournalMetric label="Total Entries" value={String(stats.total)} />
        <JournalMetric label="This Month" value={String(stats.thisMonth)} accent="text-primary" />
        <JournalMetric label="Topics Tagged" value={String(stats.uniqueTags)} />
        <JournalMetric
          label="With Next-Day Goals"
          value={String(stats.withGoals)}
          accent="text-[color:var(--success)]"
        />
      </div>

      <Card className={cn(editingId && 'border-primary/60 ring-2 ring-primary/15')}>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpen className="h-4 w-4 text-primary" />
            {editingId ? 'Edit Journal Entry' : 'New Journal Entry'}
          </CardTitle>
          {editingId ? (
            <Button type="button" size="sm" variant="ghost" onClick={resetForm}>
              Cancel Edit
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              placeholder="Entry title (e.g., Optimized MongoDB aggregation pipeline)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-2"
            />
            <AnimatedSelect
              value={category}
              onChange={setCategory}
              options={CATEGORIES}
              className="w-full"
              ariaLabel="Journal category"
            />
          </div>

          <div className="space-y-1">
            <textarea
              rows={4}
              placeholder="What did you learn, build, or solve today?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-input bg-background p-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="text-right font-mono text-[10px] text-muted-foreground">
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </p>
          </div>

          <Input
            placeholder="Tomorrow's goals (optional)"
            value={tomorrowsGoals}
            onChange={(e) => setTomorrowsGoals(e.target.value)}
          />

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <Input
              placeholder="Tags (comma-separated, e.g., nestjs, mongodb, typescript)"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              className="w-full sm:max-w-md"
            />
            <Button
              type="button"
              disabled={!title.trim() || !description.trim() || saveEntry.isPending}
              onClick={() => saveEntry.mutate()}
              className="w-full sm:w-auto"
            >
              <Plus className="h-4 w-4" /> {editingId ? 'Update Entry' : 'Save Entry'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:min-w-56 sm:max-w-xs sm:flex-1">
          <Magnifier className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search entries or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[{ value: '', label: 'All' }, ...CATEGORIES].map((c) => (
            <button
              key={c.value || 'all'}
              type="button"
              onClick={() => setFilterCategory(c.value)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                filterCategory === c.value
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <LoadingSkeleton className="h-32" />
          <LoadingSkeleton className="h-32" />
        </div>
      ) : (entries ?? []).length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No journal entries match this filter yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {(entries ?? []).map((entry, idx) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.22 }}
            >
              <Card className="border-l-2 border-l-primary/70 transition-colors hover:border-primary/50">
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <BookOpen className="h-4 w-4 shrink-0 text-primary" />
                      <CardTitle className="text-base">{entry.title}</CardTitle>
                      <Badge variant="development">
                        {entry.category.replace('_', ' ')}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1 flex items-center gap-1.5 font-mono text-xs">
                      <CalendarDays className="h-3 w-3" />
                      {new Date(entry.date).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </CardDescription>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Edit entry"
                      onClick={() => {
                        setEditingId(entry.id);
                        setTitle(entry.title);
                        setDescription(entry.description);
                        setCategory(entry.category);
                        setTagsRaw(entry.tags.join(', '));
                        setTomorrowsGoals(entry.tomorrowsGoals ?? '');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <Pencil className="h-4 w-4 text-muted-foreground hover:text-primary" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Delete entry"
                      onClick={() => deleteEntry.mutate(entry.id)}
                    >
                      <TrashBin className="h-4 w-4 text-[color:var(--danger)]" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-0">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                    {entry.description}
                  </p>
                  {entry.tomorrowsGoals ? (
                    <div className="rounded-xl border border-primary/25 bg-primary/[0.06] p-3 text-xs">
                      <span className="font-semibold text-primary">Tomorrow&apos;s Goals: </span>
                      <span className="text-foreground/90">{entry.tomorrowsGoals}</span>
                    </div>
                  ) : null}
                  {entry.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {entry.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setSearch(tag)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-elevated/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {tag}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function JournalMetric({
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
