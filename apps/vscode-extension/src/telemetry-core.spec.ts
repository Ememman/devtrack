import { describe, expect, it } from 'vitest';
import {
  extractWorkspaceBasename,
  IdeTelemetryTracker,
  IDLE_CUTOFF_MS,
  MAX_BUFFERED_SEGMENTS,
} from './telemetry-core';

describe('VS Code IdeTelemetryTracker (metadata-only, idle cutoff, FIFO buffer)', () => {
  it('strips full local directory paths down to workspace folder basename only', () => {
    expect(extractWorkspaceBasename('C:\\Users\\Admin\\PROJ\\devtrack')).toBe('devtrack');
    expect(extractWorkspaceBasename('/Users/dev/work/my-service/')).toBe('my-service');
  });

  it('splits segments when language or Git branch changes and enforces 2-minute idle cutoff', () => {
    const tracker = new IdeTelemetryTracker();
    const t0 = Date.parse('2026-12-23T02:00:00.000Z');

    tracker.recordHeartbeat(
      { workspaceName: 'C:\\Users\\Admin\\PROJ\\devtrack', language: 'typescript', branch: 'main' },
      t0,
    );
    tracker.recordHeartbeat(
      { workspaceName: 'C:\\Users\\Admin\\PROJ\\devtrack', language: 'typescript', branch: 'main' },
      t0 + 60_000,
    );
    // Switch branch -> flushes first segment (60s)
    tracker.recordHeartbeat(
      { workspaceName: 'C:\\Users\\Admin\\PROJ\\devtrack', language: 'typescript', branch: 'feat/ide' },
      t0 + 90_000,
    );
    // Idle gap > 2 minutes -> flushes second segment at lastHeartbeatMs
    tracker.recordHeartbeat(
      { workspaceName: 'C:\\Users\\Admin\\PROJ\\devtrack', language: 'css', branch: 'feat/ide' },
      t0 + 90_000 + IDLE_CUTOFF_MS + 30_000,
    );
    tracker.flushActive(t0 + 90_000 + IDLE_CUTOFF_MS + 60_000);

    const segments = tracker.getBuffered();
    expect(segments).toHaveLength(2);
    expect(segments[0]).toEqual(
      expect.objectContaining({
        workspaceName: 'devtrack',
        language: 'typescript',
        branch: 'main',
        durationSeconds: 90,
      }),
    );
    expect(segments[1]).toEqual(
      expect.objectContaining({
        workspaceName: 'devtrack',
        language: 'css',
        branch: 'feat/ide',
        durationSeconds: 30,
      }),
    );
  });

  it('coalesces contiguous same-context flushes and defers premature periodic splits', () => {
    const tracker = new IdeTelemetryTracker();
    const t0 = Date.parse('2026-12-23T02:00:00.000Z');

    tracker.recordHeartbeat(
      { workspaceName: 'devtrack', language: 'typescript', branch: 'main' },
      t0,
    );
    tracker.recordHeartbeat(
      { workspaceName: 'devtrack', language: 'typescript', branch: 'main' },
      t0 + 60_000,
    );

    // Periodic 60s check should NOT fragment an active <5m session
    expect(tracker.flushIfIdleOrLong(t0 + 60_000)).toBeNull();
    expect(tracker.getBuffered()).toHaveLength(0);

    // Explicit flush #1 (60s)
    const first = tracker.flushActive(t0 + 60_000);
    expect(first).not.toBeNull();
    const firstId = first!.segmentId;

    // Resumes same context 30s later and flushes again -> coalesces into 1 buffered segment
    tracker.recordHeartbeat(
      { workspaceName: 'devtrack', language: 'typescript', branch: 'main' },
      t0 + 90_000,
    );
    tracker.flushActive(t0 + 150_000);

    const buffered = tracker.getBuffered();
    expect(buffered).toHaveLength(1);
    expect(buffered[0].segmentId).toBe(firstId);
    expect(buffered[0].durationSeconds).toBe(150);
  });

  it('bounds offline buffer size to MAX_BUFFERED_SEGMENTS (FIFO)', () => {
    const tracker = new IdeTelemetryTracker();
    let t = Date.parse('2026-12-23T02:00:00.000Z');
    for (let i = 0; i < MAX_BUFFERED_SEGMENTS + 25; i++) {
      tracker.recordHeartbeat(
        { workspaceName: `project-${i}`, language: 'typescript', branch: 'main' },
        t,
      );
      tracker.flushActive(t + 10_000);
      t += 20_000;
    }
    expect(tracker.getBuffered()).toHaveLength(MAX_BUFFERED_SEGMENTS);
  });
});
