export const MIN_SCORE_ACTIVE_SECONDS = 300; // 5 minutes minimum tracked activity

/**
 * Returns true only when tracked active time meets the minimum threshold
 * required to display a meaningful Productivity / Focus score.
 */
export function hasEnoughProductivityData(totalActiveSeconds?: number | null): boolean {
  return typeof totalActiveSeconds === 'number' && totalActiveSeconds >= MIN_SCORE_ACTIVE_SECONDS;
}

/**
 * Formats an ISO timestamp into a concise human-readable relative sync label.
 */
export function formatLastSyncRelative(iso?: string | null, nowMs: number = Date.now()): string {
  if (!iso) return 'Not synced yet';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Not synced yet';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Synced just now';
  if (diffSec < 3600) return `Synced ${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `Synced ${Math.floor(diffSec / 3600)}h ago`;
  return `Synced ${Math.floor(diffSec / 86_400)}d ago`;
}
