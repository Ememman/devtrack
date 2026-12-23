'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { useQuery } from '@tanstack/react-query';
import { Code2, FolderGit2, GitBranch } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export function IdeTelemetryCard({ days = 7 }: { days?: number }) {
  const { t } = useI18n();
  const { data } = useQuery({
    queryKey: ['ide-telemetry-summary', days],
    queryFn: () => devtrackService.getIdeTelemetrySummary(days),
    staleTime: 60_000,
  });

  if (!data) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Code2 className="h-4 w-4 text-primary" />
              {t('pages.productivity.ideCard.title')}
            </CardTitle>
            <CardDescription>{t('pages.productivity.ideCard.subtitle')}</CardDescription>
          </div>
          <Badge variant={data.optInEnabled ? 'productive' : 'outline'}>
            {data.optInEnabled
              ? formatDurationSeconds(data.totalSeconds)
              : t('pages.productivity.ideCard.optInOff')}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {!data.optInEnabled ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/15 p-4 text-xs sm:flex-row sm:items-center">
            <p className="text-muted-foreground">{t('pages.productivity.ideCard.enableHint')}</p>
            <Button asChild size="sm" variant="outline">
              <Link href="/privacy">{t('pages.productivity.ideCard.openPrivacy')}</Link>
            </Button>
          </div>
        ) : data.totalSeconds === 0 ? (
          <p className="text-xs text-muted-foreground">{t('pages.productivity.ideCard.empty')}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <BucketColumn
              icon={<FolderGit2 className="h-3.5 w-3.5 text-primary" />}
              title={t('pages.productivity.ideCard.byProject')}
              items={data.byProject}
            />
            <BucketColumn
              icon={<Code2 className="h-3.5 w-3.5 text-primary" />}
              title={t('pages.productivity.ideCard.byLanguage')}
              items={data.byLanguage}
            />
            <BucketColumn
              icon={<GitBranch className="h-3.5 w-3.5 text-primary" />}
              title={t('pages.productivity.ideCard.byBranch')}
              items={data.byBranch}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BucketColumn({
  icon,
  title,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  items: Array<{ name: string; seconds: number; percentage: number }>;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-border bg-elevated/30 p-3.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        {icon}
        <span>{title}</span>
      </div>
      {items.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">—</p>
      ) : (
        <div className="space-y-2">
          {items.slice(0, 6).map((item) => (
            <div key={item.name} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-foreground">{item.name}</span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {formatDurationSeconds(item.seconds)} ({item.percentage}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.min(100, item.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
