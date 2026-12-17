import type {
  ActivitySegmentInput,
  BridgeFocusTimerPayload,
  TrackingStatus,
  WorkingScheduleConfig,
} from '@devtrack/shared-types';
import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import { randomUUID } from 'crypto';
import { app, powerMonitor } from 'electron';
import * as path from 'path';
import { LocalBridgeServer } from './local-bridge';
import {
  computeBackoffMs,
  computeClockSkewMs,
  PersistentOfflineQueue,
} from './offline-queue';
import { applyPrivacyFilter } from './privacy-filter';
import { isWithinWorkingSchedule } from './schedule';
import { detectWindowsForegroundApp } from './windows-tracker';

export type FocusTimerBridgePayload = BridgeFocusTimerPayload;

export interface CompanionConfig {
  apiUrl: string;
  deviceToken: string;
  bridgePort: number;
  bridgeSecret: string;
  allowedWebOrigins: string[];
  allowedExtensionIds: string[];
  onFocusTimerUpdate?: (payload: BridgeFocusTimerPayload) => void;
}

interface ActiveSegmentState {
  source: 'desktop' | 'browser';
  appName: string;
  executableName?: string;
  windowTitle?: string;
  domain?: string;
  browserName?: string;
  workspaceName?: string;
  isIdle: boolean;
  startedAt: Date;
}

const BROWSER_EXECUTABLES = new Set(['chrome.exe', 'msedge.exe', 'firefox.exe']);

export class DesktopTrackerEngine {
  private schedule: WorkingScheduleConfig = DEFAULT_WORKING_SCHEDULE;
  private isPaused = false;
  private isLockedOrSuspended = false;
  private status: TrackingStatus = 'outside_scheduled_hours';
  private activeSegment: ActiveSegmentState | null = null;
  private readonly offlineQueue: PersistentOfflineQueue;
  private syncFailureCount = 0;
  private nextSyncAllowedAt = 0;
  private clockSkewMs = 0;
  private tokenRevoked = false;
  private latestBrowserDomain: { domain: string; browserName: string; updatedAt: number } | null = null;
  private pollTimer: NodeJS.Timeout | null = null;
  private syncTimer: NodeJS.Timeout | null = null;
  private bridgeServer: LocalBridgeServer | null = null;

  constructor(private config: CompanionConfig) {
    const queuePath = path.join(app.getPath('userData'), 'pending-segments.json');
    this.offlineQueue = new PersistentOfflineQueue(queuePath);
  }

  start(): void {
    this.startBrowserBridge();

    powerMonitor.on('suspend', () => {
      this.isLockedOrSuspended = true;
      this.closeActiveSegment(new Date());
    });
    powerMonitor.on('lock-screen', () => {
      this.isLockedOrSuspended = true;
      this.closeActiveSegment(new Date());
    });
    powerMonitor.on('resume', () => {
      this.isLockedOrSuspended = false;
    });
    powerMonitor.on('unlock-screen', () => {
      this.isLockedOrSuspended = false;
    });

    this.pollTimer = setInterval(() => void this.tick(), 5000);
    this.syncTimer = setInterval(() => void this.syncNow(), 30_000);
    void this.tick();
  }

  stop(): void {
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (this.syncTimer) clearInterval(this.syncTimer);
    this.closeActiveSegment(new Date());
    void this.syncNow();
    void this.bridgeServer?.stop();
  }

