'use client';

import { ArrowUpRightFromSquare, CodePullRequest } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export default function PullRequestsPage() {
  const [status, setStatus] = useState('');
  const { data: prs, isLoading } = useQuery({
    queryKey: ['pull-requests', status],
    queryFn: () => devtrackService.listPullRequests(status || undefined),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Pull Requests"
        description="Track opened, reviewed, merged, and closed pull requests across your repositories."
      />

      <div className="flex gap-2">
        {['', 'open', 'merged', 'closed'].map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => setStatus(s)}
            className={`rounded-full border px-3 py-1 text-xs capitalize cursor-pointer ${
              status === s
                ? 'border-primary bg-primary/14 text-primary'
                : 'border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton className="h-48" />
      ) : !prs?.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No pull requests recorded for this filter yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {prs.map((pr) => (
            <Card key={pr.id}>
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CodePullRequest className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">
                      #{pr.prNumber} {pr.title}
                    </span>
                    <Badge
                      variant={
                        pr.status === 'merged'
                          ? 'wrapped'
                          : pr.status === 'open'
                            ? 'productive'
                            : 'neutral'
                      }
                    >
                      {pr.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {pr.repositoryName} · Opened {new Date(pr.openedAt).toLocaleDateString()}
                  </p>
                </div>
                <a
                  href={pr.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  GitHub <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
