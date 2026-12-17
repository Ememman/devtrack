import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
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
   */
  @Public()
  @Get('metrics')
  async metrics() {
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
