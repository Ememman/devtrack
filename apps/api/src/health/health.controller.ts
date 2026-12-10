import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Public()
  @Get()
  check() {
    return this.healthService.getHealth();
  }

  @Public()
  @Get('ping')
  ping() {
    return { ok: true, timestamp: new Date().toISOString() };
  }
}
