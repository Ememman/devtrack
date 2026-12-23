import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ActivitySegment,
  ActivitySegmentSchema,
  ApiKey,
  ApiKeySchema,
  Commit,
  CommitSchema,
  Device,
  DeviceSchema,
  GitHubAccount,
  GitHubAccountSchema,
  Goal,
  GoalSchema,
  JournalEntry,
  JournalEntrySchema,
  Project,
  ProjectSchema,
  Repository,
  RepositorySchema,
  Session,
  SessionSchema,
  TrackedApplication,
  TrackedApplicationSchema,
  TrackingSchedule,
  TrackingScheduleSchema,
  User,
  UserPreference,
  UserPreferenceSchema,
  UserSchema,
} from '../schemas';
import { AuthModule } from '../auth/auth.module';
import { ProductivityModule } from '../productivity/productivity.module';
import { SettingsController } from './settings.controller';

@Module({
  imports: [
    AuthModule,
    ProductivityModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: UserPreference.name, schema: UserPreferenceSchema },
      { name: Session.name, schema: SessionSchema },
      { name: Repository.name, schema: RepositorySchema },
      { name: Project.name, schema: ProjectSchema },
      { name: JournalEntry.name, schema: JournalEntrySchema },
      { name: Goal.name, schema: GoalSchema },
      { name: ActivitySegment.name, schema: ActivitySegmentSchema },
      { name: ApiKey.name, schema: ApiKeySchema },
      { name: Commit.name, schema: CommitSchema },
      { name: GitHubAccount.name, schema: GitHubAccountSchema },
      { name: Device.name, schema: DeviceSchema },
      { name: TrackingSchedule.name, schema: TrackingScheduleSchema },
      { name: TrackedApplication.name, schema: TrackedApplicationSchema },
    ]),
  ],
  controllers: [SettingsController],
})
export class SettingsModule {}
