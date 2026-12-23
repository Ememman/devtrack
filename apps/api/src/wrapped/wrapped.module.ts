import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ActivitySegment,
  ActivitySegmentSchema,
  Commit,
  CommitSchema,
  FocusSession,
  FocusSessionSchema,
  Issue,
  IssueSchema,
  JournalEntry,
  JournalEntrySchema,
  MonthlyReport,
  MonthlyReportSchema,
  Project,
  ProjectSchema,
  PullRequest,
  PullRequestSchema,
  Repository,
  RepositorySchema,
  Review,
  ReviewSchema,
  Technology,
  TechnologySchema,
  UserPreference,
  UserPreferenceSchema,
  WrappedShareLink,
  WrappedShareLinkSchema,
  YearlyReport,
  YearlyReportSchema,
} from '../schemas';
import { WrappedController } from './wrapped.controller';
import { WrappedService } from './wrapped.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MonthlyReport.name, schema: MonthlyReportSchema },
      { name: YearlyReport.name, schema: YearlyReportSchema },
      { name: Repository.name, schema: RepositorySchema },
      { name: Commit.name, schema: CommitSchema },
      { name: Issue.name, schema: IssueSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
      { name: Review.name, schema: ReviewSchema },
      { name: ActivitySegment.name, schema: ActivitySegmentSchema },
      { name: FocusSession.name, schema: FocusSessionSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: JournalEntry.name, schema: JournalEntrySchema },
      { name: Technology.name, schema: TechnologySchema },
      { name: UserPreference.name, schema: UserPreferenceSchema },
      { name: WrappedShareLink.name, schema: WrappedShareLinkSchema },
    ]),
  ],
  controllers: [WrappedController],
  providers: [WrappedService],
  exports: [WrappedService],
})
export class WrappedModule {}
