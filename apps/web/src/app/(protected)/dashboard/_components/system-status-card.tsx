'use client';

import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import { Activity, Clock, Database, RefreshCw, Server } from 'lucide-react';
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
import { useDashboardSystemOverview } from '../_common/use-dashboard';

export function SystemStatusCard() {
  const { data, isLoading, isError, refetch, isFetching } =
    useDashboardSystemOverview();

  const health = data?.health;
  const dbConnected = health?.database.status === 'connected';

  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-4 w-4 text-sky-400" />
            Platform Connectivity
          </CardTitle>
          <CardDescription>
            Live status from NestJS API and MongoDB connection
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-2">
            <LoadingSkeleton className="h-10 w-full" />
            <LoadingSkeleton className="h-10 w-full" />
          </div>
        ) : isError || !health ? (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            Could not reach the NestJS backend API. Verify that{' '}
            <code className="font-mono">@devtrack/api</code> is running.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/60 p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Activity className="h-4 w-4 text-sky-400" />
                <span>API Server</span>
              </div>
              <StatusBadge
                label="Online"
                variant="productive"
                dotClassName="bg-emerald-400"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/60 p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Database className="h-4 w-4 text-purple-400" />
                <span>MongoDB</span>
              </div>
              <StatusBadge
                label={dbConnected ? 'Connected' : health.database.status}
                variant={dbConnected ? 'productive' : 'idle'}
                dotClassName={dbConnected ? 'bg-emerald-400' : 'bg-amber-400'}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/60 p-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-4 w-4 text-zinc-400" />
                <span>Schedule TZ</span>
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
