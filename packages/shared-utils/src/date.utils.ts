export type WeekStartDay = 0 | 1; // 0 = Sunday, 1 = Monday

export interface ZonedDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  weekday: number; // 0 (Sun) .. 6 (Sat)
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function formatDurationSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);

  if (hours === 0) {
    return `${minutes}m`;
  }
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function getUtcIsoTimestamp(date: Date = new Date()): string {
  return date.toISOString();
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function safeTimeZone(timeZone?: string, fallback = 'Asia/Manila'): string {
  if (timeZone && isValidTimeZone(timeZone)) return timeZone;
  return fallback;
}

export function getZonedParts(date: Date, timeZone: string): ZonedDateParts {
  const tz = safeTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(date);
  const lookup = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

  const rawHour = Number(lookup('hour'));
  return {
    year: Number(lookup('year')),
    month: Number(lookup('month')),
    day: Number(lookup('day')),
    weekday: WEEKDAY_MAP[lookup('weekday')] ?? 0,
    hour: rawHour === 24 ? 0 : rawHour,
    minute: Number(lookup('minute')),
    second: Number(lookup('second')),
  };
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatDateKeyInTimeZone(date: Date, timeZone: string): string {
  const p = getZonedParts(date, timeZone);
  return formatDateKey(p.year, p.month, p.day);
}

/**
 * Converts a civil wall-clock time (Y-M-D H:m:s) in an IANA timezone to the exact UTC Date.
 * Uses iterative offset refinement so DST spring-forward/fall-back transitions resolve cleanly.
 */
export function zonedWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date {
  const tz = safeTimeZone(timeZone);
  const targetUtcGuess = Date.UTC(year, month - 1, day, hour, minute, second, 0);
  let candidate = targetUtcGuess;

  for (let i = 0; i < 3; i++) {
    const p = getZonedParts(new Date(candidate), tz);
    const representedAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, 0);
    const diff = targetUtcGuess - representedAsUtc;
    if (diff === 0) break;
    candidate += diff;
  }
  return new Date(candidate);
}

function addCalendarDays(year: number, month: number, day: number, deltaDays: number) {
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

/**
 * Returns exact UTC [start, end] bounds for the local civil day in `timeZone`.
 * Correctly handles 23-hour (spring forward) and 25-hour (fall back) DST days.
 */
export function getDayBoundsInTimeZone(
  dateOrKey: Date | string,
  timeZone: string,
): { start: Date; end: Date; dateKey: string } {
  const tz = safeTimeZone(timeZone);
  let year: number;
  let month: number;
  let day: number;

  if (typeof dateOrKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateOrKey)) {
    const [y, m, d] = dateOrKey.split('-').map(Number);
    year = y;
    month = m;
    day = d;
  } else {
    const date = typeof dateOrKey === 'string' ? new Date(dateOrKey) : dateOrKey;
    const p = getZonedParts(date, tz);
    year = p.year;
    month = p.month;
    day = p.day;
  }

  const start = zonedWallTimeToUtc(year, month, day, 0, 0, 0, tz);
  const next = addCalendarDays(year, month, day, 1);
  const nextStart = zonedWallTimeToUtc(next.year, next.month, next.day, 0, 0, 0, tz);
  const end = new Date(nextStart.getTime() - 1);

  return { start, end, dateKey: formatDateKey(year, month, day) };
}

/**
 * Returns exact UTC [start, end] bounds for the local week containing `date`
 * in `timeZone`, starting on `weekStartsOn` (0 = Sunday, 1 = Monday).
 */
export function getWeekBoundsInTimeZone(
  date: Date,
  timeZone: string,
  weekStartsOn: WeekStartDay = 1,
): { start: Date; end: Date; startDateKey: string; endDateKey: string } {
  const tz = safeTimeZone(timeZone);
  const p = getZonedParts(date, tz);
  const offsetFromWeekStart = (p.weekday - weekStartsOn + 7) % 7;

  const weekStartCal = addCalendarDays(p.year, p.month, p.day, -offsetFromWeekStart);
  const weekEndCal = addCalendarDays(weekStartCal.year, weekStartCal.month, weekStartCal.day, 6);
  const nextWeekCal = addCalendarDays(weekStartCal.year, weekStartCal.month, weekStartCal.day, 7);

  const start = zonedWallTimeToUtc(
    weekStartCal.year,
    weekStartCal.month,
    weekStartCal.day,
    0,
    0,
    0,
    tz,
  );
  const nextWeekStart = zonedWallTimeToUtc(
    nextWeekCal.year,
    nextWeekCal.month,
    nextWeekCal.day,
    0,
    0,
    0,
    tz,
  );
  const end = new Date(nextWeekStart.getTime() - 1);

  return {
    start,
    end,
    startDateKey: formatDateKey(weekStartCal.year, weekStartCal.month, weekStartCal.day),
    endDateKey: formatDateKey(weekEndCal.year, weekEndCal.month, weekEndCal.day),
  };
}

/**
 * Returns exact UTC [start, end] bounds for the local calendar month containing `date`.
 */
export function getMonthBoundsInTimeZone(
  date: Date,
  timeZone: string,
): { start: Date; end: Date; monthKey: string } {
  const tz = safeTimeZone(timeZone);
  const p = getZonedParts(date, tz);
  const nextMonthYear = p.month === 12 ? p.year + 1 : p.year;
  const nextMonth = p.month === 12 ? 1 : p.month + 1;

  const start = zonedWallTimeToUtc(p.year, p.month, 1, 0, 0, 0, tz);
  const nextStart = zonedWallTimeToUtc(nextMonthYear, nextMonth, 1, 0, 0, 0, tz);
  const end = new Date(nextStart.getTime() - 1);

  return {
    start,
    end,
    monthKey: `${p.year}-${String(p.month).padStart(2, '0')}`,
  };
}
