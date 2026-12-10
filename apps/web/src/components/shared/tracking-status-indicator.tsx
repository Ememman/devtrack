import type { TrackingStatus } from '@devtrack/shared-types';
import { StatusBadge } from './status-badge';

const STATUS_META: Record<
  TrackingStatus,
  {
    label: string;
    shortLabel: string;
    variant: 'productive' | 'neutral' | 'idle' | 'distracting' | 'development';
    dot: string;
  }
> = {
  tracking_active: {
    label: 'Tracking Active',
    shortLabel: 'Active',
    variant: 'productive',
    dot: 'bg-[color:var(--success)]',
  },
  outside_scheduled_hours: {
    label: 'Outside Scheduled Hours',
    shortLabel: 'Outside Hrs',
    variant: 'neutral',
    dot: 'bg-muted-foreground',
  },
  paused: {
    label: 'Paused',
    shortLabel: 'Paused',
    variant: 'idle',
    dot: 'bg-[color:var(--warning)]',
  },
  idle: {
    label: 'Idle',
    shortLabel: 'Idle',
    variant: 'idle',
    dot: 'bg-[color:var(--warning)]',
  },
  companion_offline: {
    label: 'Desktop Companion Offline',
    shortLabel: 'Offline',
    variant: 'neutral',
    dot: 'bg-muted-foreground',
  },
  synchronizing: {
    label: 'Synchronizing',
    shortLabel: 'Syncing',
    variant: 'development',
    dot: 'bg-[color:var(--info)] animate-pulse',
  },
  sync_error: {
    label: 'Sync Error',
    shortLabel: 'Sync Error',
    variant: 'distracting',
    dot: 'bg-[color:var(--danger)]',
  },
};

interface TrackingStatusIndicatorProps {
  status?: TrackingStatus;
}

export function TrackingStatusIndicator({
  status = 'companion_offline',
}: TrackingStatusIndicatorProps) {
  const meta = STATUS_META[status];
  return (
    <StatusBadge
      label={meta.label}
      shortLabel={meta.shortLabel}
      variant={meta.variant}
      dotClassName={meta.dot}
    />
  );
}
