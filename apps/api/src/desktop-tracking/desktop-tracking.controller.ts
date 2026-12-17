import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  ActivityClassification,
  ActivitySegmentInput,
  DailyScheduleWindow,
  TrackingStatus,
} from '@devtrack/shared-types';
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { DesktopTrackingService } from './desktop-tracking.service';

class RegisterDeviceDto {
  @IsString()
  name!: string;

  @IsString()
  @IsOptional()
  platform?: string;
}

class BatchActivitiesDto {
  @IsArray()
  segments!: ActivitySegmentInput[];

  @IsString()
  @IsOptional()
  status?: TrackingStatus;
}

class UpdateScheduleDto {
  @IsString()
  @IsOptional()
  timezone?: string;

  @IsNumber()
  @IsOptional()
  idleThresholdMinutes?: number;

  @IsArray()
  @IsOptional()
  windows?: DailyScheduleWindow[];
}

class UpsertRuleDto {
  @IsString()
  kind!: 'app' | 'domain';

  @IsString()
  identifier!: string;

  @IsString()
  displayName!: string;

  @IsString()
  classification!: ActivityClassification;

  @IsBoolean()
  @IsOptional()
  excluded?: boolean;

  @IsBoolean()
  @IsOptional()
  whitelisted?: boolean;

  @IsString()
  @IsOptional()
  projectId?: string | null;
}

@Controller()
export class DesktopTrackingController {
  constructor(private readonly desktopService: DesktopTrackingService) {}

  @Post('desktop/devices/register')
  registerDevice(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RegisterDeviceDto,
  ) {
    return this.desktopService.registerDevice(user.userId, dto.name, dto.platform);
  }

  @Get('desktop/devices')
  listDevices(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.listDevices(user.userId);
  }

  @Delete('desktop/devices/:id')
  revokeDevice(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.desktopService.revokeDevice(user.userId, id);
  }

  @Get('desktop/status')
  getStatus(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.getDesktopStatus(user.userId);
  }

  @Public()
  @Post('desktop/sessions/start')
  async startSession(@Headers('x-device-token') deviceToken?: string) {
    if (!deviceToken) {
      throw new UnauthorizedException('Missing X-Device-Token header');
    }
    const { userId, deviceId } =
      await this.desktopService.resolveUserFromDeviceToken(deviceToken);
    return this.desktopService.startSession(userId, deviceId);
  }

  @Public()
  @Post('desktop/sessions/end')
  async endSession(
    @Headers('x-device-token') deviceToken?: string,
    @Body('sessionId') sessionId?: string,
  ) {
    if (!deviceToken) {
      throw new UnauthorizedException('Missing X-Device-Token header');
    }
    const { userId, deviceId } =
      await this.desktopService.resolveUserFromDeviceToken(deviceToken);
    return this.desktopService.endSession(userId, sessionId, deviceId);
  }

  @Public()
  @Post('desktop/activities/batch')
  async ingestBatch(
    @Headers('x-device-token') deviceToken: string | undefined,
    @Headers('x-idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: BatchActivitiesDto,
  ) {
    if (!deviceToken) {
      throw new UnauthorizedException('Missing X-Device-Token header');
    }
    const { userId, deviceId } =
      await this.desktopService.resolveUserFromDeviceToken(deviceToken);
    return this.desktopService.ingestBatch(
      userId,
      dto.segments,
      deviceId,
      dto.status,
      idempotencyKey,
    );
  }

  @Public()
  @Post('desktop/sync')
  async syncFromCompanion(
    @Headers('x-device-token') deviceToken: string | undefined,
    @Headers('x-idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: BatchActivitiesDto,
  ) {
    if (!deviceToken) {
      throw new UnauthorizedException('Missing X-Device-Token header');
    }
    const { userId, deviceId } =
      await this.desktopService.resolveUserFromDeviceToken(deviceToken);
    const [ingestResult, schedule] = await Promise.all([
      this.desktopService.ingestBatch(
        userId,
        dto.segments ?? [],
        deviceId,
        dto.status,
        idempotencyKey,
      ),
      this.desktopService.getOrCreateSchedule(userId),
    ]);
    return { ...ingestResult, schedule };
  }

  @Delete('desktop/history')
  clearHistory(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.deleteActivityHistory(user.userId);
  }

  @Get('desktop/segments')
  listSegments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date?: string,
    @Query('search') search?: string,
    @Query('projectId') projectId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.desktopService.listSegments(user.userId, {
      date,
      search,
      projectId,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('desktop/segments')
  createManualSegment(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
      appName: string;
      classification: ActivityClassification;
      startedAt: string;
      endedAt: string;
      projectId?: string | null;
      windowTitle?: string;
      domain?: string;
    },
  ) {
    return this.desktopService.createManualSegment(user.userId, body);
  }

  @Patch('desktop/segments/:id')
  updateSegment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body()
    body: {
      appName?: string;
      classification?: ActivityClassification;
      startedAt?: string;
      endedAt?: string;
      projectId?: string | null;
      windowTitle?: string;
    },
  ) {
    return this.desktopService.updateSegment(user.userId, id, body);
  }

  @Post('desktop/segments/:id/split')
  splitSegment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body('splitAt') splitAt: string,
  ) {
    return this.desktopService.splitSegment(user.userId, id, splitAt);
  }

  @Post('desktop/segments/merge')
  mergeSegments(
    @CurrentUser() user: AuthenticatedUser,
    @Body('segmentIds') segmentIds: string[],
  ) {
    return this.desktopService.mergeSegments(user.userId, segmentIds);
  }

  @Post('desktop/segments/restore')
  restoreSegments(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: { deleteIds?: string[]; restoreDocs?: Array<Record<string, unknown>> },
  ) {
    return this.desktopService.restoreSegments(user.userId, body);
  }

  @Post('desktop/segments/auto-map')
  autoMapSegments(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.autoMapSegmentsToProjects(user.userId);
  }

  @Get('desktop/segments/unassigned-summary')
  getUnassignedSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.getUnassignedTimeSummary(user.userId);
  }

  @Delete('desktop/segments/:id')
  deleteSegment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.desktopService.deleteSegment(user.userId, id);
  }

  @Get('schedules')
  getSchedule(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.getOrCreateSchedule(user.userId);
  }

  @Put('schedules')
  updateSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateScheduleDto,
  ) {
    return this.desktopService.updateSchedule(user.userId, dto);
  }

  @Post('schedules/pause')
  pause(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.setPaused(user.userId, true);
  }

  @Post('schedules/resume')
  resume(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.setPaused(user.userId, false);
  }

  @Get('classifications')
  listClassifications(@CurrentUser() user: AuthenticatedUser) {
    return this.desktopService.ensureDefaultRules(user.userId);
  }

  @Post('classifications')
  upsertClassification(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpsertRuleDto,
  ) {
    return this.desktopService.upsertRule(user.userId, dto);
  }

  @Delete('classifications/:id')
  deleteClassification(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.desktopService.deleteRule(user.userId, id);
  }

  @Post('classifications/rule-pack')
  applyRulePack(
    @CurrentUser() user: AuthenticatedUser,
    @Body('packName')
    packName: 'fullstack' | 'frontend-design' | 'data-ml' | 'deep-focus-strict',
  ) {
    return this.desktopService.applyRulePack(user.userId, packName);
  }

  @Post('classifications/explain')
  explainClassification(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
      appName?: string;
      executableName?: string;
      domain?: string;
      isIdle?: boolean;
      isBackgroundAudio?: boolean;
      projectId?: string | null;
    },
  ) {
    return this.desktopService.explainClassification(user.userId, body);
  }
}
