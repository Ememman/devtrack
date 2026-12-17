import type { ActivityClassification } from '@devtrack/shared-types';
import {
  formatDateKeyInTimeZone,
  getDayBoundsInTimeZone,
  safeTimeZone,
} from '@devtrack/shared-utils';

export const FOCUS_SCORE_VERSION = 'v1' as const;

export interface TimeSegmentLike {
  segmentId?: string;
  source: 'desktop' | 'browser';
  appName: string;
  domain?: string;
  classification: ActivityClassification;
  isBackgroundAudio?: boolean;
  isIdle?: boolean;
  isManual?: boolean;
  startedAt: Date;
  endedAt: Date;
  durationSeconds?: number;
}

export interface ResolvedSegment extends TimeSegmentLike {
  startedAt: Date;
  endedAt: Date;
  durationSeconds: number;
}

/**
 * Deterministic overlap precedence for foreground segments:
 *   40: Manual entry (`isManual: true`) — explicit user correction always wins
 *   30: Browser extension domain (`source === 'browser' && domain`) — beats generic browser executable
 *   20: Active desktop foreground (`source === 'desktop' && !isIdle`)
 *   10: Idle (`isIdle || classification === 'idle'`)
 *
 * Tie-breakers (e.g. simultaneous multi-device active segments):
 *   1. Most recently started segment (`startedAt` desc)
 *   2. Lexicographically smallest `segmentId` (fully deterministic)
 */
export function getSegmentPriority(seg: TimeSegmentLike): number {
  if (seg.isManual) return 40;
  if (seg.isIdle || seg.classification === 'idle') return 10;
  if (seg.source === 'browser' && seg.domain) return 30;
  return 20;
}

function comparePrecedence(a: TimeSegmentLike, b: TimeSegmentLike): number {
  const prioDiff = getSegmentPriority(b) - getSegmentPriority(a);
  if (prioDiff !== 0) return prioDiff;
  const startDiff = b.startedAt.getTime() - a.startedAt.getTime();
  if (startDiff !== 0) return startDiff;
  return (a.segmentId ?? '').localeCompare(b.segmentId ?? '');
}

function resolveIntervalMs(seg: TimeSegmentLike): { s: number; e: number } | null {
  const s = new Date(seg.startedAt).getTime();
  if (Number.isNaN(s)) return null;
  const rawEnd = seg.endedAt ? new Date(seg.endedAt).getTime() : Number.NaN;
  const e =
    !Number.isNaN(rawEnd) && rawEnd > s
      ? rawEnd
      : s + Math.max(0, seg.durationSeconds ?? 0) * 1000;
  if (e <= s) return null;
  return { s, e };
}

/**
 * Clips segments to [rangeStart, rangeEnd] (exclusive of zero-length results).
 * Handles midnight-spanning and multi-day segments accurately without dropping or over-counting.
 */
export function clipSegmentsToBounds<T extends TimeSegmentLike>(
  segments: T[],
  rangeStart: Date,
  rangeEnd: Date,
): Array<T & { startedAt: Date; endedAt: Date; durationSeconds: number }> {
  const minMs = rangeStart.getTime();
  const maxMs = rangeEnd.getTime();
  const clipped: Array<T & { startedAt: Date; endedAt: Date; durationSeconds: number }> = [];

  for (const seg of segments) {
    const bounds = resolveIntervalMs(seg);
    if (!bounds) continue;
    const s = Math.max(minMs, bounds.s);
    const e = Math.min(maxMs, bounds.e);
    if (e <= s) continue;
    clipped.push({
      ...seg,
      startedAt: new Date(s),
      endedAt: new Date(e),
      durationSeconds: Math.round((e - s) / 1000),
    });
  }
  return clipped;
}

/**
 * Resolves all overlapping foreground intervals via an exact sweep-line partition.
 * - Background audio segments (`isBackgroundAudio: true`) are returned untouched in `background`.
 * - Foreground segments are partitioned into strictly non-overlapping intervals where the
 *   highest-precedence segment owns each sub-interval.
 * - Adjacent sub-intervals owned by the exact same segment are coalesced.
 */
