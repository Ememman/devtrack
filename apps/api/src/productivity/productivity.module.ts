import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Activity,
  ActivitySchema,
  ActivitySegment,
  ActivitySegmentSchema,
  DailyProductivityRollup,
  DailyProductivityRollupSchema,
  FocusSession,
  FocusSessionSchema,
  JournalEntry,
  JournalEntrySchema,
  UserPreference,
  UserPreferenceSchema,
} from '../schemas';
import { DataLifecycleService } from './data-lifecycle.service';
import { ProductivityController } from './productivity.controller';
import { ProductivityService } from './productivity.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ActivitySegment.name, schema: ActivitySegmentSchema },
      { name: DailyProductivityRollup.name, schema: DailyProductivityRollupSchema },
      { name: FocusSession.name, schema: FocusSessionSchema },
      { name: Activity.name, schema: ActivitySchema },
      { name: JournalEntry.name, schema: JournalEntrySchema },
      { name: UserPreference.name, schema: UserPreferenceSchema },
    ]),
  ],
  controllers: [ProductivityController],
  providers: [ProductivityService, DataLifecycleService],
  exports: [ProductivityService, DataLifecycleService],
})
export class ProductivityModule {}