  updateConfig(partial: Partial<CompanionConfig>): void {
    this.config = { ...this.config, ...partial };
    if (partial.deviceToken) {
      this.tokenRevoked = false;
      this.syncFailureCount = 0;
      this.nextSyncAllowedAt = 0;
    }
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.closeActiveSegment(new Date());
      this.status = 'paused';
    }
  }

  getState() {
    return {
      status: this.status,
      isPaused: this.isPaused,
      activeApp: this.activeSegment?.domain ?? this.activeSegment?.appName ?? null,
      pendingSegments: this.offlineQueue.length,
      quarantinedSegments: this.offlineQueue.quarantinedLength,
      tokenRevoked: this.tokenRevoked,
      scheduleTimezone: this.schedule.timezone,
      apiUrl: this.config.apiUrl,
      hasDeviceToken: Boolean(this.config.deviceToken),
    };
  }

  private async tick(): Promise<void> {
    const now = new Date();

    if (this.isPaused) {
      this.status = 'paused';
      this.closeActiveSegment(now);
      return;
    }

    if (this.isLockedOrSuspended || !isWithinWorkingSchedule(this.schedule, now)) {
      this.status = 'outside_scheduled_hours';
      this.closeActiveSegment(now);
      return;
    }

    const idleSeconds = powerMonitor.getSystemIdleTime();
    const idleThresholdSec = this.schedule.idleThresholdMinutes * 60;

    if (idleSeconds >= idleThresholdSec) {
      this.status = 'idle';
      this.switchSegment(
        {
          source: 'desktop',
          appName: 'System Idle',
          isIdle: true,
        },
        now,
      );
      return;
    }

    const fg = await detectWindowsForegroundApp();
    if (!fg) return;

    // Apply local privacy filter before any segment enters memory or network
    const filtered = applyPrivacyFilter({
      executableName: fg.executableName,
      appName: fg.appName,
      windowTitle: fg.windowTitle,
      workspaceName: fg.workspaceName,
    });
    if (filtered.blocked) {
      this.closeActiveSegment(now);
      return;
    }

    this.status = 'tracking_active';

    // Coordinate with browser extension to prevent double-counting generic browser vs website domain
    const hasFreshDomain =
      BROWSER_EXECUTABLES.has(fg.executableName) &&
      this.latestBrowserDomain &&
      Date.now() - this.latestBrowserDomain.updatedAt < 15_000;

    if (hasFreshDomain && this.latestBrowserDomain) {
      this.switchSegment(
        {
          source: 'browser',
          appName: filtered.appName,
          executableName: filtered.executableName,
          domain: this.latestBrowserDomain.domain,
          browserName: this.latestBrowserDomain.browserName,
          isIdle: false,
        },
        now,
      );
    } else {
      this.switchSegment(
        {
          source: 'desktop',
          appName: filtered.appName,
          executableName: filtered.executableName,
          windowTitle: filtered.windowTitle,
          workspaceName: filtered.workspaceName,
          isIdle: false,
        },
        now,
      );
    }

    // Track Spotify background audio separately without double-counting foreground active time
    if (fg.spotifyRunningInBackground) {
      this.offlineQueue.enqueue({
        segmentId: `bg-spotify-${Math.floor(now.getTime() / 5000)}`,
        source: 'desktop',
        appName: 'Spotify',
        executableName: 'spotify.exe',
        isBackgroundAudio: true,
        isIdle: false,
        classification: 'neutral',
        startedAt: new Date(now.getTime() - 5000).toISOString(),
        endedAt: now.toISOString(),
        durationSeconds: 5,
      });
    }
  }

  private switchSegment(
    next: Omit<ActiveSegmentState, 'startedAt'>,
    now: Date,
  ): void {
    const prevKey = this.activeSegment
      ? `${this.activeSegment.source}:${this.activeSegment.domain ?? this.activeSegment.appName}:${this.activeSegment.isIdle}`
      : null;
    const nextKey = `${next.source}:${next.domain ?? next.appName}:${next.isIdle}`;

    if (prevKey === nextKey) return;

    this.closeActiveSegment(now);
    this.activeSegment = { ...next, startedAt: now };
  }

  private closeActiveSegment(now: Date): void {
    if (!this.activeSegment) return;
    const durationSeconds = Math.round(
      (now.getTime() - this.activeSegment.startedAt.getTime()) / 1000,
    );
    if (durationSeconds >= 2) {
      const adjustedStart = new Date(this.activeSegment.startedAt.getTime() + this.clockSkewMs);
      const adjustedEnd = new Date(now.getTime() + this.clockSkewMs);
      this.offlineQueue.enqueue({
        segmentId: randomUUID(),
        source: this.activeSegment.source,
        appName: this.activeSegment.appName,
        executableName: this.activeSegment.executableName,
        windowTitle: this.activeSegment.windowTitle,
        domain: this.activeSegment.domain,
        browserName: this.activeSegment.browserName,
        workspaceName: this.activeSegment.workspaceName,
        isIdle: this.activeSegment.isIdle,
        isBackgroundAudio: false,
        startedAt: adjustedStart.toISOString(),
        endedAt: adjustedEnd.toISOString(),
        durationSeconds,
      });
    }
    this.activeSegment = null;
  }

  async syncNow(force = false): Promise<{ synced: number; error?: string }> {
    if (!this.config.deviceToken) {
      return { synced: 0, error: 'Device token not configured' };
    }
    if (this.tokenRevoked && !force) {
      return { synced: 0, error: 'Device token revoked — register a new device in Settings' };
    }
    if (!force && Date.now() < this.nextSyncAllowedAt) {
      return { synced: 0 };
    }

    const batch = this.offlineQueue.drain(100);
    const batchId = randomUUID();
    try {
      const res = await fetch(`${this.config.apiUrl}/desktop/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Token': this.config.deviceToken,
          'X-Idempotency-Key': batchId,
          'X-Request-Id': `desktop-${batchId}`,
        },
        body: JSON.stringify({ segments: batch, status: this.status }),
      });

      if (res.status === 401) {
        this.offlineQueue.requeueFront(batch);
        this.tokenRevoked = true;
        this.status = 'sync_error';
        return { synced: 0, error: 'Device token revoked or invalid (HTTP 401)' };
      }

      if (res.status === 400 || res.status === 422) {
        // Poison batch: quarantine so valid future segments are never head-of-line blocked
        this.offlineQueue.quarantine(batch, `HTTP ${res.status}`);
        return { synced: 0, error: `Quarantined invalid batch (HTTP ${res.status})` };
      }

      if (!res.ok) {
        this.offlineQueue.requeueFront(batch);
        this.syncFailureCount += 1;
        this.nextSyncAllowedAt = Date.now() + computeBackoffMs(this.syncFailureCount - 1);
        this.status = 'sync_error';
        return { synced: 0, error: `HTTP ${res.status}` };
      }

      this.tokenRevoked = false;
      this.syncFailureCount = 0;
      this.nextSyncAllowedAt = 0;

      const json = (await res.json()) as {
        data?: {
          serverTime?: string;
          schedule?: WorkingScheduleConfig & { isPaused?: boolean };
        };
      };
      if (json.data?.serverTime) {
        this.clockSkewMs = computeClockSkewMs(json.data.serverTime, Date.now());
      }
      if (json.data?.schedule) {
        this.schedule = {
          timezone: json.data.schedule.timezone,
          idleThresholdMinutes: json.data.schedule.idleThresholdMinutes,
          windows: json.data.schedule.windows,
        };
        if (typeof json.data.schedule.isPaused === 'boolean') {
          this.isPaused = json.data.schedule.isPaused;
        }
      }
      return { synced: batch.length };
    } catch (err) {
      this.offlineQueue.requeueFront(batch);
      this.syncFailureCount += 1;
      this.nextSyncAllowedAt = Date.now() + computeBackoffMs(this.syncFailureCount - 1);
      this.status = 'sync_error';
      return { synced: 0, error: (err as Error).message };
    }
  }

  private startBrowserBridge(): void {
    this.bridgeServer = new LocalBridgeServer({
      port: this.config.bridgePort,
      getSecret: () => this.config.bridgeSecret,
      getAllowedWebOrigins: () => this.config.allowedWebOrigins,
      getAllowedExtensionIds: () => this.config.allowedExtensionIds,
      onBrowserEvent: (parsed) => {
        this.latestBrowserDomain = {
          domain: parsed.domain.toLowerCase(),
          browserName: parsed.browserName ?? 'Browser',
          updatedAt: Date.now(),
        };
      },
      onFocusTimerUpdate: (parsed) => {
        this.config.onFocusTimerUpdate?.(parsed);
      },
    });

    void this.bridgeServer.start().catch(() => {
      // Port may already be bound by another instance; handled gracefully
    });
  }
}
