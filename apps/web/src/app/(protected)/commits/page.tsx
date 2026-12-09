'use client';

import { useQuery } from '@tanstack/react-query';
import { ExternalLink, GitCommitHorizontal } from 'lucide-react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export default function CommitsPage() {
  const { data: commits, isLoading } = useQuery({
    queryKey: ['commits'],
    queryFn: () => devtrackService.listCommits(100),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Commits"
        description="Complete tracked commit history collected 24/7 from your connected GitHub repositories."
      />

      {isLoading ? (
        <LoadingSkeleton className="h-48" />
      ) : !commits?.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No commits synchronized yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {commits.map((c) => (
            <Card key={c.id} className="border-border/70 bg-card/80">
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <GitCommitHorizontal className="h-4 w-4 shrink-0 text-sky-400" />
                    <p className="truncate text-sm font-medium text-foreground">{c.message}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{c.repositoryName}</Badge>
                    <span className="font-mono">{c.sha.slice(0, 7)}</span>
                    <span>{new Date(c.committedAt).toLocaleString()}</span>
                  </div>
                </div>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                >
                  View <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
