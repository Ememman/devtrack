'use client';

import type { HealthStatus } from '@devtrack/shared-types';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, RefreshCw, WifiOff, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  apiRequest,
  subscribeApiWakingState,
  type ApiWakingState,
} from '@/lib/api-client';

export function SystemStatusBanner() {
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [browserOffline, setBrowserOffline] = useState(false);
  const [wakingState, setWakingState] = useState<ApiWakingState>({
    waking: false,
    attempt: 0,
    maxAttempts: 3,
  });

  useEffect(() => subscribeApiWakingState(setWakingState), []);

  useEffect(() => {
    const syncOnline = () => setBrowserOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => apiRequest<HealthStatus>('/health', { skipAuth: true }),
    refetchInterval: 120_000,
    retry: 1,
    staleTime: 60_000,
  });

  if (browserOffline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--warning)]/35 bg-[color:var(--warning)]/12 px-4 py-2 text-xs text-foreground"
      >
        <div className="flex items-center gap-2">
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-[color:var(--warning)]" />
          <span>
            <strong>You are offline.</strong> Cached views remain visible; changes will sync once connectivity returns.
          </span>
        </div>
      </div>
    );
  }

  if (wakingState.waking || isError) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--warning)]/35 bg-[color:var(--warning)]/10 px-4 py-2 text-xs text-foreground"
      >
        <div className="flex items-center gap-2">
          <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin motion-reduce:animate-none text-[color:var(--warning)]" />
          <span>
            <strong>
              Waking the API server
              {wakingState.attempt > 1
                ? ` (retry ${wakingState.attempt}/${wakingState.maxAttempts})`
                : ''}
              …
            </strong>{' '}
            Render free-tier instances take ~20–40s on cold start.
          </span>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-medium hover:bg-elevated disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isFetching ? 'animate-spin motion-reduce:animate-none' : ''}`} />
          {isFetching ? 'Checking…' : 'Retry'}
        </button>
      </div>
    );
  }

  if (!data) return null;

  if (data.status === 'degraded' && dismissedKey !== 'degraded') {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--danger)]/35 bg-[color:var(--danger)]/10 px-4 py-2 text-xs text-foreground"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[color:var(--danger)]" />
          <span>
            <strong>Database connectivity degraded</strong> ({data.database.status}). Some metrics may be temporarily unavailable.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium hover:bg-elevated"
          >
            Recheck
          </button>
          <button
            type="button"
            aria-label="Dismiss status banner"
            onClick={() => setDismissedKey('degraded')}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (data.sync?.stale && dismissedKey !== 'stale-sync') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/25 bg-primary/8 px-4 py-1.5 text-xs text-foreground"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>
            GitHub sync is over {data.sync.staleThresholdMinutes}m old.{' '}
            <Link href="/settings#github" className="font-semibold text-primary underline-offset-2 hover:underline">
              Trigger a sync in Settings
            </Link>
            .
          </span>
        </div>
        <button
          type="button"
          aria-label="Dismiss sync notice"
          onClick={() => setDismissedKey('stale-sync')}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return null;
}
