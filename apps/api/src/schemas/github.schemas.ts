import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type GitHubAccountDocument = HydratedDocument<GitHubAccount>;

@Schema({ collection: 'githubaccounts', timestamps: true })
export class GitHubAccount {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, unique: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  githubUserId!: string;

  @Prop({ required: true })
  username!: string;

  @Prop()
  name?: string;

  @Prop()
  avatarUrl?: string;

  @Prop()
  profileUrl?: string;

  @Prop({ default: 0 })
  publicRepos!: number;

  @Prop({ required: true, select: false })
  encryptedAccessToken!: string;

  @Prop({ type: [String], default: [] })
  scopes!: string[];

  @Prop({ type: Date, default: null })
  lastSyncedAt!: Date | null;

  @Prop({ type: Date, default: null })
  githubJoinedAt!: Date | null;

  @Prop({ type: [Number], default: [] })
  contributionYears!: number[];

  @Prop({ type: Object, default: {} })
  contributionCalendar!: Record<string, number>;

  @Prop({ type: Object, default: {} })
  contributionsByYear!: Record<
    string,
    { total: number; days: Record<string, { count: number; level: number }> }
  >;

  @Prop({ default: 0 })
  totalContributionsYear!: number;

  @Prop({ default: true })
  isActive!: boolean;

  @Prop({ default: false })
  needsReauth!: boolean;

  @Prop({ type: String, default: null })
  reauthReason!: string | null;

  @Prop({ type: String, default: null })
  reposEtag!: string | null;

  @Prop({ type: Date, default: null })
  lastSuccessfulSyncAt!: Date | null;
}
export const GitHubAccountSchema = SchemaFactory.createForClass(GitHubAccount);

export type RepositoryDocument = HydratedDocument<Repository>;

@Schema({ collection: 'repositories', timestamps: true })
export class Repository {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  githubRepoId!: number;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true })
  fullName!: string;

  @Prop()
  description?: string;

  @Prop({ required: true })
  url!: string;

  @Prop({ type: String, enum: ['public', 'private'], default: 'public' })
  visibility!: 'public' | 'private';

  @Prop()
  primaryLanguage?: string;

  @Prop({ type: Object, default: {} })
  languages!: Record<string, number>;

  @Prop({ type: [String], default: [] })
  technologies!: string[];

  @Prop({ default: 0 })
  stars!: number;

  @Prop({ default: 0 })
  forks!: number;

  @Prop({ default: 0 })
  openIssues!: number;

  @Prop({ default: 0 })
  sizeKb!: number;

  @Prop({ default: 'main' })
  defaultBranch!: string;

  @Prop({ default: false })
  archived!: boolean;

  @Prop({ required: true })
  repoCreatedAt!: Date;

  @Prop({ required: true })
  repoUpdatedAt!: Date;
}
export const RepositorySchema = SchemaFactory.createForClass(Repository);
RepositorySchema.index({ userId: 1, githubRepoId: 1 }, { unique: true });

export type CommitDocument = HydratedDocument<Commit>;

@Schema({ collection: 'commits', timestamps: true })
export class Commit {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Repository.name, required: true, index: true })
  repositoryId!: Types.ObjectId;

  @Prop({ required: true })
  repositoryName!: string;

  @Prop({ required: true })
  sha!: string;

  @Prop({ required: true })
  message!: string;

  @Prop({ required: true })
  authorName!: string;

  @Prop()
  authorLogin?: string;

  @Prop()
  branch?: string;

  @Prop({ required: true })
  url!: string;

  @Prop()
  changedFiles?: number;

  @Prop()
  additions?: number;

  @Prop()
  deletions?: number;

  @Prop({ required: true, index: true })
  committedAt!: Date;
}
export const CommitSchema = SchemaFactory.createForClass(Commit);
CommitSchema.index({ userId: 1, repositoryId: 1, sha: 1 }, { unique: true });
CommitSchema.index({ userId: 1, committedAt: -1 });
CommitSchema.index({ userId: 1, repositoryId: 1, committedAt: -1 });

export type IssueDocument = HydratedDocument<Issue>;

@Schema({ collection: 'issues', timestamps: true })
export class Issue {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Repository.name, required: true, index: true })
  repositoryId!: Types.ObjectId;

  @Prop({ required: true })
  repositoryName!: string;

  @Prop({ required: true })
  githubIssueId!: number;

  @Prop({ required: true })
  issueNumber!: number;

  @Prop({ required: true })
  title!: string;

  @Prop({ type: String, enum: ['open', 'closed'], default: 'open' })
  status!: 'open' | 'closed';

  @Prop({ type: [String], default: [] })
  labels!: string[];

  @Prop({ type: [String], default: [] })
  assignees!: string[];

  @Prop({
    type: String,
    enum: ['created', 'assigned', 'commented', 'closed'],
    default: 'created',
  })
  role!: 'created' | 'assigned' | 'commented' | 'closed';

  @Prop({ required: true })
  url!: string;

  @Prop({ required: true })
  openedAt!: Date;

  @Prop({ type: Date, default: null })
  closedAt!: Date | null;
}
export const IssueSchema = SchemaFactory.createForClass(Issue);
IssueSchema.index({ userId: 1, githubIssueId: 1 }, { unique: true });
IssueSchema.index({ userId: 1, openedAt: -1 });
IssueSchema.index({ userId: 1, status: 1, openedAt: -1 });
IssueSchema.index({ userId: 1, repositoryId: 1, openedAt: -1 });

export type PullRequestDocument = HydratedDocument<PullRequest>;

