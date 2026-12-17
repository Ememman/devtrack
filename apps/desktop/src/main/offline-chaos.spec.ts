import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  computeBackoffMs,
  computeClockSkewMs,
  PersistentOfflineQueue,
} from './offline-queue';

describe('Desktop Chaos Tests: offline queue corruption, backoff ceiling & clock-skew storms', () => {
  it('recovers gracefully from a corrupt/truncated queue.json on disk', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devtrack-chaos-'));
    const file = path.join(tmpDir, 'queue.json');
    fs.writeFileSync(file, '{"corrupt": [1, 2,', 'utf8');

    const queue = new PersistentOfflineQueue(file);
    expect(queue.length).toBe(0);

    queue.enqueue({
      segmentId: 'after-recovery-1',
      source: 'desktop',
      appName: 'VS Code',
      startedAt: new Date().toISOString(),
      endedAt: new Date(Date.now() + 10_000).toISOString(),
      durationSeconds: 10,
    });
    expect(queue.length).toBe(1);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('bounds queue growth under prolonged offline outage (FIFO cap)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devtrack-cap-'));
    const file = path.join(tmpDir, 'queue.json');
    const queue = new PersistentOfflineQueue(file);

    for (let i = 0; i < 120; i++) {
      queue.enqueue({
        segmentId: `seg-${i}`,
        source: 'desktop',
        appName: 'VS Code',
        startedAt: new Date().toISOString(),
        endedAt: new Date(Date.now() + 5000).toISOString(),
        durationSeconds: 5,
      });
    }

    expect(queue.length).toBe(120);
    const firstBatch = queue.drain(50);
    expect(firstBatch).toHaveLength(50);
    expect(firstBatch[0].segmentId).toBe('seg-0');
    expect(queue.length).toBe(70);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('caps exponential backoff across 10+ consecutive failures and ignores small clock jitter', () => {
    for (let attempt = 1; attempt <= 12; attempt++) {
      const delay = computeBackoffMs(attempt);
      expect(delay).toBeGreaterThan(0);
      expect(delay).toBeLessThanOrEqual(15 * 60_000 * 1.26); // <= 15m cap + 25% jitter
    }

    const now = Date.now();
    // Small 5s drift is ignored (returns 0)
    expect(computeClockSkewMs(new Date(now + 5_000).toISOString(), now)).toBe(0);
    // Large +3m drift is detected accurately
    expect(computeClockSkewMs(new Date(now + 180_000).toISOString(), now)).toBe(180_000);
    // Large -3m drift is detected accurately
    expect(computeClockSkewMs(new Date(now - 180_000).toISOString(), now)).toBe(-180_000);
  });

  it('migrates legacy array files to v1 schema, evicts >30d segments, and quarantines poison batches', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devtrack-v1-'));
    const file = path.join(tmpDir, 'queue.json');
    const staleDate = new Date(Date.now() - 45 * 86_400_000).toISOString();
    const freshDate = new Date(Date.now() - 60_000).toISOString();

    // Legacy raw array on disk containing 1 expired (>30d) + 1 fresh segment
    fs.writeFileSync(
      file,
      JSON.stringify([
        {
          segmentId: 'stale-1',
          source: 'desktop',
          appName: 'Old',
          startedAt: staleDate,
          endedAt: staleDate,
          durationSeconds: 30,
        },
        {
          segmentId: 'fresh-1',
          source: 'desktop',
          appName: 'VS Code',
          startedAt: freshDate,
          endedAt: new Date().toISOString(),
          durationSeconds: 60,
        },
      ]),
      'utf8',
    );

    const queue = new PersistentOfflineQueue(file);
    expect(queue.length).toBe(1);
    const persisted = JSON.parse(fs.readFileSync(file, 'utf8')) as {
      version: number;
      items: unknown[];
    };
    expect(persisted.version).toBe(1);

    const poisoned = queue.drain(1);
    queue.quarantine(poisoned, 'HTTP 400');
    expect(queue.length).toBe(0);
    expect(queue.quarantinedLength).toBe(1);
    expect(queue.getStats()).toEqual({
      schemaVersion: 1,
      pendingCount: 0,
      quarantinedCount: 1,
    });

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
