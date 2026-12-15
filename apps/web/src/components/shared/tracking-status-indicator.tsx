'use client';

import type { TrackingStatus } from '@devtrack/shared-types';
import Link from 'next/link';
import { StatusBadge } from './status-badge';

const STATUS_META: Record<
  TrackingStatus,
  {
    label: string;
    shortLabel: string;
    reason: string;
    fixHref: string;
    variant: 'productive' | 'neutral' | 'idle' | 'distracting' | 'development';
    dot: string;
  }
> = {
  tracking_active: {
    label: 'Tracking Active',
    shortLabel: 'Active',
    reason: 'Electron companion is actively recording foreground usage within your schedule.',
    fixHref: '/settings#devices',
    variant: 'productive',
    dot: 'bg-[color:var(--success)]',
  },
  outside_scheduled_hours: {
    label: 'Outside Scheduled Hours',
    shortLabel: 'Outside Hrs',
    reason: 'Desktop tracking is paused outside your configured working hours. GitHub stays 24/7. Click to edit schedule.',
    fixHref: '/settings#schedule',
    variant: 'neutral',
    dot: 'bg-muted-foreground',
  },
  paused: {
    label: 'Paused',
    shortLabel: 'Paused',
    reason: 'Desktop tracking is manually paused (Ctrl+Shift+P). Click to resume in Settings.',
    fixHref: '/settings#schedule',
    variant: 'idle',
    dot: 'bg-[color:var(--warning)]',
  },
  idle: {
    label: 'Idle',
    shortLabel: 'Idle',
    reason: 'Computer idle threshold reached. Idle time is never counted as productive or distracting.',
    fixHref: '/settings#schedule',
    variant: 'idle',
    dot: 'bg-[color:var(--warning)]',
  },
  companion_offline: {
    label: 'Desktop Companion Offline',
    shortLabel: 'Offline',
    reason: 'No recent heartbeat from the Electron companion. Launch it or register a device in Settings.',
    fixHref: '/settings#devices',
    variant: 'neutral',
    dot: 'bg-muted-foreground',
  },
  synchronizing: {
    label: 'Synchronizing',
    shortLabel: 'Syncing',
    reason: 'Uploading queued desktop/browser segments to the API.',
    fixHref: '/settings#devices',
    variant: 'development',
    dot: 'bg-[color:var(--info)] animate-pulse',
  },
  sync_error: {
    label: 'Sync Error',
    shortLabel: 'Sync Error',
    reason: 'Last companion sync failed; segments are safely queued offline. Click to inspect device pairing.',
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
  const meta = STATUS_META[status];
  const syncNote = lastHeartbeatAt
    ? ` Last sync: ${new Date(lastHeartbeatAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
    : '';
  return (
    <Link
      href={meta.fixHref}
      title={`${meta.reason}${syncNote}`}
      aria-label={`${meta.label}. ${meta.reason}${syncNote}`}
      className="inline-flex rounded-full transition-opacity hover:opacity-85"
    >
      <StatusBadge
        label={meta.label}
        shortLabel={meta.shortLabel}
        variant={meta.variant}
        dotClassName={meta.dot}
      />
    </Link>
  );
}
