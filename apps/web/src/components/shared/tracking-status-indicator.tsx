import type { TrackingStatus } from '@devtrack/shared-types';
import { StatusBadge } from './status-badge';

const STATUS_META: Record<
  TrackingStatus,
  {
    label: string;
    variant: 'productive' | 'neutral' | 'idle' | 'distracting' | 'development';
    dot: string;
  }
> = {
  tracking_active: {
    label: 'Tracking Active',
    variant: 'productive',
    dot: 'bg-emerald-400',
  },
  outside_scheduled_hours: {
    label: 'Outside Scheduled Hours',
    variant: 'neutral',
    dot: 'bg-zinc-400',
  },
  paused: {
    label: 'Paused',
    variant: 'idle',
    dot: 'bg-amber-400',
  },
  idle: {
    label: 'Idle',
    variant: 'idle',
    dot: 'bg-amber-400',
  },
  companion_offline: {
    label: 'Desktop Companion Offline',
    variant: 'neutral',
    dot: 'bg-zinc-500',
  },
  synchronizing: {
    label: 'Synchronizing',
    variant: 'development',
    dot: 'bg-sky-400 animate-pulse',
  },
  sync_error: {
    label: 'Sync Error',
    variant: 'distracting',
    dot: 'bg-rose-400',
  },
};

interface TrackingStatusIndicatorProps {
  /**
   * Per DevTrack specification: never display Tracking Active unless confirmed
   * by the Electron desktop companion. Defaults to 'companion_offline' in Phase 1.
   */
  status?: TrackingStatus;
}

export function TrackingStatusIndicator({
  status = 'companion_offline',
}: TrackingStatusIndicatorProps) {
  const meta = STATUS_META[status];
  return (
    <StatusBadge label={meta.label} variant={meta.variant} dotClassName={meta.dot} />
  );
}
