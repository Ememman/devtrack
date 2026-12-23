export interface ParsedIcsEvent {
  externalUid: string;
  startedAt: Date;
  endedAt: Date;
  durationMinutes: number;
  isAllDay: boolean;
  isMeeting: boolean;
  title: string | null;
}

export interface ParseIcsOptions {
  storeTitles: boolean;
  windowStart?: Date;
  windowEnd?: Date;
}

const MAX_OCCURRENCES_PER_EVENT = 180;
const DAY_MAP: Record<string, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

/**
 * Strict SSRF guard for user-supplied .ics feed URLs.
 * Only permits HTTPS on default port 443 to non-private, non-loopback hostnames.
 */
export function validateSafeIcsUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid calendar URL format');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Calendar feed URL must use https://');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Calendar feed URL must not contain embedded credentials');
  }
  if (parsed.port && parsed.port !== '443') {
    throw new Error('Calendar feed URL must use the standard HTTPS port (443)');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
    /^f[cd][0-9a-f]{2}:/i.test(host) ||
    /^fe80:/i.test(host) ||
    /^::ffff:(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(host) ||
    /^\d+$/.test(host)
  ) {
    throw new Error('Calendar feed URL points to a blocked or private host');
  }

  return parsed;
}

function unescapeIcsText(raw: string): string {
  return raw
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveZonedLocalTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone?: string,
): Date {
  const approxUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  if (!timeZone) return new Date(approxUtcMs);

  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = Object.fromEntries(
      fmt.formatToParts(new Date(approxUtcMs)).map((p) => [p.type, p.value]),
    );
    const h = Number(parts.hour) === 24 ? 0 : Number(parts.hour);
    const zonedAsUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      h,
      Number(parts.minute),
      Number(parts.second),
    );
    const offsetMs = zonedAsUtc - approxUtcMs;
    return new Date(approxUtcMs - offsetMs);
  } catch {
    return new Date(approxUtcMs);
  }
}

function parseIcsDate(
  value: string,
  params: Record<string, string>,
): { date: Date; isAllDay: boolean } | null {
  const clean = value.trim();
  const isDateOnly =
    params.VALUE === 'DATE' || /^\d{8}$/.test(clean);

  if (isDateOnly) {
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec(clean);
    if (!m) return null;
    return {
      date: new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0)),
      isAllDay: true,
    };
  }

  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(clean);
  if (!m) return null;

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);
  const isUtc = m[7] === 'Z';

  if (isUtc) {
    return {
      date: new Date(Date.UTC(year, month - 1, day, hour, minute, second)),
      isAllDay: false,
    };
  }

  return {
    date: resolveZonedLocalTime(year, month, day, hour, minute, second, params.TZID),
    isAllDay: false,
  };
}

function parseIcsDurationMs(duration: string): number | null {
  const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(
    duration.trim(),
  );
  if (!m) return null;
  const weeks = Number(m[1] ?? 0);
  const days = Number(m[2] ?? 0);
  const hours = Number(m[3] ?? 0);
  const mins = Number(m[4] ?? 0);
  const secs = Number(m[5] ?? 0);
  const totalMs = ((((weeks * 7 + days) * 24 + hours) * 60 + mins) * 60 + secs) * 1000;
  return totalMs > 0 ? totalMs : null;
}

function expandRrule(
  rruleRaw: string,
  baseStart: Date,
  durationMs: number,
  windowStart: Date,
  windowEnd: Date,
): Date[] {
  const kv: Record<string, string> = {};
  for (const part of rruleRaw.split(';')) {
    const [k, v] = part.split('=');
    if (k && v) kv[k.toUpperCase()] = v.toUpperCase();
  }

  const freq = kv.FREQ;
  if (freq !== 'DAILY' && freq !== 'WEEKLY') {
    return [baseStart];
  }

  const interval = Math.max(1, Math.min(52, Number(kv.INTERVAL ?? 1) || 1));
  const maxCount = kv.COUNT
    ? Math.max(1, Math.min(MAX_OCCURRENCES_PER_EVENT, Number(kv.COUNT) || 1))
    : MAX_OCCURRENCES_PER_EVENT;
  const untilDate = kv.UNTIL ? parseIcsDate(kv.UNTIL, {})?.date ?? null : null;
  const effectiveEnd = untilDate && untilDate < windowEnd ? untilDate : windowEnd;

  const byDays = kv.BYDAY
    ? kv.BYDAY.split(',')
        .map((d) => DAY_MAP[d.slice(-2)])
        .filter((d): d is number => d !== undefined)
    : null;

  const results: Date[] = [];
  let produced = 0;

  if (freq === 'DAILY') {
    let cursorMs = baseStart.getTime();
    const stepMs = interval * 86_400_000;
    while (cursorMs <= effectiveEnd.getTime() && produced < maxCount) {
      if (cursorMs + durationMs >= windowStart.getTime()) {
        results.push(new Date(cursorMs));
      }
      produced += 1;
      cursorMs += stepMs;
    }
    return results;
  }

  // WEEKLY
  const targetDays = byDays && byDays.length > 0 ? byDays : [baseStart.getUTCDay()];
  const weekStartMs = baseStart.getTime() - baseStart.getUTCDay() * 86_400_000;
  let weekIndex = 0;

  while (produced < maxCount && weekIndex < 260) {
    const baseWeekMs = weekStartMs + weekIndex * interval * 7 * 86_400_000;
    if (baseWeekMs > effectiveEnd.getTime() + 7 * 86_400_000) break;

    for (const dow of [...targetDays].sort((a, b) => a - b)) {
      const occMs = baseWeekMs + dow * 86_400_000;
      if (occMs < baseStart.getTime()) continue;
      if (occMs > effectiveEnd.getTime()) break;
      if (produced >= maxCount) break;
      if (occMs + durationMs >= windowStart.getTime()) {
        results.push(new Date(occMs));
      }
      produced += 1;
    }
    weekIndex += 1;
  }

  return results;
}

