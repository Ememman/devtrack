'use client';

import type { TrackingStatus } from '@devtrack/shared-types';
import Link from 'next/link';
import { useI18n } from '@/providers/i18n-provider';
import { StatusBadge } from './status-badge';

const STATUS_META: Record<
  TrackingStatus,
  {
    labelKey: string;
    shortLabelKey: string;
    reasonKey: string;
    fixHref: string;
    variant: 'productive' | 'neutral' | 'idle' | 'distracting' | 'development';
    dot: string;
  }
> = {
  tracking_active: {
    labelKey: 'chrome.tracking.activeLabel',
    shortLabelKey: 'chrome.tracking.activeShort',
    reasonKey: 'chrome.tracking.activeReason',
    fixHref: '/settings#devices',
    variant: 'productive',
    dot: 'bg-[color:var(--success)]',
  },
  outside_scheduled_hours: {
    labelKey: 'chrome.tracking.outsideLabel',
    shortLabelKey: 'chrome.tracking.outsideShort',
    reasonKey: 'chrome.tracking.outsideReason',
    fixHref: '/settings#schedule',
    variant: 'neutral',
    dot: 'bg-muted-foreground',
  },
  paused: {
    labelKey: 'chrome.tracking.pausedLabel',
    shortLabelKey: 'chrome.tracking.pausedShort',
    reasonKey: 'chrome.tracking.pausedReason',
    fixHref: '/settings#schedule',
    variant: 'idle',
    dot: 'bg-[color:var(--warning)]',
  },
  idle: {
    labelKey: 'chrome.tracking.idleLabel',
    shortLabelKey: 'chrome.tracking.idleShort',
    reasonKey: 'chrome.tracking.idleReason',
    fixHref: '/settings#schedule',
    variant: 'idle',
    dot: 'bg-[color:var(--warning)]',
  },
  companion_offline: {
    labelKey: 'chrome.tracking.offlineLabel',
    shortLabelKey: 'chrome.tracking.offlineShort',
    reasonKey: 'chrome.tracking.offlineReason',
    fixHref: '/settings#devices',
    variant: 'neutral',
    dot: 'bg-muted-foreground',
  },
  synchronizing: {
    labelKey: 'chrome.tracking.syncingLabel',
    shortLabelKey: 'chrome.tracking.syncingShort',
    reasonKey: 'chrome.tracking.syncingReason',
    fixHref: '/settings#devices',
    variant: 'development',
    dot: 'bg-[color:var(--info)] animate-pulse',
  },
  sync_error: {
    labelKey: 'chrome.tracking.syncErrorLabel',
    shortLabelKey: 'chrome.tracking.syncErrorShort',
    reasonKey: 'chrome.tracking.syncErrorReason',
    fixHref: '/settings#devices',
    variant: 'distracting',
    dot: 'bg-[color:var(--danger)]',
  },
};

interface TrackingStatusIndicatorProps {
  status?: TrackingStatus;
  lastHeartbeatAt?: string | null;
}

export function TrackingStatusIndicator({
  status = 'companion_offline',
  lastHeartbeatAt,
}: TrackingStatusIndicatorProps) {
  const { t } = useI18n();
  const meta = STATUS_META[status];
  const label = t(meta.labelKey);
  const shortLabel = t(meta.shortLabelKey);
  const reason = t(meta.reasonKey);
  const syncNote = lastHeartbeatAt
    ? ` ${t('chrome.tracking.lastSync', {
        time: new Date(lastHeartbeatAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      })}`
    : '';
  return (
    <Link
      href={meta.fixHref}
      title={`${reason}${syncNote}`}
      aria-label={`${label}. ${reason}${syncNote}`}
      className="inline-flex rounded-full transition-opacity hover:opacity-85"
    >
      <StatusBadge
        label={label}
        shortLabel={shortLabel}
        variant={meta.variant}
        dotClassName={meta.dot}
      />
    </Link>
  );
}
