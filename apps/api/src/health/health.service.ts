import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { HealthStatus } from '@devtrack/shared-types';
import { Connection } from 'mongoose';

@Injectable()
export class HealthService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  getHealth(): HealthStatus {
    const readyState = this.connection.readyState;
    const dbStatus: HealthStatus['database']['status'] =
      readyState === 1
        ? 'connected'
        : readyState === 2
          ? 'connecting'
          : 'disconnected';

    return {
      status: dbStatus === 'connected' ? 'ok' : 'degraded',
      service: 'devtrack-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: dbStatus,
      },
    };
  }
}
