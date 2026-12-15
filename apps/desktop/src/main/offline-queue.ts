import type { ActivitySegmentInput } from '@devtrack/shared-types';
import * as fs from 'fs';
import * as path from 'path';

const MAX_QUEUED_SEGMENTS = 5000;

/**
 * Computes exponential backoff delay with +/-25% jitter.
 */
export function computeBackoffMs(
  attempt: number,
  baseMs = 5_000,
  maxMs = 5 * 60_000,
  randomFn: () => number = Math.random,
): number {
  const safeAttempt = Math.max(0, attempt);
  const exp = Math.min(maxMs, baseMs * Math.pow(2, safeAttempt));
  const jitterFactor = 0.75 + randomFn() * 0.5;
  return Math.round(exp * jitterFactor);
}

/**
 * Computes clock skew offset (serverMs - localMs) when drift exceeds 15 seconds.
 * Returns 0 when within normal network jitter (< 15s).
 */
export function computeClockSkewMs(
  serverTimeIso: string,
  localNowMs = Date.now(),
): number {
  const serverMs = Date.parse(serverTimeIso);
  if (!Number.isFinite(serverMs)) return 0;
  const diff = serverMs - localNowMs;
  return Math.abs(diff) > 15_000 ? diff : 0;
}

/**
 * Crash-safe atomic file-backed offline queue for desktop activity segments.
 * Survives Electron restarts, crashes, and prolonged offline periods.
 */
export class PersistentOfflineQueue {
  private items: ActivitySegmentInput[] = [];

  constructor(private readonly filePath: string) {
    this.loadFromDisk();
  }

  get length(): number {
    return this.items.length;
  }

  enqueue(segment: ActivitySegmentInput): void {
    this.items.push(segment);
    if (this.items.length > MAX_QUEUED_SEGMENTS) {
      this.items = this.items.slice(this.items.length - MAX_QUEUED_SEGMENTS);
    }
    this.persistToDisk();
  }

  drain(maxCount = 100): ActivitySegmentInput[] {
    if (this.items.length === 0) return [];
    const batch = this.items.splice(0, maxCount);
    this.persistToDisk();
    return batch;
  }

  requeueFront(batch: ActivitySegmentInput[]): void {
    if (batch.length === 0) return;
    this.items.unshift(...batch);
    if (this.items.length > MAX_QUEUED_SEGMENTS) {
      this.items = this.items.slice(this.items.length - MAX_QUEUED_SEGMENTS);
    }
    this.persistToDisk();
  }

  private loadFromDisk(): void {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        this.items = parsed.slice(-MAX_QUEUED_SEGMENTS) as ActivitySegmentInput[];
      }
    } catch {
      this.items = [];
    }
  }

  private persistToDisk(): void {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.items), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch {
      // Ignore transient filesystem errors; in-memory queue still intact
    }
  }
}
