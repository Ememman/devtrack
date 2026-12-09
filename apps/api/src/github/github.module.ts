import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Activity,
  ActivitySchema,
  Commit,
  CommitSchema,
  GitHubAccount,
  GitHubAccountSchema,
  Issue,
  IssueSchema,
  PullRequest,
  PullRequestSchema,
  Release,
  ReleaseSchema,
  Repository,
  RepositorySchema,
  Review,
  ReviewSchema,
  SyncLog,
  SyncLogSchema,
  Technology,
  TechnologySchema,
  User,
  UserSchema,
} from '../schemas';
import { GitHubController } from './github.controller';
import { GitHubService } from './github.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: GitHubAccount.name, schema: GitHubAccountSchema },
      { name: Repository.name, schema: RepositorySchema },
      { name: Commit.name, schema: CommitSchema },
      { name: Issue.name, schema: IssueSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
      { name: Review.name, schema: ReviewSchema },
      { name: Release.name, schema: ReleaseSchema },
      { name: Activity.name, schema: ActivitySchema },
      { name: SyncLog.name, schema: SyncLogSchema },
      { name: Technology.name, schema: TechnologySchema },
    ]),
  ],
  controllers: [GitHubController],
  providers: [GitHubService],
  exports: [GitHubService],
})
export class GitHubModule {}
