import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Achievement,
  AchievementSchema,
  Commit,
  CommitSchema,
  Goal,
  GoalSchema,
  JournalEntry,
  JournalEntrySchema,
  Project,
  ProjectMilestone,
  ProjectMilestoneSchema,
  ProjectSchema,
  PullRequest,
  PullRequestSchema,
  Repository,
  RepositorySchema,
  Technology,
  TechnologySchema,
} from '../schemas';
import { JourneyController } from './journey.controller';
import { JourneyService } from './journey.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Project.name, schema: ProjectSchema },
      { name: ProjectMilestone.name, schema: ProjectMilestoneSchema },
      { name: JournalEntry.name, schema: JournalEntrySchema },
      { name: Technology.name, schema: TechnologySchema },
      { name: Goal.name, schema: GoalSchema },
      { name: Achievement.name, schema: AchievementSchema },
      { name: Repository.name, schema: RepositorySchema },
      { name: Commit.name, schema: CommitSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
    ]),
  ],
  controllers: [JourneyController],
  providers: [JourneyService],
  exports: [JourneyService],
})
export class JourneyModule {}
