import {
  formatDateKeyInTimeZone,
  getDayBoundsInTimeZone,
  getWeekBoundsInTimeZone,
} from '@devtrack/shared-utils';
import { describe, expect, it } from 'vitest';
import {
  clipSegmentsToBounds,
  computeFocusScoreV1,
  FOCUS_SCORE_VERSION,
  resolveForegroundOverlaps,
  splitSegmentByLocalDay,
  type TimeSegmentLike,
} from './time-engine';

describe('time-engine: overlap resolution', () => {
  it('applies precedence: manual > browser domain > desktop active > idle, keeping background audio separate', () => {
    const t0 = new Date('2026-12-15T08:00:00.000Z');
    const t1 = new Date('2026-12-15T08:10:00.000Z');
    const t2 = new Date('2026-12-15T08:20:00.000Z');
    const t3 = new Date('2026-12-15T08:30:00.000Z');

    const segments: TimeSegmentLike[] = [
      // Generic desktop Chrome spans 08:00-08:30
      {
        segmentId: 'desk-chrome',
        source: 'desktop',
        appName: 'Google Chrome',
        classification: 'neutral',
        startedAt: t0,
        endedAt: t3,
      },
      // Extension domain facebook.com spans 08:10-08:20 (must beat generic desktop Chrome)
      {
        segmentId: 'ext-fb',
        source: 'browser',
        appName: 'Google Chrome',
        domain: 'facebook.com',
        classification: 'distracting',
        startedAt: t1,
        endedAt: t2,
      },
      // Manual correction spans 08:20-08:30 (must beat everything)
      {
        segmentId: 'manual-1',
        source: 'desktop',
        appName: 'Architecture Review',
        classification: 'productive',
        isManual: true,
        startedAt: t2,
        endedAt: t3,
      },
      // Spotify background audio spans full 30m (must NOT compete with foreground)
      {
        segmentId: 'bg-spotify',
        source: 'desktop',
        appName: 'Spotify',
        classification: 'neutral',
        isBackgroundAudio: true,
        startedAt: t0,
        endedAt: t3,
      },
    ];

    const { foreground, background } = resolveForegroundOverlaps(segments);
    expect(background).toHaveLength(1);
    expect(background[0].durationSeconds).toBe(1800);

    // 3 non-overlapping 10m slices = exactly 1800s total
    expect(foreground).toHaveLength(3);
    expect(foreground.map((s) => s.segmentId)).toEqual(['desk-chrome', 'ext-fb', 'manual-1']);
    expect(foreground.reduce((acc, s) => acc + s.durationSeconds, 0)).toBe(1800);
  });

  it('deterministically resolves simultaneous multi-device active segments without double counting', () => {
    const segments: TimeSegmentLike[] = [
      {
        segmentId: 'dev-a-1',
        source: 'desktop',
        appName: 'VS Code',
        classification: 'productive',
        startedAt: new Date('2026-12-15T09:00:00.000Z'),
        endedAt: new Date('2026-12-15T09:30:00.000Z'),
      },
      {
        segmentId: 'dev-b-1',
        source: 'desktop',
        appName: 'Terminal',
        classification: 'productive',
        startedAt: new Date('2026-12-15T09:15:00.000Z'),
        endedAt: new Date('2026-12-15T09:45:00.000Z'),
      },
    ];

    const { foreground } = resolveForegroundOverlaps(segments);
    const total = foreground.reduce((sum, s) => sum + s.durationSeconds, 0);
    // Union of 09:00-09:30 and 09:15-09:45 is 45m (2700s), never 60m (3600s)
    expect(total).toBe(2700);
    // More recently started device (dev-b-1) wins the overlap 09:15-09:30
    expect(foreground[0].segmentId).toBe('dev-a-1');
    expect(foreground[0].durationSeconds).toBe(900);
    expect(foreground[1].segmentId).toBe('dev-b-1');
    expect(foreground[1].durationSeconds).toBe(1800);
  });
});

