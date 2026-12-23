import {
  Controller,
  Get,
  Headers,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { Public } from '../auth/decorators/public.decorator';
import { metricsRegistry } from '../common/observability/metrics.registry';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Public()
  @Get()
  check() {
    return this.healthService.getHealth();
  }

  /**
   * Readiness probe: returns 200 only when MongoDB ping succeeds, else 503.
   */
  @Public()
  @Get('ready')
  async ready() {
    const health = await this.healthService.getHealth();
    if (health.status !== 'ok') {
      throw new ServiceUnavailableException({
        status: 'not_ready',
        database: health.database,
        timestamp: health.timestamp,
      });
    }
    return { ready: true, ...health };
  }

  /**
   * Non-PII operational metrics snapshot for monitoring & alerting.
   * When `METRICS_SECRET` (or `CRON_SYNC_SECRET` in production) is set,
   * requires a matching timing-safe `X-Metrics-Secret` header.
   */
  @Public()
  @Get('metrics')
  async metrics(@Headers('x-metrics-secret') providedSecret?: string) {
    const isProduction = process.env.NODE_ENV === 'production';
    const expectedSecret =
      process.env.METRICS_SECRET?.trim() ||
      (isProduction ? process.env.CRON_SYNC_SECRET?.trim() : '');

    if (isProduction && !expectedSecret) {
      throw new UnauthorizedException(
        'Metrics endpoint is disabled in production until METRICS_SECRET is configured',
      );
    }

    if (expectedSecret) {
      if (!providedSecret) {
        throw new UnauthorizedException('Missing X-Metrics-Secret header');
      }
      const a = Buffer.from(expectedSecret, 'utf8');
      const b = Buffer.from(providedSecret, 'utf8');
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        throw new UnauthorizedException('Invalid X-Metrics-Secret header');
      }
    }

    const health = await this.healthService.getHealth();
    const mem = process.memoryUsage();
    return {
      timestamp: new Date().toISOString(),
      uptimeSeconds: health.uptimeSeconds,
      databaseLatencyMs: health.database.latencyMs ?? null,
      databaseStatus: health.database.status,
      syncStale: health.sync?.stale ?? false,
      lastGitHubSyncAt: health.sync?.lastGitHubSyncAt ?? null,
      memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
      counters: metricsRegistry.snapshot(),
    };
  }

  @Public()
  @Get('ping')
  ping() {
    return { ok: true, timestamp: new Date().toISOString() };
  }
}
