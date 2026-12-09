import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'DevTrack API',
      version: '0.1.0',
      phase: 'Phase 1 — Project Foundation',
      documentation: '/api/v1/health',
    };
  }
}