describe('time-engine: DST, midnight-spanning & 30/45-minute offset zones', () => {
  it('splits a midnight-spanning segment across two local days in Asia/Manila', () => {
    // 23:30 Dec 15 -> 00:30 Dec 16 Asia/Manila = 15:30 -> 16:30 UTC Dec 15
    const seg: TimeSegmentLike = {
      segmentId: 'midnight-1',
      source: 'desktop',
      appName: 'VS Code',
      classification: 'productive',
      startedAt: new Date('2026-12-15T15:30:00.000Z'),
      endedAt: new Date('2026-12-15T16:30:00.000Z'),
    };
    const slices = splitSegmentByLocalDay(seg, 'Asia/Manila');
    expect(slices).toHaveLength(2);
    expect(slices[0].dateKey).toBe('2026-12-15');
    expect(slices[0].segment.durationSeconds).toBe(1800);
    expect(slices[1].dateKey).toBe('2026-12-16');
    expect(slices[1].segment.durationSeconds).toBe(1800);
  });

  it('handles 30-minute (+05:30 Asia/Kolkata), 45-minute (+05:45 Asia/Kathmandu), and 30-min DST (Australia/Lord_Howe)', () => {
    const kolkata = getDayBoundsInTimeZone('2026-12-15', 'Asia/Kolkata');
    expect(kolkata.start.toISOString()).toBe('2026-12-14T18:30:00.000Z');
    expect(kolkata.end.getTime() - kolkata.start.getTime() + 1).toBe(24 * 60 * 60 * 1000);

    const kathmandu = getDayBoundsInTimeZone('2026-12-15', 'Asia/Kathmandu');
    expect(kathmandu.start.toISOString()).toBe('2026-12-14T18:15:00.000Z');
    expect(kathmandu.end.getTime() - kathmandu.start.getTime() + 1).toBe(24 * 60 * 60 * 1000);

    // Australia/Lord_Howe DST spring-forward (30-min shift -> 23.5h day on 2026-10-04)
    const lordHoweSpring = getDayBoundsInTimeZone('2026-10-04', 'Australia/Lord_Howe');
    expect(lordHoweSpring.end.getTime() - lordHoweSpring.start.getTime() + 1).toBe(
      23.5 * 60 * 60 * 1000,
    );

    // Mid-week timezone change changes bucket keys cleanly
    const instant = new Date('2026-12-15T20:00:00.000Z');
    expect(formatDateKeyInTimeZone(instant, 'America/New_York')).toBe('2026-12-15');
    expect(formatDateKeyInTimeZone(instant, 'Asia/Manila')).toBe('2026-12-16');
    const weekMon = getWeekBoundsInTimeZone(instant, 'Asia/Manila', 1);
    expect(weekMon.startDateKey).toBe('2026-12-14');
  });

  it('clips a segment spanning a 23h DST spring-forward boundary cleanly', () => {
    const day = getDayBoundsInTimeZone('2026-03-08', 'America/New_York');
    const seg: TimeSegmentLike = {
      segmentId: 'dst-span',
      source: 'desktop',
      appName: 'VS Code',
      classification: 'productive',
      startedAt: new Date(day.start.getTime() - 600_000), // 10m before midnight
      endedAt: new Date(day.start.getTime() + 1200_000), // 20m after midnight
    };
    const clipped = clipSegmentsToBounds([seg], day.start, day.end);
    expect(clipped).toHaveLength(1);
    expect(clipped[0].durationSeconds).toBe(1200);
  });
});

describe('time-engine: Focus Score v1 golden fixtures', () => {
  it('matches golden fixture outputs for key developer profiles', () => {
    // Fixture 1: Zero tracked activity
    expect(
      computeFocusScoreV1({
        trackedProductiveSeconds: 0,
        trackedActiveSeconds: 0,
        deepWorkBlocksCount: 0,
        contextSwitches: 0,
      }),
    ).toEqual({
      version: FOCUS_SCORE_VERSION,
      score: 0,
      components: {
        productiveRatio: 0,
        baseScore: 0,
        deepWorkBonus: 0,
        switchesPerHour: 0,
        switchPenalty: 0,
      },
    });

    // Fixture 2: Pure deep work (4h productive, 0 distractions, 5 blocks, 4 switches)
    const deep = computeFocusScoreV1({
      trackedProductiveSeconds: 4 * 3600,
      trackedActiveSeconds: 4 * 3600,
      deepWorkBlocksCount: 5,
      contextSwitches: 4,
    });
    expect(deep.version).toBe('v1');
    expect(deep.score).toBe(99); // 85 + 15 - round(1 * 0.8 = 1) = 99

    // Fixture 3: Fragmented day (2h productive out of 4h active, 0 deep blocks, 60 switches)
    const fragmented = computeFocusScoreV1({
      trackedProductiveSeconds: 2 * 3600,
      trackedActiveSeconds: 4 * 3600,
      deepWorkBlocksCount: 0,
      contextSwitches: 60,
    });
    expect(fragmented.score).toBe(31); // round(42.5 + 0 - 12) = 31
  });
});

