import type { DayOfWeek, WorkingScheduleConfig } from '@devtrack/shared-types';
import { getZonedParts, safeTimeZone } from './date.utils';

export const DEFAULT_TIMEZONE = 'Asia/Manila';
export const DEFAULT_IDLE_THRESHOLD_MINUTES = 5;

const DAY_NAMES: DayOfWeek[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

/**
 * Default DevTrack desktop monitoring schedule (Philippine Standard Time).
 * Applies ONLY to desktop and browser activity tracking.
 * GitHub activity tracking always operates 24/7 independently.
 */
export const DEFAULT_WORKING_SCHEDULE: WorkingScheduleConfig = {
  timezone: DEFAULT_TIMEZONE,
  idleThresholdMinutes: DEFAULT_IDLE_THRESHOLD_MINUTES,
  windows: [
    { day: 'monday', enabled: true, startTime: '08:00', endTime: '17:00' },
    { day: 'tuesday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'wednesday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'thursday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'friday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'saturday', enabled: false, startTime: null, endTime: null },
    { day: 'sunday', enabled: false, startTime: null, endTime: null },
  ],
};

function parseHmToMinutes(hm: string | null): number | null {
  if (!hm) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * DST-safe check of whether `now` falls inside the user's configured desktop
 * working schedule in `schedule.timezone`.
 */
export function isWithinScheduleInTimeZone(
  schedule: WorkingScheduleConfig,
  now: Date = new Date(),
): boolean {
  const tz = safeTimeZone(schedule.timezone, DEFAULT_TIMEZONE);
  const parts = getZonedParts(now, tz);
  const dayName = DAY_NAMES[parts.weekday];
  const window = schedule.windows.find((w) => w.day === dayName);
  if (!window || !window.enabled) return false;

  const startMin = parseHmToMinutes(window.startTime);
  const endMin = parseHmToMinutes(window.endTime);
  if (startMin === null || endMin === null) return false;

  const currentMin = parts.hour * 60 + parts.minute;
  if (startMin <= endMin) {
    return currentMin >= startMin && currentMin < endMin;
  }
  // Overnight window (e.g. 22:00 -> 06:00)
  return currentMin >= startMin || currentMin < endMin;
}
