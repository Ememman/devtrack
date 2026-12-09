'use client';

import { BookOpen, Magnifier, Pencil, Plus, TrashBin } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('learned');
  const [tagsRaw, setTagsRaw] = useState('');
  const [tomorrowsGoals, setTomorrowsGoals] = useState('');

  const { data: entries } = useQuery({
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
        title,
        description,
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
      resetForm();
      void queryClient.invalidateQueries({ queryKey: ['journal'] });
    },
  });

  const deleteEntry = useMutation({
    mutationFn: (id: string) => devtrackService.deleteJournal(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['journal'] }),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Developer Journal"
        description="Document what you learned, solved, built, and your goals for tomorrow."
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">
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
              placeholder="Entry title"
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
          <textarea
            rows={3}
            placeholder="What did you learn, build, or solve today?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Input
            placeholder="Tomorrow's goals (optional)"
            value={tomorrowsGoals}
            onChange={(e) => setTomorrowsGoals(e.target.value)}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Input
              placeholder="Tags (comma-separated, e.g., nestjs, mongodb, typescript)"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              className="max-w-md"
            />
            <Button
              type="button"
              disabled={!title.trim() || !description.trim() || saveEntry.isPending}
              onClick={() => saveEntry.mutate()}
            >
              <Plus className="h-4 w-4" /> {editingId ? 'Update Entry' : 'Save Entry'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Magnifier className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search journal entries..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[{ value: '', label: 'All' }, ...CATEGORIES].map((c) => (
            <button
              key={c.value || 'all'}
              type="button"
              onClick={() => setFilterCategory(c.value)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                filterCategory === c.value
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {(entries ?? []).map((entry) => (
          <Card key={entry.id} className="transition-colors hover:border-primary/40">
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">{entry.title}</CardTitle>
                  <Badge variant="development">{entry.category.replace('_', ' ')}</Badge>
                </div>
                <CardDescription className="mt-1 font-mono text-xs">
                  {new Date(entry.date).toLocaleDateString()}
                </CardDescription>
              </div>
              <div className="flex items-center gap-1">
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
            <CardContent className="space-y-3">
              <p className="whitespace-pre-wrap text-sm text-foreground/90">
                {entry.description}
              </p>
              {entry.tomorrowsGoals ? (
                <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5 text-xs">
                  <span className="font-semibold text-primary">Tomorrow&apos;s Goals: </span>
                  <span className="text-foreground">{entry.tomorrowsGoals}</span>
                </div>
              ) : null}
              {entry.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {entry.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      #{tag}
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