@Schema({ collection: 'pullrequests', timestamps: true })
export class PullRequest {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Repository.name, required: true, index: true })
  repositoryId!: Types.ObjectId;

  @Prop({ required: true })
  repositoryName!: string;

  @Prop({ required: true })
  githubPrId!: number;

  @Prop({ required: true })
  prNumber!: number;

  @Prop({ required: true })
  title!: string;

  @Prop({ type: String, enum: ['open', 'closed', 'merged'], default: 'open' })
  status!: 'open' | 'closed' | 'merged';

  @Prop({
    type: String,
    enum: ['created', 'reviewed', 'approved', 'merged', 'closed_unmerged'],
    default: 'created',
  })
  role!: 'created' | 'reviewed' | 'approved' | 'merged' | 'closed_unmerged';

  @Prop({ default: 0 })
  commitsCount!: number;

  @Prop({ default: 0 })
  changedFiles!: number;

  @Prop({ default: 0 })
  additions!: number;

  @Prop({ default: 0 })
  deletions!: number;

  @Prop({
    type: String,
    enum: ['pending', 'approved', 'changes_requested', 'commented'],
    default: 'pending',
  })
  reviewStatus!: 'pending' | 'approved' | 'changes_requested' | 'commented';

  @Prop({
    type: String,
    enum: ['passing', 'failing', 'pending', 'unknown'],
    default: 'unknown',
  })
  ciStatus?: 'passing' | 'failing' | 'pending' | 'unknown';

  @Prop({ required: false })
  headSha?: string;

  @Prop({ required: true })
  url!: string;

  @Prop({ required: true })
  openedAt!: Date;

  @Prop({ type: Date, default: null })
  closedAt!: Date | null;

  @Prop({ type: Date, default: null })
  mergedAt!: Date | null;
}
export const PullRequestSchema = SchemaFactory.createForClass(PullRequest);
PullRequestSchema.index({ userId: 1, githubPrId: 1 }, { unique: true });
PullRequestSchema.index({ userId: 1, openedAt: -1 });
PullRequestSchema.index({ userId: 1, status: 1, openedAt: -1 });
PullRequestSchema.index({ userId: 1, repositoryId: 1, openedAt: -1 });

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ collection: 'reviews', timestamps: true })
export class Review {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Repository.name, required: true })
  repositoryId!: Types.ObjectId;

  @Prop({ required: true })
  githubReviewId!: number;

  @Prop({ required: true })
  prNumber!: number;

  @Prop({ required: true })
  state!: string;

  @Prop({ required: true })
  submittedAt!: Date;
}
export const ReviewSchema = SchemaFactory.createForClass(Review);
ReviewSchema.index({ userId: 1, githubReviewId: 1 }, { unique: true });

export type ReleaseDocument = HydratedDocument<Release>;

@Schema({ collection: 'releases', timestamps: true })
export class Release {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Repository.name, required: true })
  repositoryId!: Types.ObjectId;

  @Prop({ required: true })
  repositoryName!: string;

  @Prop({ required: true })
  githubReleaseId!: number;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true })
  tagName!: string;

  @Prop({ required: true })
  url!: string;

  @Prop({ required: true })
  publishedAt!: Date;
}
export const ReleaseSchema = SchemaFactory.createForClass(Release);
ReleaseSchema.index({ userId: 1, githubReleaseId: 1 }, { unique: true });

export type ActivityDocument = HydratedDocument<Activity>;

@Schema({ collection: 'activities', timestamps: true })
export class Activity {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  externalEventId!: string;

  @Prop({
    type: String,
    enum: ['github', 'desktop', 'browser', 'journal', 'focus', 'system'],
    default: 'github',
  })
  source!: 'github' | 'desktop' | 'browser' | 'journal' | 'focus' | 'system';

  @Prop({ required: true })
  type!: string;

  @Prop({ required: true })
  title!: string;

  @Prop()
  subtitle?: string;

  @Prop()
  repositoryName?: string;

  @Prop()
  url?: string;

  @Prop({ required: true, index: true })
  occurredAt!: Date;
}
export const ActivitySchema = SchemaFactory.createForClass(Activity);
ActivitySchema.index({ userId: 1, externalEventId: 1 }, { unique: true });
ActivitySchema.index({ userId: 1, occurredAt: -1 });

export type CiDeploymentEventDocument = HydratedDocument<CiDeploymentEvent>;

@Schema({ collection: 'cideploymentevents', timestamps: true })
export class CiDeploymentEvent {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  externalId!: string;

  @Prop({ type: String, enum: ['ci_run', 'deployment'], required: true })
  kind!: 'ci_run' | 'deployment';

  @Prop({ required: true })
  repositoryName!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: false })
  branch?: string;

  @Prop({ required: false })
  environment?: string;

  @Prop({
    type: String,
    enum: ['success', 'failure', 'cancelled', 'in_progress'],
    required: true,
  })
  status!: 'success' | 'failure' | 'cancelled' | 'in_progress';

  @Prop({ required: false })
  durationSeconds?: number;

  @Prop({ required: true })
  url!: string;

  @Prop({ required: true, index: true })
  occurredAt!: Date;
}
export const CiDeploymentEventSchema = SchemaFactory.createForClass(CiDeploymentEvent);
CiDeploymentEventSchema.index({ userId: 1, externalId: 1 }, { unique: true });
CiDeploymentEventSchema.index({ userId: 1, occurredAt: -1 });
ActivitySchema.index({ userId: 1, source: 1, occurredAt: -1 });
