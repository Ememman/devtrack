import type { IdeTelemetrySegmentInput } from '@devtrack/shared-types';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface ActiveIdeState {
  workspaceName: string;
  language: string;
  branch: string | null;
  startedAtMs: number;
  lastHeartbeatMs: number;
}

export const IDLE_CUTOFF_MS = 2 * 60_000;
export const MAX_BUFFERED_SEGMENTS = 500;
export const PERIODIC_FLUSH_THRESHOLD_MS = 5 * 60_000;
export const HEARTBEAT_THROTTLE_MS = 15_000;

/**
 * Extracts only the folder basename so full local paths are never stored or transmitted.
 */
export function extractWorkspaceBasename(folderPathOrName: string): string {
  const cleaned = folderPathOrName.trim().replace(/\\/g, '/').replace(/\/+$/, '');
  const parts = cleaned.split('/').filter(Boolean);
  return (parts[parts.length - 1] ?? 'untitled').slice(0, 120);
}

/**
 * Reads the current Git branch name from `.git/HEAD` without spawning child processes.
 * Returns null if not a Git repo or in detached HEAD state.
 */
export function readGitBranchFromWorkspace(workspaceFsPath: string): string | null {
  try {
    const headPath = path.join(workspaceFsPath, '.git', 'HEAD');
    const content = fs.readFileSync(headPath, 'utf8').trim();
    const prefix = 'ref: refs/heads/';
    if (content.startsWith(prefix)) {
      return content.slice(prefix.length).trim().slice(0, 120) || null;
    }
    return null;
  } catch {
    return null;
  }
}

export class IdeTelemetryTracker {
  private active: ActiveIdeState | null = null;
  private paused = false;
  private buffer: IdeTelemetrySegmentInput[] = [];

  constructor(initialBuffer: IdeTelemetrySegmentInput[] = []) {
    this.buffer = initialBuffer.slice(-MAX_BUFFERED_SEGMENTS);
  }

  isPaused(): boolean {
    return this.paused;
  }

  setPaused(next: boolean, nowMs: number = Date.now()): void {
    if (next && !this.paused) {
      this.flushActive(nowMs);
    }
    this.paused = next;
  }

  getActive(): ActiveIdeState | null {
    return this.active;
  }

  getBuffered(): IdeTelemetrySegmentInput[] {
    return [...this.buffer];
  }

  recordHeartbeat(
    input: { workspaceName: string; language: string; branch: string | null },
    nowMs: number = Date.now(),
  ): void {
    if (this.paused) return;

    const workspaceName = extractWorkspaceBasename(input.workspaceName);
    const language = input.language.trim().toLowerCase().slice(0, 64) || 'plaintext';
    const branch = input.branch ? input.branch.trim().slice(0, 120) : null;

    if (!this.active) {
      this.active = {
        workspaceName,
        language,
        branch,
        startedAtMs: nowMs,
        lastHeartbeatMs: nowMs,
      };
      return;
    }

    const idleGap = nowMs - this.active.lastHeartbeatMs;
    const contextChanged =
      this.active.workspaceName !== workspaceName ||
      this.active.language !== language ||
      this.active.branch !== branch;

    if (idleGap > IDLE_CUTOFF_MS || contextChanged) {
      this.flushActive(idleGap > IDLE_CUTOFF_MS ? this.active.lastHeartbeatMs : nowMs);
      this.active = {
        workspaceName,
        language,
        branch,
        startedAtMs: nowMs,
        lastHeartbeatMs: nowMs,
      };
      return;
    }

    this.active.lastHeartbeatMs = nowMs;
  }

  flushActive(endMs: number = Date.now()): IdeTelemetrySegmentInput | null {
    if (!this.active) return null;
    const clampedEnd = Math.min(endMs, this.active.lastHeartbeatMs + IDLE_CUTOFF_MS);
    const durationSeconds = Math.round((clampedEnd - this.active.startedAtMs) / 1000);
    const current = this.active;
    this.active = null;

    if (durationSeconds < 1) return null;

    const segment: IdeTelemetrySegmentInput = {
      segmentId: `vscode_${randomUUID()}`,
      workspaceName: current.workspaceName,
      language: current.language,
      branch: current.branch,
      startedAt: new Date(current.startedAtMs).toISOString(),
      endedAt: new Date(clampedEnd).toISOString(),
      durationSeconds,
    };

    const prev = this.buffer[this.buffer.length - 1];
    if (
      prev &&
      prev.workspaceName === segment.workspaceName &&
      prev.language === segment.language &&
      prev.branch === segment.branch
    ) {
      const prevEndMs = Date.parse(prev.endedAt);
      const gapMs = current.startedAtMs - prevEndMs;
      if (!Number.isNaN(prevEndMs) && gapMs >= 0 && gapMs <= IDLE_CUTOFF_MS) {
        const mergedEndMs = Math.max(prevEndMs, clampedEnd);
        const mergedStartMs = Date.parse(prev.startedAt);
        const mergedDuration = Math.round((mergedEndMs - mergedStartMs) / 1000);
        if (mergedDuration <= 86_400) {
          prev.endedAt = new Date(mergedEndMs).toISOString();
          prev.durationSeconds = mergedDuration;
          return prev;
        }
      }
    }

    this.buffer.push(segment);
    if (this.buffer.length > MAX_BUFFERED_SEGMENTS) {
      this.buffer = this.buffer.slice(-MAX_BUFFERED_SEGMENTS);
    }
    return segment;
  }

  /**
   * Flushes the active segment only when it has gone idle or reached the periodic threshold,
   * preventing 60s sync timers from fragmenting continuous coding sessions.
   */
  flushIfIdleOrLong(nowMs: number = Date.now()): IdeTelemetrySegmentInput | null {
    if (!this.active) return null;
    const idleGap = nowMs - this.active.lastHeartbeatMs;
    const elapsed = nowMs - this.active.startedAtMs;
    if (idleGap >= IDLE_CUTOFF_MS || elapsed >= PERIODIC_FLUSH_THRESHOLD_MS) {
      return this.flushActive(nowMs);
    }
    return null;
  }

  drainBatch(maxSize = 50): IdeTelemetrySegmentInput[] {
    return this.buffer.slice(0, maxSize);
  }

  acknowledgeBatch(count: number): void {
    if (count > 0) {
      this.buffer = this.buffer.slice(count);
    }
  }
}
