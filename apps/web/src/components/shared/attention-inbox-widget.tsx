'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Inbox } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export function AttentionInboxWidget() {
  const { t } = useI18n();
  const { data } = useQuery({
    queryKey: ['attention-inbox', 5],
    queryFn: () => devtrackService.getAttentionInbox(5),
    staleTime: 60_000,
  });

  if (!data) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2.5">
        <div className="flex items-center gap-2">
          <Inbox className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-semibold">{t('pages.inbox.title')}</CardTitle>
          <Badge variant={data.totalCount > 0 ? 'development' : 'productive'}>
            {data.totalCount}
          </Badge>
        </div>
        <Button asChild size="sm" variant="ghost" className="h-7 text-xs">
          <Link href="/inbox">
            {t('pages.inbox.viewAll')}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {data.totalCount === 0 ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" />
            <span>{t('pages.inbox.allClearTitle')}</span>
          </div>
        ) : (
          <div className="space-y-2">
            {data.items.slice(0, 3).map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-elevated/30 px-3 py-2 text-xs transition-colors hover:border-primary/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {item.repositoryName} #{item.prNumber} — {item.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">{item.reason}</p>
                </div>
                <Badge
                  variant={item.severity === 'critical' ? 'distracting' : 'development'}
                  className="shrink-0"
                >
                  {t('codePages.inbox.daysShort', { count: item.ageDays })}
                </Badge>
              </a>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
