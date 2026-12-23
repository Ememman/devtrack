import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import {
  AiSummary,
  AiSummarySchema,
  CalendarEvent,
  CalendarEventSchema,
  Commit,
  CommitSchema,
  DailyProductivityRollup,
  DailyProductivityRollupSchema,
  IdeTelemetrySegment,
  IdeTelemetrySegmentSchema,
  Issue,
  IssueSchema,
  PullRequest,
  PullRequestSchema,
  Review,
  ReviewSchema,
  UserPreference,
  UserPreferenceSchema,
} from '../schemas';
import { AiSummariesController } from './ai-summaries.controller';
import { AiSummariesService } from './ai-summaries.service';

@Module({
  imports: [
    AuditModule,
    MongooseModule.forFeature([
      { name: AiSummary.name, schema: AiSummarySchema },
      { name: UserPreference.name, schema: UserPreferenceSchema },
      { name: Commit.name, schema: CommitSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
      { name: Issue.name, schema: IssueSchema },
      { name: Review.name, schema: ReviewSchema },
      { name: DailyProductivityRollup.name, schema: DailyProductivityRollupSchema },
      { name: IdeTelemetrySegment.name, schema: IdeTelemetrySegmentSchema },
      { name: CalendarEvent.name, schema: CalendarEventSchema },
    ]),
  ],
  controllers: [AiSummariesController],
  providers: [AiSummariesService],
  exports: [AiSummariesService],
})
export class AiSummariesModule {}
