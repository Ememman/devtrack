'use client';

import {
  ArrowUpRightFromSquare,
  CodeFork,
  FolderCode,
  Magnifier,
  Star,
} from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { PaginationBar } from '@/components/shared/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function RepositoriesPage() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);

  const { data, isLoading } = useQuery({
    queryKey: ['repositories', search, visibility, page, limit],
    queryFn: () =>
      devtrackService.listRepositories({
        search: search || undefined,
        visibility: visibility || undefined,
        page,
        limit,
      }),
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.repositories.kicker')}
        title={t('pages.repositories.title')}
        badge={
          data ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {t('common.total', { count: data.total })}
            </Badge>
          ) : null
        }
        description={t('pages.repositories.description')}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Magnifier className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('codePages.repositories.searchPlaceholder')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['', 'public', 'private'] as const).map((v) => (
            <button
              key={v || 'all'}
              type="button"
              onClick={() => {
                setVisibility(v);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                visibility === v
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-elevated/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              {t(`codePages.repositories.visibility.${v || 'all'}`)}
            </button>
          ))}
        </div>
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
            {t('codePages.repositories.emptyBeforeLink')}{' '}
            <Link href="/settings" className="text-primary hover:underline">
              {t('nav.items.settings')}
            </Link>{' '}
            {t('codePages.repositories.emptyAfterLink')}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.items.map((repo) => (
              <Card
                key={repo.id}
                className="transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg"
              >
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/repositories/${repo.id}`}
                      className="flex min-w-0 items-center gap-2 font-semibold text-foreground hover:text-primary"
                    >
                      <FolderCode className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">{repo.name}</span>
                    </Link>
                    <Badge variant={repo.visibility === 'private' ? 'idle' : 'development'}>
                      {repo.visibility === 'public' || repo.visibility === 'private'
                        ? t(`codePages.repositories.visibility.${repo.visibility}`)
                        : repo.visibility}
                    </Badge>
                  </div>
                  {repo.description ? (
                    <CardDescription className="line-clamp-2 text-xs">
                      {repo.description}
                    </CardDescription>
                  ) : null}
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
                    aria-label={t('codePages.repositories.openOnGithubAria', { name: repo.name })}
                  >
                    <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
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
