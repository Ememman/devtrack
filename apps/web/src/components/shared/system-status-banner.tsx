'use client';

import type { HealthStatus } from '@devtrack/shared-types';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, WifiOff, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api-client';
import { useI18n } from '@/providers/i18n-provider';

export function SystemStatusBanner() {
  const { t } = useI18n();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [browserOffline, setBrowserOffline] = useState(false);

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

  // Quietly wakes and monitors the API in the background without displaying a cold-start banner
  const { data, refetch } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => apiRequest<HealthStatus>('/health', { skipAuth: true }),
    refetchInterval: 120_000,
    retry: 2,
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
            <strong>{t('chrome.statusBanner.offlineStrong')}</strong>{' '}
            {t('chrome.statusBanner.offlineRest')}
          </span>
        </div>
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
            <strong>{t('chrome.statusBanner.degradedStrong')}</strong> ({data.database.status}).{' '}
            {t('chrome.statusBanner.degradedRest')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium hover:bg-elevated"
          >
            {t('chrome.statusBanner.recheck')}
          </button>
          <button
            type="button"
            aria-label={t('chrome.statusBanner.dismissAria')}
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
            {t('chrome.statusBanner.stalePrefix', {
              minutes: data.sync.staleThresholdMinutes,
            })}{' '}
            <Link href="/settings#github" className="font-semibold text-primary underline-offset-2 hover:underline">
              {t('chrome.statusBanner.triggerSyncLink')}
            </Link>
            .
          </span>
        </div>
        <button
          type="button"
          aria-label={t('chrome.statusBanner.dismissSyncAria')}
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
