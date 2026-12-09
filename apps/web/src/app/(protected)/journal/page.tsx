'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Plus, TrashBin } from '@gravity-ui/icons';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function JournalPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('learned');
  const [tagsRaw, setTagsRaw] = useState('');

  const { data: entries } = useQuery({
    queryKey: ['journal', search],
    queryFn: () => devtrackService.listJournal({ search: search || undefined }),
  });

  const createEntry = useMutation({
    mutationFn: () =>
      devtrackService.createJournal({
        title,
        description,
        category,
        tags: tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setTagsRaw('');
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
        description="Document what you learned, solved, built, and plan to tackle next."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">New Journal Entry</CardTitle>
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
              options={[
                { value: 'learned', label: 'Learned' },
                { value: 'worked_on', label: 'Worked On' },
                { value: 'completed', label: 'Completed' },
                { value: 'challenge', label: 'Challenge' },
                { value: 'problem_solved', label: 'Problem Solved' },
                { value: 'reflection', label: 'Reflection' },
                { value: 'goal', label: 'Goal' },
              ]}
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Input
              placeholder="Tags (comma-separated, e.g., nestjs, mongodb, typescript)"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              className="max-w-md"
            />
            <Button
              type="button"
              disabled={!title.trim() || !description.trim() || createEntry.isPending}
              onClick={() => createEntry.mutate()}
            >
              <Plus className="h-4 w-4" /> Save Entry
            </Button>
          </div>
        </CardContent>
      </Card>

      <Input
        placeholder="Search journal entries..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      <div className="space-y-3">
        {(entries ?? []).map((entry) => (
          <Card key={entry.id} className="border-border/70 bg-card/80">
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">{entry.title}</CardTitle>
                  <Badge variant="development">{entry.category.replace('_', ' ')}</Badge>
                </div>
                <CardDescription className="mt-1 font-mono text-xs">
                  {new Date(entry.date).toLocaleDateString()}
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => deleteEntry.mutate(entry.id)}
              >
                <TrashBin className="h-4 w-4 text-[color:var(--danger)]" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="whitespace-pre-wrap text-sm text-foreground/90">
                {entry.description}
              </p>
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
