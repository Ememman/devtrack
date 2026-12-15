import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  computeBackoffMs,
  computeClockSkewMs,
  PersistentOfflineQueue,
} from './offline-queue';

describe('PersistentOfflineQueue, backoff & clock-skew helpers', () => {
  const tempFiles: string[] = [];

  afterEach(() => {
    for (const f of tempFiles) {
      try {
        fs.rmSync(f, { force: true });
      } catch {
        // ignore
      }
    }
    tempFiles.length = 0;
  });

  it('persists queued segments across restarts and supports drain + requeueFront', () => {
    const file = path.join(os.tmpdir(), `devtrack-queue-${Date.now()}-${Math.random()}.json`);
    tempFiles.push(file);

    const q1 = new PersistentOfflineQueue(file);
    q1.enqueue({
      segmentId: 'seg-1',
      source: 'desktop',
      appName: 'VS Code',
      startedAt: '2026-12-15T01:00:00.000Z',
      endedAt: '2026-12-15T01:05:00.000Z',
      durationSeconds: 300,
    });

    // Simulate process restart by instantiating a fresh queue from disk
    const q2 = new PersistentOfflineQueue(file);
    expect(q2.length).toBe(1);

    const batch = q2.drain(10);
    expect(batch).toHaveLength(1);
    expect(q2.length).toBe(0);

    // Failed network sync requeues at the front and persists
    q2.requeueFront(batch);
    const q3 = new PersistentOfflineQueue(file);
    expect(q3.length).toBe(1);
  });

  it('computes exponential backoff with jitter capped at maxMs', () => {
    expect(computeBackoffMs(0, 5000, 60000, () => 0.5)).toBe(5000);
    expect(computeBackoffMs(1, 5000, 60000, () => 0.5)).toBe(10000);
    expect(computeBackoffMs(10, 5000, 60000, () => 0.5)).toBe(60000);
  });

  it('ignores small clock drift (<15s) and corrects large skew (>15s)', () => {
    const now = Date.parse('2026-12-15T05:00:00.000Z');
    expect(computeClockSkewMs('2026-12-15T05:00:05.000Z', now)).toBe(0);
    expect(computeClockSkewMs('2026-12-15T05:02:00.000Z', now)).toBe(120_000);
  });
});