export function resolveForegroundOverlaps<T extends TimeSegmentLike>(
  segments: T[],
): {
  foreground: Array<T & { startedAt: Date; endedAt: Date; durationSeconds: number }>;
  background: Array<T & { startedAt: Date; endedAt: Date; durationSeconds: number }>;
} {
  const background: Array<T & { startedAt: Date; endedAt: Date; durationSeconds: number }> = [];
  const fgInput: Array<T & { _startMs: number; _endMs: number }> = [];

  for (const seg of segments) {
    const bounds = resolveIntervalMs(seg);
    if (!bounds) continue;
    const { s, e } = bounds;

    if (seg.isBackgroundAudio) {
      background.push({
        ...seg,
        startedAt: new Date(s),
        endedAt: new Date(e),
        durationSeconds: Math.round((e - s) / 1000),
      });
    } else {
      fgInput.push({ ...seg, startedAt: new Date(s), endedAt: new Date(e), _startMs: s, _endMs: e });
    }
  }

  if (fgInput.length === 0) {
    return { foreground: [], background };
  }

  const pointSet = new Set<number>();
  for (const seg of fgInput) {
    pointSet.add(seg._startMs);
    pointSet.add(seg._endMs);
  }
  const points = Array.from(pointSet).sort((a, b) => a - b);

  const resolved: Array<T & { startedAt: Date; endedAt: Date; durationSeconds: number }> = [];

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (b <= a) continue;

    let winner: (T & { _startMs: number; _endMs: number }) | null = null;
    for (const seg of fgInput) {
      if (seg._startMs <= a && seg._endMs >= b) {
        if (!winner || comparePrecedence(seg, winner) < 0) {
          winner = seg;
        }
      }
    }
    if (!winner) continue;

    const prev = resolved[resolved.length - 1];
    const sameOwner =
      prev &&
      prev.endedAt.getTime() === a &&
      prev.segmentId === winner.segmentId &&
      prev.appName === winner.appName &&
      prev.domain === winner.domain &&
      prev.classification === winner.classification &&
      Boolean(prev.isManual) === Boolean(winner.isManual);

    if (sameOwner) {
      prev.endedAt = new Date(b);
      prev.durationSeconds = Math.round((b - prev.startedAt.getTime()) / 1000);
    } else {
      const { _startMs: _s, _endMs: _e, ...rest } = winner;
      resolved.push({
        ...(rest as unknown as T),
        startedAt: new Date(a),
        endedAt: new Date(b),
        durationSeconds: Math.round((b - a) / 1000),
      });
    }
  }

  return {
    foreground: resolved.filter((r) => r.durationSeconds > 0),
    background,
  };
}

/**
 * Splits a single segment across local civil midnight boundaries in `timeZone`
 * (including 23h/25h DST days and 30/45-minute offset zones).
 */
export function splitSegmentByLocalDay<T extends TimeSegmentLike>(
  seg: T,
  timeZone: string,
): Array<{ dateKey: string; segment: T & { startedAt: Date; endedAt: Date; durationSeconds: number } }> {
  const tz = safeTimeZone(timeZone);
  const segStart = new Date(seg.startedAt).getTime();
  const segEnd = new Date(seg.endedAt).getTime();
  if (Number.isNaN(segStart) || Number.isNaN(segEnd) || segEnd <= segStart) return [];

  const slices: Array<{
    dateKey: string;
    segment: T & { startedAt: Date; endedAt: Date; durationSeconds: number };
  }> = [];

  let cursor = segStart;
  let guard = 0;
  while (cursor < segEnd && guard < 400) {
    guard++;
    const dateKey = formatDateKeyInTimeZone(new Date(cursor), tz);
    const { end } = getDayBoundsInTimeZone(dateKey, tz);
    const sliceEnd = Math.min(segEnd, end.getTime() + 1);
    if (sliceEnd > cursor) {
      const dur = Math.round((sliceEnd - cursor) / 1000);
      if (dur > 0) {
        slices.push({
          dateKey,
          segment: {
            ...seg,
            startedAt: new Date(cursor),
            endedAt: new Date(sliceEnd),
            durationSeconds: dur,
          },
        });
      }
    }
    cursor = sliceEnd;
  }

  return slices;
}

export interface FocusScoreV1Input {
  /** Tracked-only productive seconds (manual entries are excluded from Focus Score) */
  trackedProductiveSeconds: number;
  /** Tracked-only active foreground seconds (productive + distracting + neutral + unclassified) */
  trackedActiveSeconds: number;
  /** Count of contiguous tracked productive blocks >= 25 minutes */
  deepWorkBlocksCount: number;
  /** Count of foreground app/domain switches among tracked segments */
  contextSwitches: number;
}

export interface FocusScoreV1Result {
  version: typeof FOCUS_SCORE_VERSION;
  score: number;
  components: {
    productiveRatio: number;
    baseScore: number;
    deepWorkBonus: number;
    switchesPerHour: number;
    switchPenalty: number;
  };
}

/**
 * Explicit, versioned Focus Score v1 formula.
 * Manual time entries MUST be excluded from inputs so Focus Score reflects real measured focus.
 */
export function computeFocusScoreV1(input: FocusScoreV1Input): FocusScoreV1Result {
  const active = Math.max(0, input.trackedActiveSeconds);
  const productive = Math.max(0, Math.min(active, input.trackedProductiveSeconds));
  const deepWorkBlocks = Math.max(0, Math.floor(input.deepWorkBlocksCount));
  const switches = Math.max(0, Math.floor(input.contextSwitches));

  if (active === 0) {
    return {
      version: FOCUS_SCORE_VERSION,
      score: 0,
      components: {
        productiveRatio: 0,
        baseScore: 0,
        deepWorkBonus: 0,
        switchesPerHour: 0,
        switchPenalty: 0,
      },
    };
  }

  const productiveRatio = productive / active;
  const baseScore = productiveRatio * 85;
  const deepWorkBonus = Math.min(15, deepWorkBlocks * 3);
  const switchesPerHour = switches / Math.max(0.5, active / 3600);
  const switchPenalty = Math.min(25, Math.round(switchesPerHour * 0.8));
  const score = Math.max(0, Math.min(100, Math.round(baseScore + deepWorkBonus - switchPenalty)));

  return {
    version: FOCUS_SCORE_VERSION,
    score,
    components: {
      productiveRatio: Math.round(productiveRatio * 1000) / 1000,
      baseScore: Math.round(baseScore * 10) / 10,
      deepWorkBonus,
      switchesPerHour: Math.round(switchesPerHour * 10) / 10,
      switchPenalty,
    },
  };
}
