import type {
  CalendarDailyBreakdown,
  CalendarEventRecord,
  CalendarSourceRecord,
  CalendarSummaryResponse,
  DailyScheduleWindow,
} from '@devtrack/shared-types';
import { formatDateKeyInTimeZone } from '@devtrack/shared-utils';

export interface CalendarEventInput {
  id: string;
  sourceId: string;
  startedAt: Date;
  endedAt: Date;
  durationMinutes: number;
  isAllDay: boolean;
  isMeeting: boolean;
  title: string | null;
}

export interface RollupProductiveInput {
  date: string;
  productiveSeconds: number;
}

const DEEP_WORK_MIN_MINUTES = 90;
const FRAGMENTED_GAP_MAX_MINUTES = 45;
const WEEKDAY_NAMES: DailyScheduleWindow['day'][] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

/**
 * Merges overlapping or adjacent [start, end] minute intervals so
 * double-booked meetings are never double-counted.
 */
export function mergeMinuteIntervals(
  intervals: Array<[number, number]>,
): Array<[number, number]> {
  const valid = intervals
    .filter(([s, e]) => Number.isFinite(s) && Number.isFinite(e) && e > s)
    .sort((a, b) => a[0] - b[0]);

  if (valid.length === 0) return [];
  const merged: Array<[number, number]> = [[valid[0][0], valid[0][1]]];
  for (let i = 1; i < valid.length; i += 1) {
    const [start, end] = valid[i];
    const last = merged[merged.length - 1];
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}

function parseHhMmToMinutes(hhmm: string | null | undefined, fallback: number): number {
  if (!hhmm) return fallback;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return fallback;
  return Math.min(1440, Math.max(0, Number(m[1]) * 60 + Number(m[2])));
}

function getLocalMinuteOfDay(date: Date, timeZone: string): number {
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      })
        .formatToParts(date)
        .map((p) => [p.type, p.value]),
    );
    const h = Number(parts.hour) === 24 ? 0 : Number(parts.hour);
    return h * 60 + Number(parts.minute);
  } catch {
    return date.getUTCHours() * 60 + date.getUTCMinutes();
  }
}