/**
 * Dependency-free RFC 5545 VEVENT parser.
 * Intentionally ignores ATTENDEE, DESCRIPTION, LOCATION, and URL for privacy.
 */
export function parseIcsEvents(
  icsText: string,
  options: ParseIcsOptions,
): ParsedIcsEvent[] {
  const unfolded = icsText.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
  const lines = unfolded.split('\n');

  const now = new Date();
  const windowStart =
    options.windowStart ?? new Date(now.getTime() - 90 * 86_400_000);
  const windowEnd =
    options.windowEnd ?? new Date(now.getTime() + 14 * 86_400_000);

  const events: ParsedIcsEvent[] = [];
  let inEvent = false;
  let props: Array<{ name: string; params: Record<string, string>; value: string }> = [];

  const flushEvent = () => {
    const findProp = (name: string) => props.find((p) => p.name === name);
    const status = findProp('STATUS')?.value.trim().toUpperCase();
    if (status === 'CANCELLED') return;

    const dtStartProp = findProp('DTSTART');
    if (!dtStartProp) return;
    const parsedStart = parseIcsDate(dtStartProp.value, dtStartProp.params);
    if (!parsedStart) return;

    const dtEndProp = findProp('DTEND');
    const durationProp = findProp('DURATION');

    let endDate: Date;
    if (dtEndProp) {
      const parsedEnd = parseIcsDate(dtEndProp.value, dtEndProp.params);
      if (!parsedEnd) return;
      endDate = parsedEnd.date;
    } else if (durationProp) {
      const durMs = parseIcsDurationMs(durationProp.value);
      if (!durMs) return;
      endDate = new Date(parsedStart.date.getTime() + durMs);
    } else {
      endDate = new Date(
        parsedStart.date.getTime() + (parsedStart.isAllDay ? 86_400_000 : 3_600_000),
      );
    }

    const durationMs = endDate.getTime() - parsedStart.date.getTime();
    if (durationMs <= 0) return;

    const uidBase = (findProp('UID')?.value.trim() || `ics-${parsedStart.date.getTime()}`).slice(
      0,
      180,
    );
    const summaryRaw = findProp('SUMMARY')?.value;
    const title =
      options.storeTitles && summaryRaw
        ? unescapeIcsText(summaryRaw).slice(0, 120) || null
        : null;

    const rruleProp = findProp('RRULE');
    const starts = rruleProp
      ? expandRrule(rruleProp.value, parsedStart.date, durationMs, windowStart, windowEnd)
      : [parsedStart.date];

    const durationMinutes = Math.max(1, Math.round(durationMs / 60_000));
    const isAllDay = parsedStart.isAllDay || durationMinutes >= 24 * 60;
    const isMeeting = !isAllDay && durationMinutes <= 480;

    for (const occStart of starts) {
      const occEnd = new Date(occStart.getTime() + durationMs);
      if (occEnd < windowStart || occStart > windowEnd) continue;

      const externalUid = rruleProp
        ? `${uidBase}#${occStart.toISOString()}`.slice(0, 240)
        : uidBase;

      events.push({
        externalUid,
        startedAt: occStart,
        endedAt: occEnd,
        durationMinutes,
        isAllDay,
        isMeeting,
        title,
      });
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      props = [];
      continue;
    }
    if (trimmed === 'END:VEVENT') {
      if (inEvent) flushEvent();
      inEvent = false;
      props = [];
      continue;
    }
    if (!inEvent || !trimmed) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;

    const left = trimmed.slice(0, colonIdx);
    const value = trimmed.slice(colonIdx + 1);
    const segments = left.split(';');
    const name = segments[0].toUpperCase();
    const params: Record<string, string> = {};
    for (let i = 1; i < segments.length; i += 1) {
      const eqIdx = segments[i].indexOf('=');
      if (eqIdx > 0) {
        const k = segments[i].slice(0, eqIdx).toUpperCase();
        const v = segments[i].slice(eqIdx + 1).replace(/^"|"$/g, '');
        params[k] = v;
      }
    }
    props.push({ name, params, value });
  }

  return events;
}
