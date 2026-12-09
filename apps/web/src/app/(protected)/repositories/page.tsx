'use client';

import { ArrowUpRightFromSquare, CodeFork, FolderCode, Star } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function RepositoriesPage() {
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['repositories', search, visibility],
    queryFn: () =>
      devtrackService.listRepositories({
        search: search || undefined,
        visibility: visibility || undefined,
      }),
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Repositories"
        description="Synchronized public and private GitHub repositories with language metadata."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search repositories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        {['', 'public', 'private'].map((v) => (
          <button
            key={v || 'all'}
            type="button"
            onClick={() => setVisibility(v)}
            className={`rounded-full border px-3 py-1 text-xs capitalize cursor-pointer ${
              visibility === v
                ? 'border-primary bg-primary/14 text-primary'
                : 'border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {v || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <LoadingSkeleton className="h-40" />
          <LoadingSkeleton className="h-40" />
          <LoadingSkeleton className="h-40" />
        </div>
      ) : !data?.items.length ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No repositories synchronized yet. Connect your GitHub account in{' '}
            <Link href="/settings" className="text-primary hover:underline">
              Settings
            </Link>{' '}
            and run a sync.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((repo) => (
            <Card key={repo.id} className="transition-colors hover:border-primary/50">
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/repositories/${repo.id}`}
                    className="flex items-center gap-2 font-semibold text-foreground hover:text-primary"
                  >
                    <FolderCode className="h-4 w-4 text-primary" />
                    <span className="truncate">{repo.name}</span>
                  </Link>
                  <Badge variant={repo.visibility === 'private' ? 'idle' : 'development'}>
                    {repo.visibility}
                  </Badge>
                </div>
                <CardDescription className="line-clamp-2 text-xs">
                  {repo.description || 'No description provided.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-3">
                  {repo.primaryLanguage ? (
                    <Badge variant="outline">{repo.primaryLanguage}</Badge>
                  ) : null}
                  <span className="flex items-center gap-1">
                    <Star className="h-3.5 w-3.5" /> {repo.stars}
                  </span>
                  <span className="flex items-center gap-1">
                    <CodeFork className="h-3.5 w-3.5" /> {repo.forks}
                  </span>
                </div>
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-primary"
                  aria-label={`Open ${repo.name} on GitHub`}
                >
                  <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
