import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { computeCalendarSummary, mergeMinuteIntervals } from './calendar-metrics.util';
import { CalendarService } from './calendar.service';
import { parseIcsEvents, validateSafeIcsUrl } from './ics-parser.util';

const SAMPLE_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:standup-1',
  'DTSTART:20261221T090000Z',
  'DTEND:20261221T093000Z',
  'SUMMARY:Daily Engineering',
  '  Standup',
  'ATTENDEE:mailto:secret@example.com',
  'DESCRIPTION:Private zoom link',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:cancelled-1',
  'STATUS:CANCELLED',
  'DTSTART:20261221T100000Z',
  'DTEND:20261221T110000Z',
  'SUMMARY:Cancelled Meeting',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:holiday-1',
  'DTSTART;VALUE=DATE:20261222',
  'DTEND;VALUE=DATE:20261223',
  'SUMMARY:Company Holiday',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:weekly-sync',
  'DTSTART:20261214T140000Z',
  'DTEND:20261214T150000Z',
  'RRULE:FREQ=WEEKLY;COUNT=2',
  'SUMMARY:Architecture Sync',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

describe('Calendar ICS parser & SSRF guard', () => {
  it('blocks private, loopback, metadata, non-HTTPS, and non-443 URLs', () => {
    expect(() => validateSafeIcsUrl('http://calendar.google.com/basic.ics')).toThrow();
    expect(() => validateSafeIcsUrl('https://127.0.0.1/cal.ics')).toThrow();
    expect(() => validateSafeIcsUrl('https://localhost/cal.ics')).toThrow();
    expect(() => validateSafeIcsUrl('https://169.254.169.254/latest/meta-data')).toThrow();
    expect(() => validateSafeIcsUrl('https://10.0.0.5/internal.ics')).toThrow();
    expect(() => validateSafeIcsUrl('https://user:pass@calendar.google.com/a.ics')).toThrow();
    expect(() => validateSafeIcsUrl('https://calendar.google.com:8443/a.ics')).toThrow();
    expect(
      validateSafeIcsUrl('https://calendar.google.com/calendar/ical/example/basic.ics').hostname,
    ).toBe('calendar.google.com');
  });

  it('parses folded lines, all-day events, RRULEs, excludes cancelled, and strips titles by default', () => {
    const windowStart = new Date('2026-12-01T00:00:00Z');
    const windowEnd = new Date('2026-12-31T23:59:59Z');

    const stripped = parseIcsEvents(SAMPLE_ICS, {
      storeTitles: false,
      windowStart,
      windowEnd,
    });
    // standup-1 + holiday-1 + 2 occurrences of weekly-sync (cancelled-1 skipped)
    expect(stripped).toHaveLength(4);
    expect(stripped.every((e) => e.title === null)).toBe(true);
    expect(stripped.find((e) => e.externalUid === 'holiday-1')?.isAllDay).toBe(true);
    expect(stripped.find((e) => e.externalUid === 'holiday-1')?.isMeeting).toBe(false);

    const withTitles = parseIcsEvents(SAMPLE_ICS, {
      storeTitles: true,
      windowStart,
      windowEnd,
    });
    expect(withTitles.find((e) => e.externalUid === 'standup-1')?.title).toBe(
      'Daily Engineering Standup',
    );
  });
});

describe('Calendar meeting overlap & deep-work analytics', () => {
  it('merges overlapping meetings and counts >=90m meeting-free deep-work blocks', () => {
    expect(
      mergeMinuteIntervals([
        [600, 660],
        [630, 690],
        [780, 810],
      ]),
    ).toEqual([
      [600, 690],
      [780, 810],
    ]);

    const summary = computeCalendarSummary({
      days: 1,
      now: new Date('2026-12-21T20:00:00Z'), // Monday
      timeZone: 'UTC',
      optInCalendarSync: true,
      workingSchedule: [
        { day: 'monday', enabled: true, startTime: '09:00', endTime: '17:00' },
      ],
      sources: [],
      events: [
        // Double-booked 11:00-12:00 and 11:30-12:30 -> merged 90m (11:00-12:30)
        // Free blocks: 09:00-11:00 (120m >= 90m) and 12:30-17:00 (270m >= 90m)
        {
          id: 'e1',
          sourceId: 's1',
          startedAt: new Date('2026-12-21T11:00:00Z'),
          endedAt: new Date('2026-12-21T12:00:00Z'),
          durationMinutes: 60,
          isAllDay: false,
          isMeeting: true,
          title: null,
        },
        {
          id: 'e2',
          sourceId: 's1',
          startedAt: new Date('2026-12-21T11:30:00Z'),
          endedAt: new Date('2026-12-21T12:30:00Z'),
          durationMinutes: 60,
          isAllDay: false,
          isMeeting: true,
          title: null,
        },
      ],
      rollups: [{ date: '2026-12-21', productiveSeconds: 180 * 60 }],
    });

    expect(summary.totalMeetingMinutes).toBe(90);
    expect(summary.totalMeetingCount).toBe(2);
    expect(summary.deepWorkBlockCount).toBe(2);
    expect(summary.totalDeepWorkMinutes).toBe(390);
    expect(summary.trackedProductiveMinutes).toBe(180);
  });
});

