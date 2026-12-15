import {
  DEFAULT_WORKING_SCHEDULE,
  formatDateKeyInTimeZone,
  getDayBoundsInTimeZone,
  getMonthBoundsInTimeZone,
  getWeekBoundsInTimeZone,
  isWithinScheduleInTimeZone,
} from '@devtrack/shared-utils';
import { describe, expect, it } from 'vitest';

describe('Timezone, DST & week-start utilities', () => {
  it('computes exact 24h day bounds in Asia/Manila (UTC+8)', () => {
    const { start, end, dateKey } = getDayBoundsInTimeZone('2026-12-15', 'Asia/Manila');
    expect(dateKey).toBe('2026-12-15');
    expect(start.toISOString()).toBe('2026-12-14T16:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-15T15:59:59.999Z');
    expect(end.getTime() - start.getTime() + 1).toBe(24 * 60 * 60 * 1000);
  });

  it('handles DST spring-forward (23-hour day) in America/New_York', () => {
    // 2026-03-08 is US DST spring forward (clocks skip 02:00 -> 03:00)
    const { start, end } = getDayBoundsInTimeZone('2026-03-08', 'America/New_York');
    expect(end.getTime() - start.getTime() + 1).toBe(23 * 60 * 60 * 1000);
  });

  it('handles DST fall-back (25-hour day) in America/New_York', () => {
    // 2026-11-01 is US DST fall back (01:00 occurs twice)
    const { start, end } = getDayBoundsInTimeZone('2026-11-01', 'America/New_York');
    expect(end.getTime() - start.getTime() + 1).toBe(25 * 60 * 60 * 1000);
  });

  it('respects configurable weekStartsOn (Monday vs Sunday)', () => {
    // 2026-12-16 is a Wednesday in Asia/Manila
    const wed = new Date('2026-12-16T04:00:00.000Z');
    const monWeek = getWeekBoundsInTimeZone(wed, 'Asia/Manila', 1);
    expect(monWeek.startDateKey).toBe('2026-12-14'); // Monday
    expect(monWeek.endDateKey).toBe('2026-12-20'); // Sunday

    const sunWeek = getWeekBoundsInTimeZone(wed, 'Asia/Manila', 0);
    expect(sunWeek.startDateKey).toBe('2026-12-13'); // Sunday
    expect(sunWeek.endDateKey).toBe('2026-12-19'); // Saturday
  });

  it('computes month bounds and schedule windows accurately in local timezone', () => {
    const mid = new Date('2026-02-15T12:00:00.000Z');
    const { monthKey, start, end } = getMonthBoundsInTimeZone(mid, 'Asia/Manila');
    expect(monthKey).toBe('2026-02');
    expect(formatDateKeyInTimeZone(start, 'Asia/Manila')).toBe('2026-02-01');
    expect(formatDateKeyInTimeZone(end, 'Asia/Manila')).toBe('2026-02-28');

    // Monday 09:30 Asia/Manila = 01:30 UTC (inside 08:00-17:00 schedule)
    const mondayMorning = new Date('2026-12-14T01:30:00.000Z');
    expect(isWithinScheduleInTimeZone(DEFAULT_WORKING_SCHEDULE, mondayMorning)).toBe(true);

    // Saturday 10:00 Asia/Manila = 02:00 UTC (disabled)
    const saturdayMorning = new Date('2026-12-19T02:00:00.000Z');
    expect(isWithinScheduleInTimeZone(DEFAULT_WORKING_SCHEDULE, saturdayMorning)).toBe(false);
  });
});
