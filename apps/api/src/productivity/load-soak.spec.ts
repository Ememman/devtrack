import { describe, expect, it } from 'vitest';
import {
  clipSegmentsToBounds,
  computeFocusScoreV1,
  resolveForegroundOverlaps,
  splitSegmentByLocalDay,
  type TimeSegmentLike,
} from './time-engine';

describe('Load & Soak: high-volume /desktop/sync & rollup engine', () => {
  it('resolves 2,500 overlapping segments across 30 days in under 1500ms with zero overlaps', () => {
    const baseMs = Date.UTC(2026, 10, 1, 0, 0, 0);
    const segments: TimeSegmentLike[] = [];

    for (let i = 0; i < 2500; i++) {
      const startOffsetSec = i * 900; // every 15 min
      const durationSec = 1200; // 20 min (deliberately overlaps next segment by 5 min)
      const isBrowser = i % 3 === 0;
      const isManual = i % 25 === 0;
      segments.push({
        segmentId: `soak-${i}`,
        source: isBrowser ? 'browser' : 'desktop',
        appName: isBrowser ? 'Chrome' : 'VS Code',
        domain: isBrowser ? 'github.com' : undefined,
        classification: i % 7 === 0 ? 'distracting' : 'productive',
        isManual,
        isIdle: i % 19 === 0,
        startedAt: new Date(baseMs + startOffsetSec * 1000),
        endedAt: new Date(baseMs + (startOffsetSec + durationSec) * 1000),
        durationSeconds: durationSec,
      });
    }

    const t0 = performance.now();
    const { foreground } = resolveForegroundOverlaps(segments);
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(1500);
    expect(foreground.length).toBeGreaterThan(0);

    // Strictly non-overlapping invariant across all resolved intervals
    let trackedProd = 0;
    let trackedActive = 0;
    for (let i = 0; i < foreground.length; i++) {
      if (i > 0) {
        expect(foreground[i].startedAt.getTime()).toBeGreaterThanOrEqual(
          foreground[i - 1].endedAt.getTime(),
        );
      }
      if (!foreground[i].isManual && !foreground[i].isIdle) {
        trackedActive += foreground[i].durationSeconds;
        if (foreground[i].classification === 'productive') {
          trackedProd += foreground[i].durationSeconds;
        }
      }
    }

    const score = computeFocusScoreV1({
      trackedProductiveSeconds: trackedProd,
      trackedActiveSeconds: trackedActive,
      deepWorkBlocksCount: 12,
      contextSwitches: 120,
    });
    expect(score.score).toBeGreaterThanOrEqual(0);
    expect(score.score).toBeLessThanOrEqual(100);
  });

  it('clips and splits 500 midnight-spanning segments across Asia/Manila accurately', () => {
    const start = new Date('2026-12-01T00:00:00.000Z');
    const end = new Date('2026-12-31T23:59:59.999Z');
    const segs: TimeSegmentLike[] = Array.from({ length: 500 }, (_, i) => {
      const s = new Date(Date.UTC(2026, 11, 1 + (i % 28), 15, 45, 0)); // 23:45 Asia/Manila
      const e = new Date(s.getTime() + 1800_000); // 00:15 next day Asia/Manila
      return {
        segmentId: `mid-${i}`,
        source: 'desktop',
        appName: 'VS Code',
        classification: 'productive',
        startedAt: s,
        endedAt: e,
        durationSeconds: 1800,
      };
    });

    const clipped = clipSegmentsToBounds(segs, start, end);
    expect(clipped).toHaveLength(500);

    const firstSplit = splitSegmentByLocalDay(clipped[0], 'Asia/Manila');
    expect(firstSplit).toHaveLength(2);
    expect(firstSplit[0].segment.durationSeconds + firstSplit[1].segment.durationSeconds).toBe(1800);
  });
});
