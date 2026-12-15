import type {
  ActivitySegmentInput,
  TrackingStatus,
  WorkingScheduleConfig,
} from '@devtrack/shared-types';
import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import { randomUUID } from 'crypto';
import { powerMonitor } from 'electron';
import * as http from 'http';
import { isWithinWorkingSchedule } from './schedule';
import { detectWindowsForegroundApp } from './windows-tracker';

export interface FocusTimerBridgePayload {
  active: boolean;
  title?: string;
  remainingSeconds?: number;
  targetMinutes?: number;
  running?: boolean;
}

export interface CompanionConfig {
  apiUrl: string;
  deviceToken: string;
  bridgePort: number;
  onFocusTimerUpdate?: (payload: FocusTimerBridgePayload) => void;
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
  private pendingBatch: ActivitySegmentInput[] = [];
  private latestBrowserDomain: { domain: string; browserName: string; updatedAt: number } | null = null;
  private pollTimer: NodeJS.Timeout | null = null;
  private syncTimer: NodeJS.Timeout | null = null;
  private bridgeServer: http.Server | null = null;

  constructor(private config: CompanionConfig) {}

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
    this.bridgeServer?.close();
  }

  updateConfig(partial: Partial<CompanionConfig>): void {
    this.config = { ...this.config, ...partial };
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
      pendingSegments: this.pendingBatch.length,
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
          appName: fg.appName,
          executableName: fg.executableName,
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
          appName: fg.appName,
          executableName: fg.executableName,
          windowTitle: fg.windowTitle,
          workspaceName: fg.workspaceName,
          isIdle: false,
        },
        now,
      );
    }

    // Track Spotify background audio separately without double-counting foreground active time
    if (fg.spotifyRunningInBackground) {
      this.pendingBatch.push({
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
      this.pendingBatch.push({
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
        startedAt: this.activeSegment.startedAt.toISOString(),
        endedAt: now.toISOString(),
        durationSeconds,
      });
    }
    this.activeSegment = null;
  }

  async syncNow(): Promise<{ synced: number; error?: string }> {
    if (!this.config.deviceToken) {
      return { synced: 0, error: 'Device token not configured' };
    }

    const batch = this.pendingBatch.splice(0, 100);
    try {
      const res = await fetch(`${this.config.apiUrl}/desktop/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Token': this.config.deviceToken,
        },
        body: JSON.stringify({ segments: batch, status: this.status }),
      });

      if (!res.ok) {
        this.pendingBatch.unshift(...batch);
        this.status = 'sync_error';
        return { synced: 0, error: `HTTP ${res.status}` };
      }

      const json = (await res.json()) as {
        data?: { schedule?: WorkingScheduleConfig & { isPaused?: boolean } };
      };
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
      this.pendingBatch.unshift(...batch);
      this.status = 'sync_error';
      return { synced: 0, error: (err as Error).message };
    }
  }

  private startBrowserBridge(): void {
    this.bridgeServer = http.createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }
      if (req.method === 'POST' && req.url === '/focus-timer') {
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body) as FocusTimerBridgePayload;
            this.config.onFocusTimerUpdate?.(parsed);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.writeHead(400);
            res.end();
          }
        });
        return;
      }
      if (req.method === 'POST' && req.url === '/browser-event') {
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body) as {
              domain?: string;
              browserName?: string;
            };
            if (parsed.domain) {
              this.latestBrowserDomain = {
                domain: parsed.domain.toLowerCase(),
                browserName: parsed.browserName ?? 'Browser',
                updatedAt: Date.now(),
              };
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.writeHead(400);
            res.end();
          }
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });

    this.bridgeServer.listen(this.config.bridgePort, '127.0.0.1');
  }
}
