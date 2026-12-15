import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ActivitySegment,
  ActivitySegmentSchema,
  ApplicationSession,
  ApplicationSessionSchema,
  BrowserSession,
  BrowserSessionSchema,
  Device,
  DeviceSchema,
  DistractionSession,
  DistractionSessionSchema,
  Project,
  ProjectSchema,
  Repository,
  RepositorySchema,
  SyncLog,
  SyncLogSchema,
  TrackedApplication,
  TrackedApplicationSchema,
  TrackingSchedule,
  TrackingScheduleSchema,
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
      { name: TrackedApplication.name, schema: TrackedApplicationSchema },
      { name: TrackingSchedule.name, schema: TrackingScheduleSchema },
      { name: DistractionSession.name, schema: DistractionSessionSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Repository.name, schema: RepositorySchema },
      { name: SyncLog.name, schema: SyncLogSchema },
    ]),
  ],
  controllers: [DesktopTrackingController],
  providers: [DesktopTrackingService],
  exports: [DesktopTrackingService],
})
export class DesktopTrackingModule {}
