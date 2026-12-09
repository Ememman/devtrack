'use client';

import { useQuery } from '@tanstack/react-query';
import { CircleDot, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export default function IssuesPage() {
  const [status, setStatus] = useState('');
  const { data: issues, isLoading } = useQuery({
    queryKey: ['issues', status],
    queryFn: () => devtrackService.listIssues(status || undefined),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Issues"
        description="Track issues created, assigned, commented on, and closed across repositories."
      />

      <div className="flex gap-2">
        {['', 'open', 'closed'].map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => setStatus(s)}
            className={`rounded-full border px-3 py-1 text-xs capitalize ${
              status === s
                ? 'border-sky-500 bg-sky-500/15 text-sky-400'
                : 'border-border text-muted-foreground'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton className="h-48" />
      ) : !issues?.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No issues recorded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {issues.map((iss) => (
            <Card key={iss.id} className="border-border/70 bg-card/80">
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CircleDot className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm font-medium text-foreground">
                      #{iss.issueNumber} {iss.title}
                    </span>
                    <Badge variant={iss.status === 'closed' ? 'productive' : 'idle'}>
                      {iss.status}
                    </Badge>
                    <Badge variant="outline">{iss.role}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {iss.repositoryName} · Opened {new Date(iss.openedAt).toLocaleDateString()}
                  </p>
                </div>
                <a
                  href={iss.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                >
                  GitHub <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
