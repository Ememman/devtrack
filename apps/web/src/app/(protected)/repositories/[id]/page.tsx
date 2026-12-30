'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowUpRightFromSquare } from '@gravity-ui/icons';
import { useParams } from 'next/navigation';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function RepositoryDetailPage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ['repository', params.id],
    queryFn: () => devtrackService.getRepositoryDetail(params.id),
    enabled: Boolean(params.id),
  });

  if (isLoading || !data) {
    return <LoadingSkeleton className="h-64" />;
  }

  const { repository, commits, pullRequests, issues } = data;
  const languages = Object.entries(repository.languages ?? {});

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.repositoryDetail.kicker')}
        title={repository.fullName}
        description={repository.description || t('pages.repositoryDetail.description')}
        backLink={{ href: '/repositories', label: t('pages.repositoryDetail.backLabel') }}
        actions={
          <Button asChild variant="outline" size="sm">
            <a href={repository.url} target="_blank" rel="noreferrer">
              {t('pages.repositoryDetail.openOnGithub')} <ArrowUpRightFromSquare className="h-3.5 w-3.5" />
            </a>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant="development">
          {repository.visibility === 'public' || repository.visibility === 'private'
            ? t(`codePages.repositories.visibility.${repository.visibility}`)
            : repository.visibility}
        </Badge>
        <Badge variant="outline">
          {t('codePages.repositoryDetail.defaultBranch', { branch: repository.defaultBranch })}
        </Badge>
        {languages.map(([lang]) => (
          <Badge key={lang} variant="neutral">
            {lang}
          </Badge>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {t('codePages.repositoryDetail.recentCommits', { count: commits.length })}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {commits.length === 0 ? (
              <p className="text-muted-foreground">
                {t('codePages.repositoryDetail.noCommits')}
              </p>
            ) : (
              commits.slice(0, 15).map((c) => (
                <div key={c.sha} className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="truncate pr-3 text-foreground">{c.message}</span>
                  <span className="font-mono text-muted-foreground">{c.sha.slice(0, 7)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {t('codePages.repositoryDetail.prsAndIssues', {
                prCount: pullRequests.length,
                issueCount: issues.length,
              })}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {pullRequests.slice(0, 8).map((pr) => (
              <div key={pr.githubPrId} className="flex items-center justify-between border-b border-border/40 pb-2">
                <span className="truncate pr-3 text-foreground">
                  #{pr.prNumber} {pr.title}
                </span>
                <Badge variant={pr.status === 'merged' ? 'wrapped' : 'development'}>
                  {pr.status === 'open' || pr.status === 'merged' || pr.status === 'closed'
                    ? t(`codePages.status.${pr.status}`)
                    : pr.status}
                </Badge>
              </div>
            ))}
            {issues.slice(0, 8).map((iss) => (
              <div key={iss.githubIssueId} className="flex items-center justify-between border-b border-border/40 pb-2">
                <span className="truncate pr-3 text-foreground">
                  #{iss.issueNumber} {iss.title}
                </span>
                <Badge variant={iss.status === 'closed' ? 'productive' : 'idle'}>
                  {iss.status === 'open' || iss.status === 'closed'
                    ? t(`codePages.status.${iss.status}`)
                    : iss.status}
                </Badge>
              </div>
            ))}
            {pullRequests.length === 0 && issues.length === 0 ? (
              <p className="text-muted-foreground">
                {t('codePages.repositoryDetail.noPrsOrIssues')}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
