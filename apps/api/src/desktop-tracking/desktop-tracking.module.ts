import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ActivitySegment,
  ActivitySegmentSchema,
  ApplicationSession,
  ApplicationSessionSchema,
  BrowserSession,
  BrowserSessionSchema,
  DailyProductivityRollup,
  DailyProductivityRollupSchema,
  Device,
  DeviceSchema,
  DistractionSession,
  DistractionSessionSchema,
  Project,
  ProjectSchema,
  Repository,
  RepositorySchema,
  SyncBatchIdempotency,
  SyncBatchIdempotencySchema,
  SyncLog,
  SyncLogSchema,
  TrackedApplication,
  TrackedApplicationSchema,
  TrackingSchedule,
  TrackingScheduleSchema,
  UserPreference,
  UserPreferenceSchema,
} from '../schemas';
import { DesktopTrackingController } from './desktop-tracking.controller';
import { DesktopTrackingService } from './desktop-tracking.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Device.name, schema: DeviceSchema },
      { name: ApplicationSession.name, schema: ApplicationSessionSchema },
      { name: ActivitySegment.name, schema: ActivitySegmentSchema },
      { name: BrowserSession.name, schema: BrowserSessionSchema },
      { name: DailyProductivityRollup.name, schema: DailyProductivityRollupSchema },
      { name: TrackedApplication.name, schema: TrackedApplicationSchema },
      { name: TrackingSchedule.name, schema: TrackingScheduleSchema },
      { name: DistractionSession.name, schema: DistractionSessionSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Repository.name, schema: RepositorySchema },
      { name: SyncBatchIdempotency.name, schema: SyncBatchIdempotencySchema },
      { name: SyncLog.name, schema: SyncLogSchema },
      { name: UserPreference.name, schema: UserPreferenceSchema },
    ]),
  ],
  controllers: [DesktopTrackingController],
  providers: [DesktopTrackingService],
  exports: [DesktopTrackingService],
})
export class DesktopTrackingModule {}
