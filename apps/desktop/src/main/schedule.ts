import type { DayOfWeek, WorkingScheduleConfig } from '@devtrack/shared-types';

const DAY_MAP: Record<string, DayOfWeek> = {
  mon: 'monday',
  tue: 'tuesday',
  wed: 'wednesday',
  thu: 'thursday',
  fri: 'friday',
  sat: 'saturday',
  sun: 'sunday',
};

export function isWithinWorkingSchedule(
  schedule: WorkingScheduleConfig,
  now: Date = new Date(),
): boolean {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: schedule.timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const weekdayPart = (parts.find((p) => p.type === 'weekday')?.value ?? '')
    .slice(0, 3)
    .toLowerCase();
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  const dayKey = DAY_MAP[weekdayPart];
  const window = schedule.windows.find((w) => w.day === dayKey);
  if (!window || !window.enabled || !window.startTime || !window.endTime) {
    return false;
  }

  const [startH, startM] = window.startTime.split(':').map(Number);
  const [endH, endM] = window.endTime.split(':').map(Number);
  const currentMins = hour * 60 + minute;
  const startMins = startH * 60 + startM;
  const endMins = endH * 60 + endM;

  return currentMins >= startMins && currentMins < endMins;
}
