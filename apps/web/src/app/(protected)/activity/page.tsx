'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

const SOURCES = ['', 'github', 'desktop', 'browser', 'journal', 'focus'] as const;

export default function ActivityPage() {
  const [date, setDate] = useState('');
  const [source, setSource] = useState<string>('');

  const { data: events, isLoading } = useQuery({
    queryKey: ['timeline', date, source],
    queryFn: () =>
      devtrackService.getTimeline({
        date: date || undefined,
        source: source || undefined,
      }),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Daily Activity Timeline"
        description="Chronological stream combining GitHub events, desktop activity, browser domains, journal entries, and focus sessions."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-44"
        />
        <div className="flex flex-wrap gap-1.5">
          {SOURCES.map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => setSource(s)}
              className={`rounded-full border px-3 py-1 text-xs capitalize transition-colors cursor-pointer ${
                source === s
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {s || 'All Sources'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <LoadingSkeleton className="h-16" />
          <LoadingSkeleton className="h-16" />
          <LoadingSkeleton className="h-16" />
        </div>
      ) : !events || events.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No tracked activities found for this filter yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {events.map((ev) => (
            <Card key={ev.id} className="border-border/70 bg-card/80">
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {new Date(ev.occurredAt).toLocaleString()}
                    </span>
                    <Badge
                      variant={
                        ev.category === 'productive'
                          ? 'productive'
                          : ev.category === 'distracting'
                            ? 'distracting'
                            : ev.category === 'idle'
                              ? 'idle'
                              : ev.source === 'github'
                                ? 'development'
                                : 'neutral'
                      }
                    >
                      {ev.source} · {ev.category ?? ev.type}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-foreground">{ev.title}</p>
                  {ev.subtitle ? (
                    <p className="text-xs text-muted-foreground">{ev.subtitle}</p>
                  ) : null}
                </div>
                {ev.durationSeconds ? (
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatDurationSeconds(ev.durationSeconds)}
                  </span>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
