import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { SettingsController } from './settings.controller';

function makeQueryMock<T>(rows: T[]) {
  return {
    sort: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockReturnValue({ exec: async () => rows }),
  };
}

describe('SettingsController telemetry-preview ("What leaves my device" viewer)', () => {
  const userId = new Types.ObjectId().toString();

  function buildController(opts: {
    pref?: Record<string, unknown> | null;
    desktopRows?: Array<Record<string, unknown>>;
    browserRows?: Array<Record<string, unknown>>;
    ideRows?: Array<Record<string, unknown>>;
    calendarRows?: Array<Record<string, unknown>>;
  }) {
    const segmentModel = {
      find: vi.fn((filter: { source?: string }) =>
        makeQueryMock(
          filter.source === 'browser' ? (opts.browserRows ?? []) : (opts.desktopRows ?? []),
        ),
      ),
    };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({ exec: async () => opts.pref ?? null }),
        }),
      }),
    };
    const connection = {
      models: {
        IdeTelemetrySegment: { find: vi.fn(() => makeQueryMock(opts.ideRows ?? [])) },
        CalendarEvent: { find: vi.fn(() => makeQueryMock(opts.calendarRows ?? [])) },
      },
    };
    const noop = {};

    return new SettingsController(
      connection as never,
      noop as never,
      prefModel as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      segmentModel as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
    );
  }

  it('returns only safe sanitized fields and reflects consent + per-sensor opt-in flags', async () => {
    const controller = buildController({
      pref: {
        trackingConsentAcceptedAt: new Date('2026-01-01T00:00:00Z'),
        optInDesktopTracking: true,
        optInBrowserExtension: false,
        optInIdeTelemetry: true,
        optInCalendarSync: true,
      },
      desktopRows: [
        {
          _id: new Types.ObjectId(),
          userId: new Types.ObjectId(),
          secretToken: 'should-never-appear',
          startedAt: new Date('2026-04-01T10:00:00Z'),
          endedAt: new Date('2026-04-01T10:15:00Z'),
          durationSeconds: 900,
          appName: 'VS Code',
          executableName: 'Code.exe',
          windowTitle: null,
          workspaceName: 'devtrack',
          classification: 'productive',
          isIdle: false,
          isBackgroundAudio: false,
        },
      ],
      ideRows: [
        {
          _id: new Types.ObjectId(),
          startedAt: new Date('2026-04-01T10:05:00Z'),
          endedAt: new Date('2026-04-01T10:10:00Z'),
          durationSeconds: 300,
          workspaceName: 'devtrack',
          language: 'typescript',
          branch: 'main',
        },
      ],
      calendarRows: [
        {
          _id: new Types.ObjectId(),
          startedAt: new Date('2026-04-01T14:00:00Z'),
          endedAt: new Date('2026-04-01T14:30:00Z'),
          durationMinutes: 30,
          title: null,
          isAllDay: false,
          isMeeting: true,
        },
      ],
    });

    const preview = await controller.getTelemetryPreview({ userId, email: 'dev@test.local' } as never);

    expect(preview.sensors.desktop.optedIn).toBe(true);
    expect(preview.sensors.browser.optedIn).toBe(false);
    expect(preview.sensors.ide.optedIn).toBe(true);
    expect(preview.sensors.calendar.optedIn).toBe(true);

    expect(preview.sensors.desktop.recentPayloads).toHaveLength(1);
    const desktopPayload = preview.sensors.desktop.recentPayloads[0] as Record<string, unknown>;
    expect(desktopPayload.appName).toBe('VS Code');
    expect(desktopPayload.windowTitle).toBeNull();
    expect(desktopPayload.secretToken).toBeUndefined();
    expect(desktopPayload._id).toBeUndefined();
    expect(desktopPayload.userId).toBeUndefined();

    expect(preview.sensors.ide.recentPayloads[0]).toEqual({
      startedAt: '2026-04-01T10:05:00.000Z',
      endedAt: '2026-04-01T10:10:00.000Z',
      durationSeconds: 300,
      workspaceName: 'devtrack',
      language: 'typescript',
      branch: 'main',
    });

    expect(preview.sensors.calendar.recentPayloads[0]).toEqual({
      startedAt: '2026-04-01T14:00:00.000Z',
      endedAt: '2026-04-01T14:30:00.000Z',
      durationMinutes: 30,
      title: null,
      isAllDay: false,
      isMeeting: true,
    });
  });

  it('marks all sensors opted out when trackingConsentAcceptedAt is missing', async () => {
    const controller = buildController({
      pref: {
        trackingConsentAcceptedAt: null,
        optInDesktopTracking: true,
        optInBrowserExtension: true,
        optInIdeTelemetry: true,
        optInCalendarSync: true,
      },
    });

    const preview = await controller.getTelemetryPreview({ userId, email: 'dev@test.local' } as never);

    expect(preview.sensors.desktop.optedIn).toBe(false);
    expect(preview.sensors.browser.optedIn).toBe(false);
    expect(preview.sensors.ide.optedIn).toBe(false);
    expect(preview.sensors.calendar.optedIn).toBe(false);
    expect(preview.sensors.desktop.recentPayloads).toEqual([]);
  });
});
