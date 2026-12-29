import { describe, expect, it } from 'vitest';
import { COMMAND_PALETTE_TOOLS, NAVIGATION_GROUPS } from '@/constants/navigation';
import {
  formatLastSyncRelative,
  hasEnoughProductivityData,
  MIN_SCORE_ACTIVE_SECONDS,
} from './trust-metrics';

describe('Phase 2 navigation grouping and trust helpers', () => {
  it('groups sidebar navigation into Today, Code, Time, Journey, and Recaps', () => {
    expect(NAVIGATION_GROUPS.map((g) => g.id)).toEqual([
      'today',
      'code',
      'time',
      'journey',
      'recaps',
    ]);
  });

  it('moves Snippets Vault and Dev Toolbox out of the sidebar into Ctrl+K tools', () => {
    const sidebarHrefs = NAVIGATION_GROUPS.flatMap((g) => g.items.map((i) => i.href));
    expect(sidebarHrefs).not.toContain('/snippets');
    expect(sidebarHrefs).not.toContain('/toolbox');

    const paletteHrefs = COMMAND_PALETTE_TOOLS.map((i) => i.href);
    expect(paletteHrefs).toEqual(['/snippets', '/toolbox']);
  });

  it('requires at least MIN_SCORE_ACTIVE_SECONDS (5m) before showing a productivity score', () => {
    expect(hasEnoughProductivityData(undefined)).toBe(false);
    expect(hasEnoughProductivityData(null)).toBe(false);
    expect(hasEnoughProductivityData(0)).toBe(false);
    expect(hasEnoughProductivityData(MIN_SCORE_ACTIVE_SECONDS - 1)).toBe(false);
    expect(hasEnoughProductivityData(MIN_SCORE_ACTIVE_SECONDS)).toBe(true);
    expect(hasEnoughProductivityData(3600)).toBe(true);
  });

  it('formats last sync timestamps accurately', () => {
    const now = Date.parse('2026-12-29T12:00:00.000Z');
    expect(formatLastSyncRelative(null, now)).toBe('Not synced yet');
    expect(formatLastSyncRelative('invalid-date', now)).toBe('Not synced yet');
    expect(formatLastSyncRelative('2026-12-29T11:59:30.000Z', now)).toBe('Synced just now');
    expect(formatLastSyncRelative('2026-12-29T11:45:00.000Z', now)).toBe('Synced 15m ago');
    expect(formatLastSyncRelative('2026-12-29T09:00:00.000Z', now)).toBe('Synced 3h ago');
    expect(formatLastSyncRelative('2026-12-27T12:00:00.000Z', now)).toBe('Synced 2d ago');
  });
});
