import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { GitHubAccountInfo } from '@devtrack/shared-types';
import { Model, Types } from 'mongoose';
import {
  buildEncryptionKeyring,
  decryptSecretVersioned,
  encryptSecretVersioned,
} from '../common/crypto.util';
import { NotificationsService } from '../notifications/notifications.service';
import {
  GitHubRateLimitError,
  githubRequestWithRetry,
  GitHubTokenInvalidError,
  isBotAuthor,
  type GitHubRequestBudget,
} from './github-client.util';
import { SyncLockService } from './sync-lock.service';
import { buildAttentionInbox } from './attention-inbox.util';
import { computeCiDeploymentMetrics, type RawCiEventInput } from './ci-metrics.util';
import {
  computeEngineeringMetrics,
  type EngineeringMetricsResult,
} from './engineering-metrics.util';
import {
  Activity,
  ActivityDocument,
  CiDeploymentEvent,
  CiDeploymentEventDocument,
  Commit,
  CommitDocument,
  GitHubAccount,
  GitHubAccountDocument,
  Issue,
  IssueDocument,
  PullRequest,
  PullRequestDocument,
  Release,
  ReleaseDocument,
  Repository,
  RepositoryDocument,
  Review,
  ReviewDocument,
  SyncLog,
  SyncLogDocument,
  Technology,
  TechnologyDocument,
  User,
  UserDocument,
} from '../schemas';

interface GitHubApiUser {
  id: number;
  login: string;
  name?: string;
  avatar_url?: string;
  html_url?: string;
  public_repos?: number;
}

interface GitHubApiRepo {
  id: number;
  name: string;
  full_name: string;
  owner?: {
    login: string;
    type?: 'User' | 'Organization' | string;
  };
  description?: string | null;
  html_url: string;
  private: boolean;
  language?: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  size: number;
  default_branch: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

interface GitHubApiCommit {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author?: { name?: string; date?: string };
  };
  author?: { login?: string } | null;
}

interface GitHubApiIssue {
  id: number;
  number: number;
  title: string;
  state: 'open' | 'closed';
  html_url: string;
  labels: Array<{ name?: string }>;
  assignees?: Array<{ login: string }>;
  user?: { login: string };
  pull_request?: unknown;
  created_at: string;
  closed_at?: string | null;
}

interface GitHubApiPr {
  id: number;
  number: number;
  title: string;
  state: 'open' | 'closed';
  html_url: string;
  merged_at?: string | null;
  closed_at?: string | null;
  created_at: string;
  user?: { login: string };
  commits?: number;
  changed_files?: number;
  additions?: number;
  deletions?: number;
}

interface GitHubApiRelease {
  id: number;
  name?: string;
  tag_name: string;
  html_url: string;
  published_at?: string;
  created_at: string;
}