export function computeCalendarSummary(params: {
  days: number;
  now: Date;
  timeZone: string;
  optInCalendarSync: boolean;
  workingSchedule: DailyScheduleWindow[];
  sources: CalendarSourceRecord[];
  events: CalendarEventInput[];
  rollups: RollupProductiveInput[];
}): CalendarSummaryResponse {
  const {
    days,
    now,
    timeZone,
    optInCalendarSync,
    workingSchedule,
    sources,
    events,
    rollups,
  } = params;

  const scheduleByDay = new Map<string, DailyScheduleWindow>();
  for (const w of workingSchedule) {
    scheduleByDay.set(w.day, w);
  }

  const rollupByDate = new Map<string, number>();
  for (const r of rollups) {
    rollupByDate.set(r.date, Math.round((r.productiveSeconds || 0) / 60));
  }

  // Build list of local date keys for the window [now - (days-1)d .. now]
  const dayKeys: string[] = [];
  const seenKeys = new Set<string>();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const sample = new Date(now.getTime() - offset * 86_400_000);
    const key = formatDateKeyInTimeZone(sample, timeZone);
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      dayKeys.push(key);
    }
  }

  const meetingsByDay = new Map<string, Array<[number, number]>>();
  const meetingCountByDay = new Map<string, number>();

  for (const ev of events) {
    if (!ev.isMeeting) continue;
    const key = formatDateKeyInTimeZone(ev.startedAt, timeZone);
    if (!seenKeys.has(key)) continue;

    const startMin = getLocalMinuteOfDay(ev.startedAt, timeZone);
    const endMin = Math.min(1440, startMin + Math.max(1, ev.durationMinutes));
    const list = meetingsByDay.get(key) ?? [];
    list.push([startMin, endMin]);
    meetingsByDay.set(key, list);
    meetingCountByDay.set(key, (meetingCountByDay.get(key) ?? 0) + 1);
  }

  let totalMeetingMinutes = 0;
  let totalMeetingCount = 0;
  let deepWorkBlockCount = 0;
  let totalDeepWorkMinutes = 0;
  let totalWorkdayMinutes = 0;
  let totalFragmentedMinutes = 0;
  let trackedProductiveMinutes = 0;

  const daily: CalendarDailyBreakdown[] = dayKeys.map((dateKey) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dowName = WEEKDAY_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    const window = scheduleByDay.get(dowName);
    const workEnabled = window ? window.enabled : dowName !== 'saturday' && dowName !== 'sunday';
    const workStart = workEnabled ? parseHhMmToMinutes(window?.startTime, 9 * 60) : 9 * 60;
    const workEnd = workEnabled ? parseHhMmToMinutes(window?.endTime, 18 * 60) : 18 * 60;
    const workdaySpan = workEnabled && workEnd > workStart ? workEnd - workStart : 0;

    const rawMeetings = meetingsByDay.get(dateKey) ?? [];
    const merged = mergeMinuteIntervals(rawMeetings);
    const meetingMinutes = merged.reduce((acc, [s, e]) => acc + (e - s), 0);
    const meetingCount = meetingCountByDay.get(dateKey) ?? 0;

    let dayDeepBlocks = 0;
    let dayDeepMinutes = 0;

    if (workdaySpan > 0) {
      totalWorkdayMinutes += workdaySpan;
      // Clip meetings to working window to find free gaps
      const clipped = mergeMinuteIntervals(
        merged
          .map(([s, e]): [number, number] => [Math.max(workStart, s), Math.min(workEnd, e)])
          .filter(([s, e]) => e > s),
      );

      let cursor = workStart;
      const gaps: number[] = [];
      for (const [ms, me] of clipped) {
        if (ms > cursor) gaps.push(ms - cursor);
        cursor = Math.max(cursor, me);
      }
      if (workEnd > cursor) gaps.push(workEnd - cursor);

      for (const gap of gaps) {
        if (gap >= DEEP_WORK_MIN_MINUTES) {
          dayDeepBlocks += 1;
          dayDeepMinutes += gap;
        } else if (gap < FRAGMENTED_GAP_MAX_MINUTES && clipped.length > 0) {
          totalFragmentedMinutes += gap;
        }
      }
    }

    const productiveMinutes = rollupByDate.get(dateKey) ?? 0;
    totalMeetingMinutes += meetingMinutes;
    totalMeetingCount += meetingCount;
    deepWorkBlockCount += dayDeepBlocks;
    totalDeepWorkMinutes += dayDeepMinutes;
    trackedProductiveMinutes += productiveMinutes;

    return {
      date: dateKey,
      meetingMinutes,
      meetingCount,
      deepWorkBlocks: dayDeepBlocks,
      deepWorkMinutes: dayDeepMinutes,
      productiveMinutes,
    };
  });

  const meetingSharePercent =
    totalWorkdayMinutes > 0
      ? Math.min(100, Math.round((totalMeetingMinutes / totalWorkdayMinutes) * 100))
      : 0;
  const fragmentationPercent =
    totalWorkdayMinutes > 0
      ? Math.min(100, Math.round((totalFragmentedMinutes / totalWorkdayMinutes) * 100))
      : 0;

  const recentEvents: CalendarEventRecord[] = [...events]
    .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
    .slice(0, 30)
    .map((ev) => ({
      id: ev.id,
      sourceId: ev.sourceId,
      startedAt: ev.startedAt.toISOString(),
      endedAt: ev.endedAt.toISOString(),
      durationMinutes: ev.durationMinutes,
      isAllDay: ev.isAllDay,
      isMeeting: ev.isMeeting,
      title: ev.title,
    }));

  return {
    days,
    optInCalendarSync,
    totalMeetingMinutes,
    totalMeetingCount,
    deepWorkBlockCount,
    totalDeepWorkMinutes,
    meetingSharePercent,
    fragmentationPercent,
    trackedProductiveMinutes,
    sources,
    daily,
    recentEvents,
  };
}