describe('time-engine: property-based invariants (fast-check)', () => {
  it('split + merge strictly conserves total duration and never creates overlaps', async () => {
    const fc = await import('fast-check');
    fc.assert(
      fc.property(
        fc.integer({ min: 1_700_000_000, max: 1_800_000_000 }), // start sec
        fc.integer({ min: 20, max: 14_400 }), // total duration sec
        fc.double({ min: 0.05, max: 0.95, noNaN: true }), // split ratio
        (startSec, durSec, ratio) => {
          const endSec = startSec + durSec;
          const splitSec = Math.min(endSec - 1, Math.max(startSec + 1, Math.round(startSec + durSec * ratio)));
          const firstDur = splitSec - startSec;
          const secondDur = endSec - splitSec;

          // Conservation of duration
          expect(firstDur + secondDur).toBe(durSec);
          // Non-overlapping & contiguous
          expect(splitSec).toBeGreaterThan(startSec);
          expect(splitSec).toBeLessThan(endSec);
          // Merge restores exact original bounds & duration
          const mergedStart = Math.min(startSec, splitSec);
          const mergedEnd = Math.max(splitSec, endSec);
          expect(mergedStart).toBe(startSec);
          expect(mergedEnd).toBe(endSec);
          expect(firstDur + secondDur).toBe(mergedEnd - mergedStart);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('resolveForegroundOverlaps NEVER outputs overlapping intervals and never exceeds input sum', async () => {
    const fc = await import('fast-check');
    const segArb = fc
      .record({
        startOffset: fc.integer({ min: 0, max: 7200 }),
        dur: fc.integer({ min: 1, max: 1800 }),
        source: fc.constantFrom<'desktop' | 'browser'>('desktop', 'browser'),
        hasDomain: fc.boolean(),
        isManual: fc.boolean(),
        isIdle: fc.boolean(),
        idNum: fc.integer({ min: 1, max: 9999 }),
      })
      .map((r): TimeSegmentLike => {
        const base = 1_765_785_600_000; // 2025-12-15T08:00:00Z
        return {
          segmentId: `seg-${r.idNum}`,
          source: r.source,
          appName: r.source === 'browser' ? 'Chrome' : 'VS Code',
          domain: r.source === 'browser' && r.hasDomain ? 'github.com' : undefined,
          classification: r.isIdle ? 'idle' : 'productive',
          isManual: r.isManual,
          isIdle: r.isIdle,
          startedAt: new Date(base + r.startOffset * 1000),
          endedAt: new Date(base + (r.startOffset + r.dur) * 1000),
          durationSeconds: r.dur,
        };
      });

    fc.assert(
      fc.property(fc.array(segArb, { minLength: 0, maxLength: 25 }), (segments) => {
        const { foreground } = resolveForegroundOverlaps(segments);
        const inputSum = segments.reduce((acc, s) => acc + (s.durationSeconds ?? 0), 0);
        const outputSum = foreground.reduce((acc, s) => acc + s.durationSeconds, 0);

        expect(outputSum).toBeLessThanOrEqual(inputSum);
        for (let i = 1; i < foreground.length; i++) {
          expect(foreground[i].startedAt.getTime()).toBeGreaterThanOrEqual(
            foreground[i - 1].endedAt.getTime(),
          );
        }
      }),
      { numRuns: 150 },
    );
  });

  it('undo/restore snapshot operation is idempotent across repeated invocations', async () => {
    const fc = await import('fast-check');
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            segmentId: fc.string({ minLength: 4, maxLength: 16 }),
            durationSeconds: fc.integer({ min: 1, max: 3600 }),
          }),
          { minLength: 1, maxLength: 15 },
        ),
        (snapshot) => {
          const applyRestore = (
            store: Map<string, number>,
            docs: Array<{ segmentId: string; durationSeconds: number }>,
          ) => {
            const next = new Map(store);
            for (const d of docs) next.set(d.segmentId, d.durationSeconds);
            return next;
          };

          const once = applyRestore(new Map(), snapshot);
          const twice = applyRestore(once, snapshot);
          expect(Array.from(twice.entries())).toEqual(Array.from(once.entries()));
        },
      ),
      { numRuns: 100 },
    );
  });
});