@Injectable()
export class GitHubService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GitHubService.name);
  private scheduledSyncTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
    private readonly syncLockService: SyncLockService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(GitHubAccount.name)
    private readonly githubAccountModel: Model<GitHubAccountDocument>,
    @InjectModel(Repository.name)
    private readonly repoModel: Model<RepositoryDocument>,
    @InjectModel(Commit.name) private readonly commitModel: Model<CommitDocument>,
    @InjectModel(Issue.name) private readonly issueModel: Model<IssueDocument>,
    @InjectModel(PullRequest.name)
    private readonly prModel: Model<PullRequestDocument>,
    @InjectModel(Review.name) private readonly reviewModel: Model<ReviewDocument>,
    @InjectModel(Release.name)
    private readonly releaseModel: Model<ReleaseDocument>,
    @InjectModel(Activity.name)
    private readonly activityModel: Model<ActivityDocument>,
    @InjectModel(SyncLog.name)
    private readonly syncLogModel: Model<SyncLogDocument>,
    @InjectModel(Technology.name)
    private readonly techModel: Model<TechnologyDocument>,
    @Optional()
    @InjectModel(CiDeploymentEvent.name)
    private readonly ciEventModel?: Model<CiDeploymentEventDocument>,
  ) {}

  onModuleInit(): void {
    if (this.configService.get<string>('NODE_ENV') === 'test') return;
    if (this.configService.get<string>('ENABLE_IN_PROCESS_SYNC_CRON') === 'false') {
      return;
    }
    this.scheduledSyncTimer = setInterval(() => {
      void this.runScheduledFallbackSync();
    }, 30 * 60 * 1000);
  }

  onModuleDestroy(): void {
    if (this.scheduledSyncTimer) {
      clearInterval(this.scheduledSyncTimer);
      this.scheduledSyncTimer = null;
    }
  }

  async runScheduledFallbackSync(): Promise<{ syncedUsers: number; skipped: number }> {
    let syncedUsers = 0;
    let skipped = 0;
    try {
      const accounts = await this.githubAccountModel
        .find({ isActive: true, needsReauth: { $ne: true } })
        .sort({ lastSyncedAt: 1 })
        .select('userId username')
        .lean()
        .exec();

      for (const acc of accounts) {
        try {
          const res = await this.syncUserGitHub(acc.userId.toString(), 'scheduled');
          if (res.status === 'already_in_progress') skipped++;
          else syncedUsers++;
        } catch (err) {
          this.logger.warn(
            `Scheduled GitHub sync failed for @${acc.username}: ${(err as Error).message}`,
          );
        }
      }
    } catch (err) {
      this.logger.warn(`Scheduled GitHub sync sweep error: ${(err as Error).message}`);
    }
    return { syncedUsers, skipped };
  }

  private getEncryptionKeyring() {
    const activeKey =
      this.configService.get<string>('ENCRYPTION_KEY') ??
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const activeKid = this.configService.get<string>('ENCRYPTION_KEY_ID', 'k1');
    const previousKeys = this.configService.get<string>('ENCRYPTION_KEY_PREVIOUS');
    return buildEncryptionKeyring(activeKey, activeKid, previousKeys);
  }

  private async githubFetch<T>(
    path: string,
    accessToken: string,
    budget?: GitHubRequestBudget,
  ): Promise<T> {
    try {
      const result = await githubRequestWithRetry<T>(path, {
        accessToken,
        budget,
        maxRetries: 2,
      });
      return result.data as T;
    } catch (err) {
      if (err instanceof GitHubTokenInvalidError) {
        throw err;
      }
      if (err instanceof GitHubRateLimitError) {
        throw new BadRequestException(err.message);
      }
      throw new BadRequestException(
        err instanceof Error ? err.message : 'GitHub API request failed',
      );
    }
  }

  async getProfile(userId: string): Promise<GitHubAccountInfo> {
    const account = await this.githubAccountModel
      .findOne({ userId: new Types.ObjectId(userId), isActive: true })
      .lean()
      .exec();

    if (!account) {
      return { connected: false };
    }

    return {
      connected: true,
      githubUserId: account.githubUserId,
      username: account.username,
      name: account.name,
      avatarUrl: account.avatarUrl,
      profileUrl: account.profileUrl,
      publicRepos: account.publicRepos,
      lastSyncedAt: account.lastSyncedAt ? account.lastSyncedAt.toISOString() : null,
    };
  }

  async connectWithToken(
    userId: string,
    accessToken: string,
  ): Promise<GitHubAccountInfo> {
    const ghUser = await this.githubFetch<GitHubApiUser>('/user', accessToken);
    const encryptedAccessToken = encryptSecretVersioned(
      accessToken,
      this.getEncryptionKeyring(),
    );
    const userObjId = new Types.ObjectId(userId);

    await this.githubAccountModel.findOneAndUpdate(
      { userId: userObjId },
      {
        $set: {
          userId: userObjId,
          githubUserId: String(ghUser.id),
          username: ghUser.login,
          name: ghUser.name ?? ghUser.login,
          avatarUrl: ghUser.avatar_url,
          profileUrl: ghUser.html_url,
          publicRepos: ghUser.public_repos ?? 0,
          encryptedAccessToken,
          isActive: true,
          needsReauth: false,
          reauthReason: null,
        },
      },
      { upsert: true, new: true },
    );

    await this.userModel.updateOne(
      { _id: userObjId },
      { $set: { githubConnected: true, avatarUrl: ghUser.avatar_url } },
    );

    return this.getProfile(userId);
  }

  async disconnect(userId: string): Promise<{ disconnected: true }> {
    const userObjId = new Types.ObjectId(userId);
    await this.githubAccountModel.deleteOne({ userId: userObjId }).exec();
    await this.userModel.updateOne(
      { _id: userObjId },
      { $set: { githubConnected: false } },
    );
    return { disconnected: true };
  }

  async syncUserGitHub(
    userId: string,
    trigger: 'manual' | 'webhook' | 'scheduled' = 'manual',
  ) {
    const lockKey = `github:sync:${userId}`;
    const leaseTtlMs = 3 * 60_000;
    const ownerId = await this.syncLockService.acquireLease(lockKey, leaseTtlMs);
    if (!ownerId) {
      const retryAfterSeconds = await this.syncLockService.getLeaseRemainingSeconds(lockKey);
      return {
        status: 'already_in_progress',
        recordsProcessed: 0,
        syncedAt: new Date().toISOString(),
        retryAfterSeconds,
        message:
          'A GitHub sync is already in progress. Your data is still being fetched — please wait a moment and try again.',
      };
    }

    let leaseLost = false;
    const heartbeat = setInterval(() => {
      void this.syncLockService
        .renewLease(lockKey, ownerId, leaseTtlMs)
        .then((renewed) => {
          if (!renewed && !leaseLost) {
            leaseLost = true;
            clearInterval(heartbeat);
            this.logger.warn(
              `SyncLock lease lost for ${lockKey} (owner=${ownerId}); stopping renewal`,
            );
          }
        })
        .catch(() => {});
    }, 60_000);

    try {
      return await this.executeSyncUserGitHub(userId, trigger);
    } catch (err) {
      if (err instanceof GitHubTokenInvalidError) {
        await this.githubAccountModel
          .updateOne(
            { userId: new Types.ObjectId(userId) },
            { $set: { needsReauth: true, reauthReason: err.message } },
          )
          .exec();
        throw new BadRequestException(err.message);
      }
      throw err;
    } finally {
      clearInterval(heartbeat);
      await this.syncLockService.releaseLease(lockKey, ownerId);
    }
  }

  private async executeSyncUserGitHub(
    userId: string,
    trigger: 'manual' | 'webhook' | 'scheduled' = 'manual',
  ) {
    const userObjId = new Types.ObjectId(userId);
    const account = await this.githubAccountModel
      .findOne({ userId: userObjId, isActive: true })
      .select('+encryptedAccessToken')
      .exec();

    if (!account) {
      throw new BadRequestException('No GitHub account connected');
    }

    const syncLog = await this.syncLogModel.create({
      userId: userObjId,
      source: 'github',
      trigger,
      status: 'started',
      recordsProcessed: 0,
      startedAt: new Date(),
    });

    let recordsProcessed = 0;
    let latestCommit: {
      message: string;
      branch: string;
      repositoryName: string;
      committedAt: Date;
    } | null = null;

    try {
      const keyring = this.getEncryptionKeyring();
      let accessToken: string;
      let needsReencrypt = false;
      try {
        const decrypted = decryptSecretVersioned(
          account.encryptedAccessToken,
          keyring,
        );
        accessToken = decrypted.plaintext;
        needsReencrypt = decrypted.needsReencrypt;
      } catch {
        const reason =
          'Stored GitHub token could not be decrypted. Please reconnect your GitHub account in Settings → GitHub.';
        await this.githubAccountModel
          .updateOne(
            { _id: account._id },
            { $set: { needsReauth: true, reauthReason: reason } },
          )
          .exec();
        throw new BadRequestException(reason);
      }
      if (needsReencrypt) {
        void this.githubAccountModel
          .updateOne(
            { _id: account._id },
            { $set: { encryptedAccessToken: encryptSecretVersioned(accessToken, keyring) } },
          )
          .exec()
          .catch(() => {});
      }

      const budget: GitHubRequestBudget = { used: 0, max: 250 };
      const incrementalSinceIso = account.lastSyncedAt
        ? new Date(account.lastSyncedAt.getTime() - 5 * 60_000).toISOString()
        : null;

      const [rawRepos, userOrgs] = await Promise.all([
        (async () => {
          const collected: GitHubApiRepo[] = [];
          for (let page = 1; page <= 10; page++) {
            const batch = await this.githubFetch<GitHubApiRepo[]>(
              `/user/repos?per_page=100&page=${page}&sort=updated&affiliation=owner,collaborator`,
              accessToken,
              budget,
            );
            collected.push(...batch);
            if (batch.length < 100) break;
          }
          return collected;
        })(),
        this.githubFetch<Array<{ login: string }>>(
          '/user/orgs?per_page=100',
          accessToken,
          budget,
        ).catch(() => [] as Array<{ login: string }>),
      ]);

      const orgLogins = new Set(
        userOrgs.map((o) => o.login.trim().toLowerCase()).filter(Boolean),
      );

      // Strictly exclude ALL organization repositories:
      // keep ONLY personal owned repos AND personal collaborator repos owned by individual Users
      const repos = rawRepos.filter((repo) => {
        const ownerType = repo.owner?.type?.toLowerCase();
        if (ownerType === 'organization') return false;
        const ownerLogin = (
          repo.owner?.login ??
          repo.full_name.split('/')[0] ??
          ''
        )
          .trim()
          .toLowerCase();
        if (ownerLogin && orgLogins.has(ownerLogin)) return false;
        return true;
      });

      // Prune ANY previously synced organization repos, issues, PRs, commits, and activities
      const allowedRepoIds = repos.map((r) => Number(r.id));
      const allowedRepoNames = repos.map((r) => r.full_name);
      await Promise.all([
        this.repoModel
          .deleteMany({ userId: userObjId, githubRepoId: { $nin: allowedRepoIds } })
          .exec(),
        this.issueModel
          .deleteMany({ userId: userObjId, repositoryName: { $nin: allowedRepoNames } })
          .exec(),
        this.prModel
          .deleteMany({ userId: userObjId, repositoryName: { $nin: allowedRepoNames } })
          .exec(),
        this.commitModel
          .deleteMany({ userId: userObjId, repositoryName: { $nin: allowedRepoNames } })
          .exec(),
        this.activityModel
          .deleteMany({
            userId: userObjId,
            source: 'github',
            repositoryName: { $exists: true, $nin: allowedRepoNames },
          })
          .exec(),
      ]);

      const levelToNum = (lvl?: string): number => {
        switch (lvl) {
          case 'FIRST_QUARTILE':
            return 1;
          case 'SECOND_QUARTILE':
            return 2;
          case 'THIRD_QUARTILE':
            return 3;
          case 'FOURTH_QUARTILE':
            return 4;
          default:
            return 0;
        }
      };

      const fetchGqlCalendar = async (fromIso?: string, toIso?: string) => {
        const rangeArgs =
          fromIso && toIso ? `(from: "${fromIso}", to: "${toIso}")` : '';
        const gqlRes = await fetch('https://api.github.com/graphql', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'User-Agent': 'DevTrack-App',
          },
          body: JSON.stringify({
            query: `query {
              viewer {
                createdAt
                contributionsCollection${rangeArgs} {
                  contributionYears
                  contributionCalendar {
                    totalContributions
                    weeks {
                      contributionDays {
                        date
                        contributionCount
                        contributionLevel
                      }
                    }
                  }
                }
              }
            }`,
          }),
        });
        if (!gqlRes.ok) return null;
        return (await gqlRes.json()) as {
          data?: {
            viewer?: {
              createdAt?: string;
              contributionsCollection?: {
                contributionYears?: number[];
                contributionCalendar?: {
                  totalContributions: number;
                  weeks: Array<{
                    contributionDays: Array<{
                      date: string;
                      contributionCount: number;
                      contributionLevel: string;
                    }>;
                  }>;
                };
              };
            };
          };
        };
      };

      const contributionCalendar: Record<string, number> = {};
      const contributionsByYear: Record<
        string,
        { total: number; days: Record<string, { count: number; level: number }> }
      > = {};
      let totalContributionsYear = 0;
      let githubJoinedAt: Date | null = account.githubJoinedAt ?? null;
      let contributionYears: number[] = account.contributionYears ?? [];

      try {
        const rolling = await fetchGqlCalendar();
        if (rolling && 'errors' in rolling) {
          this.logger.warn(
            `GitHub GraphQL returned errors: ${JSON.stringify((rolling as { errors?: unknown }).errors)}`,
          );
        }
        const viewer = rolling?.data?.viewer;
        const currentYear = new Date().getUTCFullYear();
        let joinedYear = currentYear;

        if (viewer?.createdAt) {
          githubJoinedAt = new Date(viewer.createdAt);
          joinedYear = githubJoinedAt.getUTCFullYear();
        } else {
          // Fallback to REST /user created_at if GraphQL viewer.createdAt wasn't returned
          try {
            const restUser = await this.githubFetch<{ created_at?: string }>('/user', accessToken);
            if (restUser.created_at) {
              githubJoinedAt = new Date(restUser.created_at);
              joinedYear = githubJoinedAt.getUTCFullYear();
            }
          } catch {
            // ignore
          }
        }

        const yearsFromGh = viewer?.contributionsCollection?.contributionYears ?? [];
        const earliestYear = Math.min(
          joinedYear,
          ...(yearsFromGh.length > 0 ? yearsFromGh : [currentYear]),
        );

        const allYears: number[] = [];
        for (let y = currentYear; y >= Math.max(earliestYear, currentYear - 12); y--) {
          allYears.push(y);
        }
        contributionYears = allYears;

        const rollingCal = viewer?.contributionsCollection?.contributionCalendar;
        if (rollingCal) {
          totalContributionsYear = rollingCal.totalContributions;
          const rollingDays: Record<string, { count: number; level: number }> = {};
          for (const week of rollingCal.weeks) {
            for (const day of week.contributionDays) {
              if (day.contributionCount > 0) {
                contributionCalendar[day.date] = day.contributionCount;
                rollingDays[day.date] = {
                  count: day.contributionCount,
                  level: levelToNum(day.contributionLevel),
                };
              }
            }
          }
          contributionsByYear.last = {
            total: rollingCal.totalContributions,
            days: rollingDays,
          };
        }

        for (const yr of contributionYears.slice(0, 10)) {
          const yrJson = await fetchGqlCalendar(
            `${yr}-01-01T00:00:00Z`,
            `${yr}-12-31T23:59:59Z`,
          );
          const cal = yrJson?.data?.viewer?.contributionsCollection?.contributionCalendar;
          if (!cal) continue;
          const yrDays: Record<string, { count: number; level: number }> = {};
          for (const week of cal.weeks) {
            for (const day of week.contributionDays) {
              if (day.contributionCount > 0) {
                yrDays[day.date] = {
                  count: day.contributionCount,
                  level: levelToNum(day.contributionLevel),
                };
              }
            }
          }
          contributionsByYear[String(yr)] = {
            total: cal.totalContributions,
            days: yrDays,
          };
        }
      } catch (err) {
        this.logger.warn(
          `GitHub GraphQL contribution calendar fetch skipped: ${(err as Error).message}`,
        );
      }

      for (const repo of repos) {
        let languages: Record<string, number> = {};
        try {
          languages = await this.githubFetch<Record<string, number>>(
            `/repos/${repo.full_name}/languages`,
            accessToken,
          );
        } catch {
          languages = repo.language ? { [repo.language]: 100 } : {};
        }

        const repoDoc = await this.repoModel.findOneAndUpdate(
          { userId: userObjId, githubRepoId: repo.id },
          {
            $set: {
              userId: userObjId,
              githubRepoId: repo.id,
              name: repo.name,
              fullName: repo.full_name,
              description: repo.description ?? undefined,
              url: repo.html_url,
              visibility: repo.private ? 'private' : 'public',
              primaryLanguage: repo.language ?? undefined,
              languages,
              stars: repo.stargazers_count,
              forks: repo.forks_count,
              openIssues: repo.open_issues_count,
              sizeKb: repo.size,
              defaultBranch: repo.default_branch,
              archived: repo.archived,
              repoCreatedAt: new Date(repo.created_at),
              repoUpdatedAt: new Date(repo.updated_at),
            },
          },
          { upsert: true, new: true },
        );
        recordsProcessed++;

        for (const langName of Object.keys(languages)) {
          await this.techModel.updateOne(
            { userId: userObjId, name: langName },
            {
              $setOnInsert: {
                userId: userObjId,
                name: langName,
                category: 'language',
                source: 'github',
                firstSeenAt: new Date(repo.created_at),
              },
              $set: { lastUsedAt: new Date(repo.updated_at) },
              $inc: { usageCount: 1 },
            },
            { upsert: true },
          );
        }

        if (repos.indexOf(repo) < 60 && repo.size > 0) {
          try {
            const sinceParam = incrementalSinceIso
              ? `&since=${encodeURIComponent(incrementalSinceIso)}`
              : '';
            for (let cPage = 1; cPage <= 3; cPage++) {
              const commits = await this.githubFetch<GitHubApiCommit[]>(
                `/repos/${repo.full_name}/commits?author=${encodeURIComponent(account.username)}&per_page=100&page=${cPage}${sinceParam}`,
                accessToken,
                budget,
              );
              for (const c of commits) {
                if (isBotAuthor(c.author?.login, c.commit.author?.name)) continue;
                const committedAt = new Date(
                  c.commit.author?.date ?? repo.updated_at,
                );
                const commitTitle = (
                  c.commit.message.split('\n')[0] ?? c.commit.message
                ).trim();
                if (!latestCommit || committedAt > latestCommit.committedAt) {
                  latestCommit = {
                    message: commitTitle,
                    branch: repo.default_branch,
                    repositoryName: repo.full_name,
                    committedAt,
                  };
                }
                await this.commitModel.updateOne(
                  { userId: userObjId, repositoryId: repoDoc._id, sha: c.sha },
                  {
                    $set: {
                      userId: userObjId,
                      repositoryId: repoDoc._id,
                      repositoryName: repo.full_name,
                      sha: c.sha,
                      message: commitTitle,
                      authorName: c.commit.author?.name ?? account.username,
                      authorLogin: c.author?.login ?? account.username,
                      branch: repo.default_branch,
                      url: c.html_url,
                      committedAt,
                    },
                  },
                  { upsert: true },
                );

                await this.activityModel.updateOne(
                  { userId: userObjId, externalEventId: `commit:${c.sha}` },
                  {
                    $set: {
                      userId: userObjId,
                      externalEventId: `commit:${c.sha}`,
                      source: 'github',
                      type: 'commit',
                      title: c.commit.message.split('\n')[0] ?? 'Commit',
                      subtitle: repo.full_name,
                      repositoryName: repo.full_name,
                      url: c.html_url,
                      occurredAt: committedAt,
                    },
                  },
                  { upsert: true },
                );
                recordsProcessed++;
              }
              if (commits.length < 100) break;
            }
          } catch (err) {
            this.logger.warn(
              `Skipping commits for ${repo.full_name}: ${(err as Error).message}`,
            );
          }

          try {
            const issues = await this.githubFetch<GitHubApiIssue[]>(
              `/repos/${repo.full_name}/issues?state=all&per_page=100`,
              accessToken,
            );
            for (const iss of issues) {
              if (iss.pull_request) continue;
              const role =
                iss.user?.login === account.username
                  ? 'created'
                  : iss.assignees?.some((a) => a.login === account.username)
                    ? 'assigned'
                    : iss.state === 'closed'
                      ? 'closed'
                      : 'commented';
              const openedAt = new Date(iss.created_at);
              await this.issueModel.updateOne(
                { userId: userObjId, githubIssueId: iss.id },
                {
                  $set: {
                    userId: userObjId,
                    repositoryId: repoDoc._id,
                    repositoryName: repo.full_name,
                    githubIssueId: iss.id,
                    issueNumber: iss.number,
                    title: iss.title,
                    status: iss.state,
                    labels: iss.labels.map((l) => l.name ?? '').filter(Boolean),
                    assignees: (iss.assignees ?? []).map((a) => a.login),
                    role,
                    url: iss.html_url,
                    openedAt,
                    closedAt: iss.closed_at ? new Date(iss.closed_at) : null,
                  },
                },
                { upsert: true },
              );
              await this.activityModel.updateOne(
                { userId: userObjId, externalEventId: `issue:${iss.id}` },
                {
                  $set: {
                    userId: userObjId,
                    externalEventId: `issue:${iss.id}`,
                    source: 'github',
                    type: 'issue',
                    title: `Issue #${iss.number}: ${iss.title}`,
                    subtitle: `${repo.full_name} · ${iss.state}`,
                    repositoryName: repo.full_name,
                    url: iss.html_url,
                    occurredAt: openedAt,
                  },
                },
                { upsert: true },
              );
              recordsProcessed++;
            }
          } catch {
            // Repo may have issues disabled
          }

          try {
            const prs = await this.githubFetch<GitHubApiPr[]>(
              `/repos/${repo.full_name}/pulls?state=all&per_page=100`,
              accessToken,
            );
            for (const pr of prs) {
              const status: 'open' | 'closed' | 'merged' = pr.merged_at
                ? 'merged'
                : pr.state;
              const role = pr.merged_at
                ? 'merged'
                : pr.state === 'closed'
                  ? 'closed_unmerged'
                  : 'created';
              const openedAt = new Date(pr.created_at);
              await this.prModel.updateOne(
                { userId: userObjId, githubPrId: pr.id },
                {
                  $set: {
                    userId: userObjId,
                    repositoryId: repoDoc._id,
                    repositoryName: repo.full_name,
                    githubPrId: pr.id,
                    prNumber: pr.number,
                    title: pr.title,
                    status,
                    role,
                    commitsCount: pr.commits ?? 0,
                    changedFiles: pr.changed_files ?? 0,
                    additions: pr.additions ?? 0,
                    deletions: pr.deletions ?? 0,
                    reviewStatus: pr.merged_at ? 'approved' : 'pending',
                    url: pr.html_url,
                    openedAt,
                    closedAt: pr.closed_at ? new Date(pr.closed_at) : null,
                    mergedAt: pr.merged_at ? new Date(pr.merged_at) : null,
                  },
                },
                { upsert: true },
              );
              await this.activityModel.updateOne(
                { userId: userObjId, externalEventId: `pr:${pr.id}` },
                {
                  $set: {
                    userId: userObjId,
                    externalEventId: `pr:${pr.id}`,
                    source: 'github',
                    type: 'pull_request',
                    title: `PR #${pr.number}: ${pr.title}`,
                    subtitle: `${repo.full_name} · ${status}`,
                    repositoryName: repo.full_name,
                    url: pr.html_url,
                    occurredAt: pr.merged_at ? new Date(pr.merged_at) : openedAt,
                  },
                },
                { upsert: true },
              );
              recordsProcessed++;
            }
          } catch {
            // Skip PR fetch failures on archived/restricted repos
          }

          try {
            const releases = await this.githubFetch<GitHubApiRelease[]>(
              `/repos/${repo.full_name}/releases?per_page=20`,
              accessToken,
            );
            for (const rel of releases) {
              const publishedAt = new Date(rel.published_at ?? rel.created_at);
              await this.releaseModel.updateOne(
                { userId: userObjId, githubReleaseId: rel.id },
                {
                  $set: {
                    userId: userObjId,
                    repositoryId: repoDoc._id,
                    repositoryName: repo.full_name,
                    githubReleaseId: rel.id,
                    name: rel.name || rel.tag_name,
                    tagName: rel.tag_name,
                    url: rel.html_url,
                    publishedAt,
                  },
                },
                { upsert: true },
              );
              recordsProcessed++;
            }
          } catch {
            // Skip
          }
        }
      }

      const updateFields: Record<string, unknown> = {
        lastSyncedAt: new Date(),
      };
      if (githubJoinedAt) updateFields.githubJoinedAt = githubJoinedAt;
      if (contributionYears.length > 0) {
        updateFields.contributionYears = contributionYears;
      }
      if (Object.keys(contributionCalendar).length > 0) {
        updateFields.contributionCalendar = contributionCalendar;
        updateFields.totalContributionsYear = totalContributionsYear;
      }
      if (Object.keys(contributionsByYear).length > 0) {
        updateFields.contributionsByYear = contributionsByYear;
      }

      await this.githubAccountModel.updateOne(
        { _id: account._id },
        { $set: updateFields },
      );

      syncLog.status = 'completed';
      syncLog.recordsProcessed = recordsProcessed;
      syncLog.completedAt = new Date();
      await syncLog.save();

      if (trigger === 'manual') {
        if (!latestCommit) {
          const recent = await this.commitModel
            .findOne({ userId: userObjId })
            .sort({ committedAt: -1 })
            .select({ message: 1, branch: 1, repositoryName: 1, committedAt: 1 })
            .lean()
            .exec();
          if (recent?.message) {
            latestCommit = {
              message: recent.message,
              branch: recent.branch ?? '',
              repositoryName: recent.repositoryName,
              committedAt: recent.committedAt,
            };
          }
        }

        const codeTerm = (value: string | number) =>
          `\`${String(value).replace(/`/g, "'").replace(/\s+/g, ' ').trim()}\``;
        const commitTitle = latestCommit?.message.slice(0, 140) ?? '';
        const branchName = latestCommit?.branch || 'default';
        const summary = `Synced ${codeTerm(repos.length)} repositories and ${codeTerm(contributionYears.length)} contribution years (${codeTerm(totalContributionsYear)} contributions in the last year).`;
        const commitLine = latestCommit
          ? `Latest commit ${codeTerm(commitTitle)} on ${codeTerm(branchName)} in ${codeTerm(latestCommit.repositoryName)}.`
          : '';

        await this.notificationsService.create(
          userObjId,
          'GitHub Sync Complete',
          commitLine ? `${commitLine} ${summary}` : summary,
          'success',
          latestCommit
            ? {
                branch: branchName,
                commitTitle,
                repository: latestCommit.repositoryName,
              }
            : undefined,
        );
      }

      return {
        status: 'completed',
        recordsProcessed,
        syncedAt: (updateFields.lastSyncedAt as Date).toISOString(),
      };
    } catch (error) {
      syncLog.status = 'failed';
      syncLog.errorMessage = (error as Error).message;
      syncLog.completedAt = new Date();
      await syncLog.save();
      throw error;
    }
  }

  async getSyncStatus(userId: string) {
    const lockKey = `github:sync:${userId}`;
    const [logs, retryAfterSeconds] = await Promise.all([
      this.syncLogModel
        .find({ userId: new Types.ObjectId(userId), source: 'github' })
        .sort({ startedAt: -1 })
        .limit(10)
        .lean()
        .exec(),
      this.syncLockService.getLeaseRemainingSeconds(lockKey),
    ]);

    return {
      inProgress: retryAfterSeconds > 0,
      retryAfterSeconds,
      latest: logs[0] ?? null,
      history: logs,
    };
  }

  async listRepositories(
    userId: string,
    query: { search?: string; language?: string; visibility?: string; page?: number; limit?: number },
  ) {
    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (query.language) filter.primaryLanguage = query.language;
    if (query.visibility) filter.visibility = query.visibility;

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 24)));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.repoModel
        .find(filter)
        .sort({ repoUpdatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.repoModel.countDocuments(filter),
    ]);

    return {
      items: items.map((r) => ({
        ...r,
        id: r._id.toString(),
        repoCreatedAt: r.repoCreatedAt.toISOString(),
        repoUpdatedAt: r.repoUpdatedAt.toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getRepositoryDetail(userId: string, repoId: string) {
    if (!Types.ObjectId.isValid(repoId)) {
      throw new NotFoundException('Repository not found');
    }
    const userObjId = new Types.ObjectId(userId);
    const repoObjId = new Types.ObjectId(repoId);

    const repo = await this.repoModel
      .findOne({ _id: repoObjId, userId: userObjId })
      .lean()
      .exec();
    if (!repo) {
      throw new NotFoundException('Repository not found');
    }

    const [commits, issues, pullRequests, releases] = await Promise.all([
      this.commitModel
        .find({ userId: userObjId, repositoryId: repoObjId })
        .sort({ committedAt: -1 })
        .limit(50)
        .lean()
        .exec(),
      this.issueModel
        .find({ userId: userObjId, repositoryId: repoObjId })
        .sort({ openedAt: -1 })
        .limit(50)
        .lean()
        .exec(),
      this.prModel
        .find({ userId: userObjId, repositoryId: repoObjId })
        .sort({ openedAt: -1 })
        .limit(50)
        .lean()
        .exec(),
      this.releaseModel
        .find({ userId: userObjId, repositoryId: repoObjId })
        .sort({ publishedAt: -1 })
        .limit(20)
        .lean()
        .exec(),
    ]);

    return {
      repository: {
        ...repo,
        id: repo._id.toString(),
      },
      commits,
      issues,
      pullRequests,
      releases,
    };
  }

  async updateRepositoryTechnologies(
    userId: string,
    repoId: string,
    technologies: string[],
  ) {
    const repo = await this.repoModel.findOneAndUpdate(
      { _id: new Types.ObjectId(repoId), userId: new Types.ObjectId(userId) },
      { $set: { technologies } },
      { new: true },
    );
    if (!repo) throw new NotFoundException('Repository not found');
    return repo;
  }

  async listCommits(
    userId: string,
    query: { search?: string; repository?: string; page?: number; limit?: number } = {},
  ) {
    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (query.search) {
      filter.$or = [
        { message: { $regex: query.search, $options: 'i' } },
        { repositoryName: { $regex: query.search, $options: 'i' } },
        { sha: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (query.repository) filter.repositoryName = query.repository;

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.commitModel
        .find(filter)
        .sort({ committedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.commitModel.countDocuments(filter),
    ]);

    return {
      items: items.map((c) => ({
        ...c,
        id: c._id.toString(),
        repositoryId: c.repositoryId.toString(),
        committedAt: c.committedAt.toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async listIssues(
    userId: string,
    query: { search?: string; status?: string; page?: number; limit?: number } = {},
  ) {
    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (query.status) filter.status = query.status;
    if (query.search) {
      filter.$or = [
        { title: { $regex: query.search, $options: 'i' } },
        { repositoryName: { $regex: query.search, $options: 'i' } },
      ];
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.issueModel
        .find(filter)
        .sort({ openedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.issueModel.countDocuments(filter),
    ]);

    return {
      items: items.map((i) => ({
        ...i,
        id: i._id.toString(),
        repositoryId: i.repositoryId.toString(),
        openedAt: i.openedAt.toISOString(),
        closedAt: i.closedAt ? i.closedAt.toISOString() : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async listPullRequests(
    userId: string,
    query: { search?: string; status?: string; page?: number; limit?: number } = {},
  ) {
    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (query.status) filter.status = query.status;
    if (query.search) {
      filter.$or = [
        { title: { $regex: query.search, $options: 'i' } },
        { repositoryName: { $regex: query.search, $options: 'i' } },
      ];
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prModel
        .find(filter)
        .sort({ openedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.prModel.countDocuments(filter),
    ]);

    return {
      items: items.map((pr) => ({
        ...pr,
        id: pr._id.toString(),
        repositoryId: pr.repositoryId.toString(),
        openedAt: pr.openedAt.toISOString(),
        closedAt: pr.closedAt ? pr.closedAt.toISOString() : null,
        mergedAt: pr.mergedAt ? pr.mergedAt.toISOString() : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getActivitiesSummary(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const [
      ghAccount,
      totalRepositories,
      totalCommits,
      totalIssuesCreated,
      totalIssuesClosed,
      totalPrsOpened,
      totalPrsMerged,
      totalReviews,
      allCommitDates,
    ] = await Promise.all([
      this.githubAccountModel.findOne({ userId: userObjId, isActive: true }).lean().exec(),
      this.repoModel.countDocuments({ userId: userObjId }),
      this.commitModel.countDocuments({ userId: userObjId }),
      this.issueModel.countDocuments({ userId: userObjId }),
      this.issueModel.countDocuments({ userId: userObjId, status: 'closed' }),
      this.prModel.countDocuments({ userId: userObjId }),
      this.prModel.countDocuments({ userId: userObjId, status: 'merged' }),
      this.reviewModel.countDocuments({ userId: userObjId }),
      this.commitModel
        .find({ userId: userObjId })
        .select('committedAt')
        .lean()
        .exec(),
    ]);

    const hasGraphql =
      ghAccount?.contributionsByYear &&
      Object.keys(ghAccount.contributionsByYear).length > 0;
    const rollingCal = ghAccount?.contributionsByYear?.last;

    const heatmap: Record<string, number> = {};
    const heatmapLevels: Record<string, number> = {};

    if (rollingCal) {
      for (const [dayKey, info] of Object.entries(rollingCal.days)) {
        heatmap[dayKey] = info.count;
        heatmapLevels[dayKey] = info.level;
      }
    } else {
      for (const c of allCommitDates) {
        const dayKey = c.committedAt.toISOString().slice(0, 10);
        heatmap[dayKey] = (heatmap[dayKey] ?? 0) + 1;
      }
    }

    const totalContributions = hasGraphql
      ? (rollingCal?.total ?? ghAccount?.totalContributionsYear ?? 0)
      : totalCommits + totalIssuesCreated + totalPrsOpened + totalReviews;

    return {
      totalRepositories,
      totalCommits,
      totalContributions,
      totalIssuesCreated,
      totalIssuesClosed,
      totalPrsOpened,
      totalPrsMerged,
      totalReviews,
      activeDevelopmentDays: Object.keys(heatmap).length,
      lastSyncedAt: ghAccount?.lastSyncedAt
        ? ghAccount.lastSyncedAt.toISOString()
        : null,
      githubJoinedAt: ghAccount?.githubJoinedAt
        ? ghAccount.githubJoinedAt.toISOString()
        : null,
      contributionYears: ghAccount?.contributionYears ?? [],
      contributionsByYear: ghAccount?.contributionsByYear ?? {},
      heatmap,
      heatmapLevels,
    };
  }

  async getDayContributions(userId: string, dateKey: string) {
    const userObjId = new Types.ObjectId(userId);
    const start = new Date(`${dateKey}T00:00:00.000Z`);
    const end = new Date(`${dateKey}T23:59:59.999Z`);

    const [repos, commits, prs, issues, ghAccount] = await Promise.all([
      this.repoModel
        .find({ userId: userObjId })
        .select('_id fullName visibility')
        .lean()
        .exec(),
      this.commitModel
        .find({ userId: userObjId, committedAt: { $gte: start, $lte: end } })
        .sort({ committedAt: -1 })
        .lean()
        .exec(),
      this.prModel
        .find({
          userId: userObjId,
          $or: [
            { openedAt: { $gte: start, $lte: end } },
            { mergedAt: { $gte: start, $lte: end } },
          ],
        })
        .lean()
        .exec(),
      this.issueModel
        .find({ userId: userObjId, openedAt: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.githubAccountModel
        .findOne({ userId: userObjId, isActive: true })
        .select('contributionsByYear')
        .lean()
        .exec(),
    ]);

    const visibilityByRepoId = new Map(
      repos.map((r) => [r._id.toString(), r.visibility]),
    );

    const publicActivities: Array<{
      id: string;
      type: 'commit' | 'pull_request' | 'issue';
      title: string;
      repositoryName: string;
      url: string;
      occurredAt: string;
      badge?: string;
    }> = [];

    let privateTrackedCount = 0;

    for (const c of commits) {
      const vis = visibilityByRepoId.get(c.repositoryId.toString());
      if (vis === 'private') {
        privateTrackedCount++;
      } else {
        publicActivities.push({
          id: c._id.toString(),
          type: 'commit',
          title: c.message,
          repositoryName: c.repositoryName,
          url: c.url,
          occurredAt: c.committedAt.toISOString(),
          badge: c.sha.slice(0, 7),
        });
      }
    }

    for (const pr of prs) {
      const vis = visibilityByRepoId.get(pr.repositoryId.toString());
      if (vis === 'private') {
        privateTrackedCount++;
      } else {
        publicActivities.push({
          id: pr._id.toString(),
          type: 'pull_request',
          title: `#${pr.prNumber} ${pr.title}`,
          repositoryName: pr.repositoryName,
          url: pr.url,
          occurredAt: (pr.mergedAt ?? pr.openedAt).toISOString(),
          badge: pr.status,
        });
      }
    }

    for (const iss of issues) {
      const vis = visibilityByRepoId.get(iss.repositoryId.toString());
      if (vis === 'private') {
        privateTrackedCount++;
      } else {
        publicActivities.push({
          id: iss._id.toString(),
          type: 'issue',
          title: `#${iss.issueNumber} ${iss.title}`,
          repositoryName: iss.repositoryName,
          url: iss.url,
          occurredAt: iss.openedAt.toISOString(),
          badge: iss.status,
        });
      }
    }

    const yrKey = dateKey.slice(0, 4);
    const gqlCount =
      ghAccount?.contributionsByYear?.[yrKey]?.days?.[dateKey]?.count ??
      ghAccount?.contributionsByYear?.last?.days?.[dateKey]?.count ??
      publicActivities.length + privateTrackedCount;

    const privateCount = Math.max(
      privateTrackedCount,
      Math.max(0, gqlCount - publicActivities.length),
    );

    return {
      date: dateKey,
      totalContributions: gqlCount,
      publicActivities,
      privateCount,
    };
  }

  async getEngineeringMetrics(
    userId: string,
    days = 90,
  ): Promise<EngineeringMetricsResult> {
    const safeDays = Math.min(365, Math.max(7, Math.round(Number(days) || 90)));
    const since = new Date(Date.now() - safeDays * 86_400_000);
    const userObjId = new Types.ObjectId(userId);

    const [prs, commits] = await Promise.all([
      this.prModel
        .find({ userId: userObjId, openedAt: { $gte: since } })
        .select({ status: 1, openedAt: 1, mergedAt: 1, closedAt: 1 })
        .lean()
        .exec(),
      this.commitModel
        .find({ userId: userObjId, committedAt: { $gte: since } })
        .select({ additions: 1, deletions: 1 })
        .lean()
        .exec(),
    ]);

    return computeEngineeringMetrics(prs, commits, safeDays);
  }

  async handleWebhookEvent(
    eventType: string,
    payload: Record<string, unknown>,
  ): Promise<{ accepted: boolean; eventType: string }> {
    const sender = payload.sender as { id?: number; login?: string } | undefined;
    if (!sender?.id) {
      return { accepted: false, eventType };
    }

    const account = await this.githubAccountModel
      .findOne({ githubUserId: String(sender.id), isActive: true })
      .exec();

    if (!account) {
      return { accepted: false, eventType };
    }

    const deliveryId =
      (payload.after as string) ??
      `${eventType}:${Date.now()}`;
    const repo = payload.repository as { full_name?: string; html_url?: string } | undefined;

    if (this.ciEventModel && eventType === 'workflow_run') {
      const wr = payload.workflow_run as
        | {
            id?: number;
            name?: string;
            head_branch?: string;
            head_sha?: string;
            conclusion?: string;
            status?: string;
            html_url?: string;
            run_started_at?: string;
            updated_at?: string;
          }
        | undefined;
      if (wr?.id && repo?.full_name) {
        const mappedStatus =
          wr.conclusion === 'success'
            ? 'success'
            : wr.conclusion === 'failure' || wr.conclusion === 'timed_out'
              ? 'failure'
              : wr.conclusion === 'cancelled'
                ? 'cancelled'
                : 'in_progress';
        const started = wr.run_started_at ? new Date(wr.run_started_at).getTime() : NaN;
        const ended = wr.updated_at ? new Date(wr.updated_at).getTime() : NaN;
        const durationSeconds =
          Number.isFinite(started) && Number.isFinite(ended) && ended >= started
            ? Math.round((ended - started) / 1000)
            : undefined;
        await this.ciEventModel.updateOne(
          { userId: account.userId, externalId: `workflow_run:${wr.id}` },
          {
            $set: {
              userId: account.userId,
              externalId: `workflow_run:${wr.id}`,
              kind: 'ci_run',
              repositoryName: repo.full_name,
              name: wr.name ?? 'CI Workflow',
              branch: wr.head_branch,
              status: mappedStatus,
              durationSeconds,
              url: wr.html_url ?? repo.html_url ?? '',
              occurredAt: wr.updated_at ? new Date(wr.updated_at) : new Date(),
            },
          },
          { upsert: true },
        );
        if (wr.head_sha && (mappedStatus === 'success' || mappedStatus === 'failure')) {
          await this.prModel.updateMany(
            { userId: account.userId, headSha: wr.head_sha, status: 'open' },
            { $set: { ciStatus: mappedStatus === 'success' ? 'passing' : 'failing' } },
          );
        }
      }
    } else if (this.ciEventModel && eventType === 'deployment_status') {
      const ds = payload.deployment_status as
        | { id?: number; state?: string; environment?: string; target_url?: string; created_at?: string }
        | undefined;
      const dep = payload.deployment as { ref?: string; environment?: string } | undefined;
      if (ds?.id && repo?.full_name) {
        const mappedStatus =
          ds.state === 'success'
            ? 'success'
            : ds.state === 'failure' || ds.state === 'error'
              ? 'failure'
              : 'in_progress';
        await this.ciEventModel.updateOne(
          { userId: account.userId, externalId: `deployment_status:${ds.id}` },
          {
            $set: {
              userId: account.userId,
              externalId: `deployment_status:${ds.id}`,
              kind: 'deployment',
              repositoryName: repo.full_name,
              name: `Deploy (${ds.environment ?? dep?.environment ?? 'production'})`,
              branch: dep?.ref,
              environment: ds.environment ?? dep?.environment ?? 'production',
              status: mappedStatus,
              url: ds.target_url ?? repo.html_url ?? '',
              occurredAt: ds.created_at ? new Date(ds.created_at) : new Date(),
            },
          },
          { upsert: true },
        );
      }
    }

    await this.activityModel.updateOne(
      { userId: account.userId, externalEventId: `webhook:${eventType}:${deliveryId}` },
      {
        $setOnInsert: {
          userId: account.userId,
          externalEventId: `webhook:${eventType}:${deliveryId}`,
          source: 'github',
          type: eventType,
          title: `GitHub ${eventType} event`,
          subtitle: repo?.full_name,
          repositoryName: repo?.full_name,
          url: repo?.html_url,
          occurredAt: new Date(),
        },
      },
      { upsert: true },
    );

    return { accepted: true, eventType };
  }

  async getAttentionInbox(userId: string, staleDays = 5) {
    const userObjId = new Types.ObjectId(userId);
    const openPrs = await this.prModel
      .find({ userId: userObjId, status: 'open' })
      .sort({ openedAt: 1 })
      .limit(200)
      .lean()
      .exec();

    return buildAttentionInbox(openPrs, { staleDays });
  }

  async getCiDeploymentMetrics(userId: string, days = 30) {
    const safeDays = Math.min(365, Math.max(1, Math.round(Number(days) || 30)));
    const userObjId = new Types.ObjectId(userId);
    const since = new Date(Date.now() - safeDays * 86_400_000);

    const [ciDocs, releaseDocs] = await Promise.all([
      this.ciEventModel
        ? this.ciEventModel
            .find({ userId: userObjId, occurredAt: { $gte: since } })
            .sort({ occurredAt: -1 })
            .limit(500)
            .lean()
            .exec()
        : Promise.resolve([]),
      this.releaseModel
        .find({ userId: userObjId, publishedAt: { $gte: since } })
        .sort({ publishedAt: -1 })
        .limit(200)
        .lean()
        .exec(),
    ]);

    const combined: RawCiEventInput[] = [
      ...ciDocs.map((d) => ({
        id: d._id.toString(),
        kind: d.kind,
        repositoryName: d.repositoryName,
        name: d.name,
        branch: d.branch ?? null,
        environment: d.environment ?? null,
        status: d.status,
        durationSeconds: d.durationSeconds ?? null,
        url: d.url,
        occurredAt: d.occurredAt,
      })),
      ...releaseDocs.map((r) => ({
        id: `release:${r._id.toString()}`,
        kind: 'deployment' as const,
        repositoryName: r.repositoryName,
        name: `Release ${r.tagName}`,
        environment: 'release',
        status: 'success' as const,
        url: r.url,
        occurredAt: r.publishedAt,
      })),
    ];

    return computeCiDeploymentMetrics(combined, safeDays);
  }
}
