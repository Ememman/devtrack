import {
  DEFAULT_WORKING_SCHEDULE,
  formatDateKeyInTimeZone,
  getDayBoundsInTimeZone,
  getMonthBoundsInTimeZone,
  getWeekBoundsInTimeZone,
  isWithinScheduleInTimeZone,
} from '@devtrack/shared-utils';
import { describe, expect, it } from 'vitest';
import { splitSegmentByLocalDay } from './time-engine';

describe('Timezone, DST & week-start utilities', () => {
  it('computes exact 24h day bounds in Asia/Manila (UTC+8)', () => {
    const { start, end, dateKey } = getDayBoundsInTimeZone('2026-12-15', 'Asia/Manila');
    expect(dateKey).toBe('2026-12-15');
    expect(start.toISOString()).toBe('2026-12-14T16:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-15T15:59:59.999Z');
    expect(end.getTime() - start.getTime() + 1).toBe(24 * 60 * 60 * 1000);
  });

  it('handles DST spring-forward (23-hour day) in America/New_York', () => {
    const { start, end } = getDayBoundsInTimeZone('2026-03-08', 'America/New_York');
    expect(end.getTime() - start.getTime() + 1).toBe(23 * 60 * 60 * 1000);
  });

  it('handles DST fall-back (25-hour day) in America/New_York', () => {
    const { start, end } = getDayBoundsInTimeZone('2026-11-01', 'America/New_York');
    expect(end.getTime() - start.getTime() + 1).toBe(25 * 60 * 60 * 1000);
  });

  it('respects configurable weekStartsOn (Monday vs Sunday)', () => {
    const wed = new Date('2026-12-16T04:00:00.000Z');
    const monWeek = getWeekBoundsInTimeZone(wed, 'Asia/Manila', 1);
    expect(monWeek.startDateKey).toBe('2026-12-14');
    expect(monWeek.endDateKey).toBe('2026-12-20');
    const sunWeek = getWeekBoundsInTimeZone(wed, 'Asia/Manila', 0);
    expect(sunWeek.startDateKey).toBe('2026-12-13');
    expect(sunWeek.endDateKey).toBe('2026-12-19'); 
  });

  it('computes month bounds and schedule windows accurately in local timezone', () => {
    const mid = new Date('2026-02-15T12:00:00.000Z');
    const { monthKey, start, end } = getMonthBoundsInTimeZone(mid, 'Asia/Manila');
    expect(monthKey).toBe('2026-02');
    expect(formatDateKeyInTimeZone(start, 'Asia/Manila')).toBe('2026-02-01');
    expect(formatDateKeyInTimeZone(end, 'Asia/Manila')).toBe('2026-02-28');

    const mondayMorning = new Date('2026-12-14T01:30:00.000Z');
    expect(isWithinScheduleInTimeZone(DEFAULT_WORKING_SCHEDULE, mondayMorning)).toBe(true);

    const saturdayMorning = new Date('2026-12-19T02:00:00.000Z');
    expect(isWithinScheduleInTimeZone(DEFAULT_WORKING_SCHEDULE, saturdayMorning)).toBe(false);
  });

  it('conserves exact duration when splitting segments across DST spring-forward and fall-back days', () => {
    // Spring-forward: 2026-03-08 01:30 EST (06:30Z) to 03:30 EDT (07:30Z) = 1 real hour (3600s)
    const springSeg = {
      source: 'desktop' as const,
      appName: 'VS Code',
      classification: 'productive' as const,
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2026-03-08T06:30:00.000Z'),
      endedAt: new Date('2026-03-08T07:30:00.000Z'),
      durationSeconds: 3600,
    };
    const springSlices = splitSegmentByLocalDay(springSeg, 'America/New_York');
    expect(springSlices).toHaveLength(1);
    expect(springSlices[0].dateKey).toBe('2026-03-08');
    expect(springSlices[0].segment.durationSeconds).toBe(3600);

    // Fall-back midnight span: 2026-11-01 23:30 EST (2026-11-02T04:30Z) to 2026-11-02 00:30 EST (05:30Z)
    const fallSpanSeg = {
      source: 'desktop' as const,
      appName: 'VS Code',
      classification: 'productive' as const,
      isBackgroundAudio: false,
      isIdle: false,
      startedAt: new Date('2026-11-02T04:30:00.000Z'),
      endedAt: new Date('2026-11-02T05:30:00.000Z'),
      durationSeconds: 3600,
    };
    const fallSlices = splitSegmentByLocalDay(fallSpanSeg, 'America/New_York');
    expect(fallSlices).toHaveLength(2);
    expect(fallSlices.map((s) => s.dateKey)).toEqual(['2026-11-01', '2026-11-02']);
    expect(fallSlices.reduce((sum, s) => sum + s.segment.durationSeconds, 0)).toBe(3600);
  });
});
