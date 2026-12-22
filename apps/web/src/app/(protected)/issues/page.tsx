'use client';

import { ArrowUpRightFromSquare, Bug, Magnifier } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { PaginationBar } from '@/components/shared/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function IssuesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const { data, isLoading } = useQuery({
    queryKey: ['issues', search, status, page, limit],
    queryFn: () =>
      devtrackService.listIssues({
        search: search || undefined,
        status: status || undefined,
        page,
        limit,
      }),
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker="GitHub"
        title="Issues"
        backLink={{ href: '/repositories', label: 'Repositories' }}
        quickLinks={[
          { href: '/pull-requests', label: 'Pull Requests' },
          { href: '/commits', label: 'Commits' },
        ]}
        badge={
          data ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {data.total} total
            </Badge>
          ) : null
        }
        description="Personal & collaborator repository issues."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Magnifier className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search issues or repo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5">
          {['', 'open', 'closed'].map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                status === s
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-elevated/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton className="h-48" />
      ) : !data?.items.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No issues found for this filter.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2.5">
            {data.items.map((iss) => (
              <Card
                key={iss.id}
                className="transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
              >
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Bug className="h-4 w-4 shrink-0 text-[color:var(--success)]" />
                      <span className="truncate text-sm font-medium text-foreground">
                        #{iss.issueNumber} {iss.title}
                      </span>
                      <Badge variant={iss.status === 'closed' ? 'productive' : 'idle'}>
                        {iss.status}
                      </Badge>
                      <Badge variant="outline">{iss.role}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {iss.repositoryName} · Opened{' '}
                      {new Date(iss.openedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <a
                    href={iss.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
                  >
                    GitHub <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>

          <PaginationBar
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            limit={data.limit}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        </>
      )}
    </div>
  );
}
