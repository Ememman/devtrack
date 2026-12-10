import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      ok: true,
      name: 'DevTrack API',
      service: 'DevTrack Backend API & Activity Sync Server',
      version: '0.1.0',
      status: 'online',
      apiPrefix: '/api/v1',
      healthCheck: '/api/v1/health',
      endpoints: {
        health: '/api/v1/health',
        auth: '/api/v1/auth',
        github: '/api/v1/github',
        desktop: '/api/v1/desktop',
        productivity: '/api/v1/productivity',
        wrapped: '/api/v1/wrapped',
      },
    };
  }
}
