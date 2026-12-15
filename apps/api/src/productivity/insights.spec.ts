import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { ProductivityService } from './productivity.service';

describe('ProductivityService.getProductivityInsights', () => {
  const userId = new Types.ObjectId().toString();

  it('computes Focus Score, deep-work blocks, week-over-week delta, and best hours', async () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    const segments = [
      // Prior week: 30m productive
      {
        appName: 'VS Code',
        classification: 'productive',
        isBackgroundAudio: false,
        isIdle: false,
        startedAt: new Date('2026-12-05T02:00:00.000Z'),
        durationSeconds: 1800,
      },
      // Current week: 45m contiguous productive (1 deep-work block) at 10:00 Asia/Manila
      {
        appName: 'VS Code',
        classification: 'productive',
        isBackgroundAudio: false,
        isIdle: false,
        startedAt: new Date('2026-12-15T02:00:00.000Z'), // 10:00 Asia/Manila
        durationSeconds: 2700,
      },
      // Current week: 15m distracting
      {
        appName: 'Chrome',
        domain: 'facebook.com',
        classification: 'distracting',
        isBackgroundAudio: false,
        isIdle: false,
        startedAt: new Date('2026-12-15T03:00:00.000Z'), // 11:00 Asia/Manila
        durationSeconds: 900,
      },
    ];

    const segmentModel = {
      find: vi.fn().mockReturnValue({
        sort: () => ({ lean: () => ({ exec: async () => segments }) }),
      }),
    };
    const preferenceModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({ exec: async () => ({ timezone: 'Asia/Manila' }) }),
      }),
    };
    const noop = {};

    const service = new ProductivityService(
      segmentModel as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      preferenceModel as never,
    );

    const res = await service.getProductivityInsights(userId, now);

    expect(res.deepWorkBlocksCount).toBe(1);
    expect(res.deepWorkMinutes).toBe(45);
    expect(res.contextSwitches).toBe(1);
    expect(res.bestHour).toBe(10);
    expect(res.weekOverWeek.currentProductiveMinutes).toBe(45);
    expect(res.weekOverWeek.previousProductiveMinutes).toBe(30);
    expect(res.weekOverWeek.deltaPercent).toBe(50);
    expect(res.focusScore).toBeGreaterThan(50);
    expect(res.bestHoursHeatmap).toHaveLength(24);
  });
});
