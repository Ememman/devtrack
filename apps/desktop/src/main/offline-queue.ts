import type { ActivitySegmentInput } from '@devtrack/shared-types';
import * as fs from 'fs';
import * as path from 'path';

export const OFFLINE_QUEUE_SCHEMA_VERSION = 1;
const MAX_QUEUED_SEGMENTS = 5000;
const MAX_QUARANTINED_SEGMENTS = 500;
const MAX_SEGMENT_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface PersistedQueueV1 {
  version: typeof OFFLINE_QUEUE_SCHEMA_VERSION;
  items: ActivitySegmentInput[];
}

export interface QuarantinedEntry {
  quarantinedAt: string;
  reason: string;
  segment: ActivitySegmentInput;
}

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
 * Crash-safe, schema-versioned file-backed offline queue for desktop activity segments.
 * Features:
 * - Versioned on-disk envelope (`{ version: 1, items }`) with legacy raw-array migration
 * - Max size (5,000) & max age (30 days) eviction
 * - Corruption recovery (backs up unreadable file and resets cleanly)
 * - Poison-message quarantine (`quarantine.json`) so bad payloads never head-of-line block
 */
export class PersistentOfflineQueue {
  private items: ActivitySegmentInput[] = [];
  private quarantined: QuarantinedEntry[] = [];
  private readonly quarantinePath: string;

  constructor(private readonly filePath: string) {
    this.quarantinePath = `${filePath}.quarantine.json`;
    this.loadFromDisk();
    this.loadQuarantineFromDisk();
  }

  get length(): number {
    return this.items.length;
  }

  get quarantinedLength(): number {
    return this.quarantined.length;
  }

  getStats() {
    return {
      schemaVersion: OFFLINE_QUEUE_SCHEMA_VERSION,
      pendingCount: this.items.length,
      quarantinedCount: this.quarantined.length,
    };
  }

  enqueue(segment: ActivitySegmentInput): void {
    this.items.push(segment);
    this.pruneInMemory();
    this.persistToDisk();
  }

  drain(maxCount = 100): ActivitySegmentInput[] {
    this.pruneInMemory();
    if (this.items.length === 0) return [];
    const batch = this.items.splice(0, maxCount);
    this.persistToDisk();
    return batch;
  }

  requeueFront(batch: ActivitySegmentInput[]): void {
    if (batch.length === 0) return;
    this.items.unshift(...batch);
    this.pruneInMemory();
    this.persistToDisk();
  }

  /**
   * Moves rejected poison payloads (e.g. HTTP 400/422) into a bounded quarantine file
   * so they never block subsequent valid segments.
   */
  quarantine(batch: ActivitySegmentInput[], reason: string): void {
    if (batch.length === 0) return;
    const nowIso = new Date().toISOString();
    for (const segment of batch) {
      this.quarantined.push({ quarantinedAt: nowIso, reason, segment });
    }
    if (this.quarantined.length > MAX_QUARANTINED_SEGMENTS) {
      this.quarantined = this.quarantined.slice(
        this.quarantined.length - MAX_QUARANTINED_SEGMENTS,
      );
    }
    this.persistQuarantineToDisk();
  }

  private pruneInMemory(nowMs: number = Date.now()): void {
    const minTs = nowMs - MAX_SEGMENT_AGE_MS;
    this.items = this.items.filter((seg) => {
      const ts = Date.parse(seg.startedAt);
      return Number.isFinite(ts) && ts >= minTs;
    });
    if (this.items.length > MAX_QUEUED_SEGMENTS) {
      this.items = this.items.slice(this.items.length - MAX_QUEUED_SEGMENTS);
    }
  }

  private loadFromDisk(): void {
    if (!fs.existsSync(this.filePath)) {
      this.items = [];
      return;
    }
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        // Backward-compatible migration from legacy unversioned array format
        this.items = parsed as ActivitySegmentInput[];
        this.pruneInMemory();
        this.persistToDisk();
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        (parsed as PersistedQueueV1).version === OFFLINE_QUEUE_SCHEMA_VERSION &&
        Array.isArray((parsed as PersistedQueueV1).items)
      ) {
        this.items = (parsed as PersistedQueueV1).items;
        this.pruneInMemory();
      } else {
        this.items = [];
      }
    } catch {
      // Corrupt file recovery: preserve forensic copy and reset cleanly
      try {
        fs.copyFileSync(this.filePath, `${this.filePath}.corrupt`);
      } catch {
        // ignore backup errors
      }
      this.items = [];
      this.persistToDisk();
    }
  }

  private loadQuarantineFromDisk(): void {
    try {
      if (!fs.existsSync(this.quarantinePath)) return;
      const parsed = JSON.parse(fs.readFileSync(this.quarantinePath, 'utf8')) as unknown;
      if (Array.isArray(parsed)) {
        this.quarantined = parsed.slice(-MAX_QUARANTINED_SEGMENTS) as QuarantinedEntry[];
      }
    } catch {
      this.quarantined = [];
    }
  }

  private persistToDisk(): void {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      const payload: PersistedQueueV1 = {
        version: OFFLINE_QUEUE_SCHEMA_VERSION,
        items: this.items,
      };
      fs.writeFileSync(tmpPath, JSON.stringify(payload), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch {
      // Ignore transient filesystem errors; in-memory queue still intact
    }
  }

  private persistQuarantineToDisk(): void {
    try {
      fs.mkdirSync(path.dirname(this.quarantinePath), { recursive: true });
      const tmpPath = `${this.quarantinePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.quarantined), 'utf8');
      fs.renameSync(tmpPath, this.quarantinePath);
    } catch {
      // ignore
    }
  }
}