describe('CalendarService opt-in & cross-user authorization isolation', () => {
  const userA = new Types.ObjectId().toString();
  const userB = new Types.ObjectId().toString();
  const sourceIdA = new Types.ObjectId();

  function buildService(optInByUser: Record<string, boolean>) {
    const sources: Array<Record<string, unknown>> = [
      {
        _id: sourceIdA,
        userId: new Types.ObjectId(userA),
        name: 'Work Cal',
        provider: 'ics_upload',
        storeTitles: false,
        lastSyncedAt: new Date(),
        lastError: null,
        createdAt: new Date(),
      },
    ];

    const sourceModel = {
      find: vi.fn((q: { userId: Types.ObjectId }) => ({
        sort: () => ({
          lean: () => ({
            exec: async () =>
              sources.filter((s) => String(s.userId) === String(q.userId)),
          }),
        }),
      })),
      findOne: vi.fn((q: { _id: Types.ObjectId; userId: Types.ObjectId }) => ({
        select: () => ({
          exec: async () =>
            sources.find(
              (s) => String(s._id) === String(q._id) && String(s.userId) === String(q.userId),
            ) ?? null,
        }),
      })),
      findOneAndDelete: vi.fn((q: { _id: Types.ObjectId; userId: Types.ObjectId }) => ({
        exec: async () =>
          sources.find(
            (s) => String(s._id) === String(q._id) && String(s.userId) === String(q.userId),
          ) ?? null,
      })),
      create: vi.fn(async (doc: Record<string, unknown>) => ({
        ...doc,
        _id: new Types.ObjectId(),
        createdAt: new Date(),
      })),
    };

    const eventModel = {
      countDocuments: vi.fn(async () => 0),
      updateOne: vi.fn(() => ({ exec: async () => ({ acknowledged: true }) })),
      deleteMany: vi.fn(() => ({ exec: async () => ({ deletedCount: 0 }) })),
      find: vi.fn(() => ({
        sort: () => ({ limit: () => ({ lean: () => ({ exec: async () => [] }) }) }),
      })),
    };

    const prefModel = {
      findOne: vi.fn((q: { userId: Types.ObjectId }) => {
        const uid = String(q.userId);
        const doc = {
          userId: q.userId,
          optInCalendarSync: Boolean(optInByUser[uid]),
          timezone: 'UTC',
        };
        return {
          exec: async () => doc,
          lean: () => ({ exec: async () => doc }),
        };
      }),
    };

    const rollupModel = {
      find: vi.fn(() => ({
        sort: () => ({ limit: () => ({ lean: () => ({ exec: async () => [] }) }) }),
      })),
    };

    const configService = { get: vi.fn(() => 'test-secret-key') };

    return new CalendarService(
      sourceModel as never,
      eventModel as never,
      prefModel as never,
      rollupModel as never,
      configService as never,
    );
  }

  it('rejects calendar import when optInCalendarSync is false', async () => {
    const svc = buildService({ [userA]: false });
    await expect(
      svc.importIcsText(userA, { name: 'My Cal', icsContent: SAMPLE_ICS }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('prevents User B from listing, syncing, or deleting User A calendar sources', async () => {
    const svc = buildService({ [userA]: true, [userB]: true });

    const userASources = await svc.listSources(userA);
    const userBSources = await svc.listSources(userB);
    expect(userASources).toHaveLength(1);
    expect(userBSources).toHaveLength(0);

    await expect(svc.syncSource(userB, sourceIdA.toString())).rejects.toThrow(
      NotFoundException,
    );
    await expect(svc.deleteSource(userB, sourceIdA.toString())).rejects.toThrow(
      NotFoundException,
    );
  });
});
