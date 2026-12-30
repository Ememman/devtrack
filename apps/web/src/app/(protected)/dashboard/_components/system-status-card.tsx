'use client';

import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import {
  ArrowsRotateRight,
  Clock,
  Database,
  Pulse,
  Server,
} from '@gravity-ui/icons';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';
import { useDashboardSystemOverview } from '../_common/use-dashboard';

export function SystemStatusCard() {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch, isFetching } =
    useDashboardSystemOverview();

  const health = data?.health;
  const dbConnected = health?.database.status === 'connected';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-4 w-4 text-primary" />
            {t('chrome.systemCard.title')}
          </CardTitle>
          <CardDescription>
            {t('chrome.systemCard.description')}
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <ArrowsRotateRight
            className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
          />
          {t('common.refresh')}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <LoadingSkeleton className="h-12" />
            <LoadingSkeleton className="h-12" />
            <LoadingSkeleton className="h-12" />
          </div>
        ) : isError || !health ? (
          <div className="rounded-lg border border-[color:var(--danger)]/35 bg-[color:var(--danger)]/10 p-3 text-xs text-[color:var(--danger)]">
            {t('chrome.systemCard.apiErrorBeforeCode')}{' '}
            <code className="font-mono">@devtrack/api</code>{' '}
            {t('chrome.systemCard.apiErrorAfterCode')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-lg border border-border bg-elevated/60 p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Pulse className="h-4 w-4 text-[color:var(--info)]" />
                <span>{t('chrome.systemCard.apiServer')}</span>
              </div>
              <StatusBadge
                label={t('chrome.systemCard.online')}
                variant="productive"
                dotClassName="bg-[color:var(--success)]"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-elevated/60 p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Database className="h-4 w-4 text-[color:var(--activity-background)]" />
                <span>{t('chrome.systemCard.mongodb')}</span>
              </div>
              <StatusBadge
                label={dbConnected ? t('chrome.systemCard.connected') : health.database.status}
                variant={dbConnected ? 'productive' : 'idle'}
                dotClassName={
                  dbConnected
                    ? 'bg-[color:var(--success)]'
                    : 'bg-[color:var(--warning)]'
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-elevated/60 p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{t('chrome.systemCard.scheduleTz')}</span>
              </div>
              <span className="font-mono text-xs text-foreground">
                {DEFAULT_WORKING_SCHEDULE.timezone}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
