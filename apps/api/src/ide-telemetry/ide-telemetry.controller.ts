import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ideTelemetryBatchSchema, type IdeTelemetryBatchInput } from '@devtrack/validation';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { IdeTelemetryService } from './ide-telemetry.service';

@Controller('ide-telemetry')
export class IdeTelemetryController {
  constructor(private readonly ideTelemetryService: IdeTelemetryService) {}

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('batch')
  @HttpCode(HttpStatus.CREATED)
  async ingestBatch(
    @Headers('authorization') authHeader: string | undefined,
    @Body(new ZodValidationPipe(ideTelemetryBatchSchema)) body: IdeTelemetryBatchInput,
  ) {
    const raw = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!raw) {
      throw new UnauthorizedException('Missing Authorization: Bearer dt_pat_* header');
    }
    const userId = await this.ideTelemetryService.authenticatePatForIdeWrite(raw);
    return this.ideTelemetryService.ingestBatch(userId, body.segments);
  }

  @Get('summary')
  getSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query('days') days?: string,
  ) {
    return this.ideTelemetryService.getSummary(user.userId, days ? Number(days) : 7);
  }
}
