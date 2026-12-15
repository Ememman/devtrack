import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { HealthStatus } from '@devtrack/shared-types';
import { Connection, Model } from 'mongoose';
import { GitHubAccount, GitHubAccountDocument } from '../schemas';

const SYNC_STALE_THRESHOLD_MINUTES = 120;

@Injectable()
export class HealthService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(GitHubAccount.name)
    private readonly ghAccountModel: Model<GitHubAccountDocument>,
  ) {}

  async getHealth(): Promise<HealthStatus> {
    const readyState = this.connection.readyState;
    let dbStatus: HealthStatus['database']['status'] =
      readyState === 1
        ? 'connected'
        : readyState === 2
          ? 'connecting'
          : 'disconnected';

    let latencyMs: number | undefined;
    if (dbStatus === 'connected' && this.connection.db) {
      const start = Date.now();
      try {
        await this.connection.db.admin().ping();
        latencyMs = Date.now() - start;
      } catch {
        dbStatus = 'disconnected';
      }
    }

    let lastGitHubSyncAt: string | null = null;
    let stale = false;
    if (dbStatus === 'connected') {
      try {
        const latest = await this.ghAccountModel
          .findOne({ isActive: true })
          .sort({ lastSyncedAt: -1 })
          .select({ lastSyncedAt: 1 })
          .lean()
          .exec();
        if (latest) {
          lastGitHubSyncAt = latest.lastSyncedAt
            ? new Date(latest.lastSyncedAt).toISOString()
            : null;
          if (latest.lastSyncedAt) {
            const ageMs = Date.now() - new Date(latest.lastSyncedAt).getTime();
            stale = ageMs > SYNC_STALE_THRESHOLD_MINUTES * 60_000;
          } else {
            stale = true;
          }
        }
      } catch {
        // Non-fatal: sync freshness is best-effort
      }
    }

    return {
      status: dbStatus === 'connected' ? 'ok' : 'degraded',
      service: 'devtrack-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: dbStatus,
        ...(latencyMs !== undefined ? { latencyMs } : {}),
      },
      sync: {
        lastGitHubSyncAt,
        stale,
        staleThresholdMinutes: SYNC_STALE_THRESHOLD_MINUTES,
      },
    };
  }
}
