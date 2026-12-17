import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { randomBytes } from 'crypto';
import type { Response } from 'express';
import { Connection, Model, Types } from 'mongoose';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CSRF_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '../auth/csrf.util';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { sha256Hex } from '../common/crypto.util';
import { DataLifecycleService } from '../productivity/data-lifecycle.service';
import {
  ActivitySegment,
  ActivitySegmentDocument,
  ApiKey,
  ApiKeyDocument,
  type ApiKeyScope,
  Commit,
  CommitDocument,
  Device,
  DeviceDocument,
  GitHubAccount,
  GitHubAccountDocument,
  Goal,
  GoalDocument,
  JournalEntry,
  JournalEntryDocument,
  Project,
  ProjectDocument,
  Repository,
  RepositoryDocument,
  Session,
  SessionDocument,
  TrackedApplication,
  TrackedApplicationDocument,
  TrackingSchedule,
  TrackingScheduleDocument,
  User,
  UserDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';

import { buildCsv } from './csv.util';

class UpdateSettingsDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @MaxLength(500_000)
  @IsOptional()
  avatarUrl?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsString()
  @IsOptional()
  theme?: 'dark' | 'light' | 'system';

  @IsNumber()
  @IsOptional()
  idleThresholdMinutes?: number;

  @IsBoolean()
  @IsOptional()
  includeNeutralInProductivity?: boolean;

  @IsIn([0, 1])
  @IsOptional()
  weekStartsOn?: 0 | 1;

  @IsIn([0, 90, 180, 365])
  @IsOptional()
  rawSegmentRetentionDays?: 0 | 90 | 180 | 365;
}

@Controller('settings')
export class SettingsController {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(UserPreference.name)
    private readonly prefModel: Model<UserPreferenceDocument>,
    @InjectModel(Session.name) private readonly sessionModel: Model<SessionDocument>,
    @InjectModel(Repository.name) private readonly repoModel: Model<RepositoryDocument>,
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(JournalEntry.name)
    private readonly journalModel: Model<JournalEntryDocument>,
    @InjectModel(Goal.name) private readonly goalModel: Model<GoalDocument>,
    @InjectModel(ActivitySegment.name)
    private readonly segmentModel: Model<ActivitySegmentDocument>,
    @InjectModel(ApiKey.name)
    private readonly apiKeyModel: Model<ApiKeyDocument>,
    @InjectModel(Commit.name)
    private readonly commitModel: Model<CommitDocument>,
    @InjectModel(GitHubAccount.name)
    private readonly ghAccountModel: Model<GitHubAccountDocument>,
    @InjectModel(Device.name)
    private readonly deviceModel: Model<DeviceDocument>,
    @InjectModel(TrackingSchedule.name)
    private readonly scheduleModel: Model<TrackingScheduleDocument>,
    @InjectModel(TrackedApplication.name)
    private readonly appRuleModel: Model<TrackedApplicationDocument>,
    private readonly auditService: AuditService,
    private readonly dataLifecycleService: DataLifecycleService,
  ) {}

  @Get('setup-health')
  async getSetupHealth(@CurrentUser() user: AuthenticatedUser) {
    const userObjId = new Types.ObjectId(user.userId);
    const [ghAccount, devices, schedule, pref, browserSegCount, customRuleCount] =
      await Promise.all([
        this.ghAccountModel.findOne({ userId: userObjId, isActive: true }).lean().exec(),
        this.deviceModel.find({ userId: userObjId, revokedAt: null }).lean().exec(),
        this.scheduleModel.findOne({ userId: userObjId }).lean().exec(),
        this.prefModel.findOne({ userId: userObjId }).lean().exec(),
        this.segmentModel.countDocuments({ userId: userObjId, source: 'browser' }),
        this.appRuleModel.countDocuments({ userId: userObjId }),
      ]);

    const now = Date.now();
    const deviceOnline = devices.some(
      (d) => d.lastHeartbeatAt && now - new Date(d.lastHeartbeatAt).getTime() < 5 * 60_000,
    );
    const scheduleEnabledDays = (schedule?.windows ?? pref?.workingSchedule ?? []).filter(
      (w) => w.enabled,
    ).length;

    const steps = [
      {
        id: 'github',
        title: 'Connect GitHub Account',
        done: Boolean(ghAccount),
        detail: ghAccount
          ? `Connected as @${ghAccount.username}`
          : 'Sync repositories, commits, PRs, issues, and 24/7 contribution history.',
        href: '/settings#github',
      },
      {
        id: 'desktop',
        title: 'Register Desktop Companion',
        done: devices.length > 0,
        detail:
          devices.length > 0
            ? `${devices.length} device(s) registered · ${deviceOnline ? 'Online' : 'Offline'}`
            : 'Register your Windows device token and pair the Electron companion.',
        href: '/settings#devices',
      },
      {
        id: 'extension',
        title: 'Connect Browser Extension',
        done: browserSegCount > 0,
        detail:
          browserSegCount > 0
            ? `${browserSegCount} browser activity segment(s) recorded`
            : 'Load the Chrome/Edge extension and pair with your local bridge secret.',
        href: '/settings#devices',
      },
      {
        id: 'schedule',
        title: 'Configure Working Schedule',
        done: scheduleEnabledDays > 0,
        detail:
          scheduleEnabledDays > 0
            ? `${scheduleEnabledDays} active day(s) in ${schedule?.timezone ?? pref?.timezone ?? 'Asia/Manila'}`
            : 'Set your working hours and idle threshold for desktop tracking.',
        href: '/settings#schedule',
      },
      {
        id: 'privacy',
        title: 'Review Privacy & Retention',
        done: Boolean(pref) || customRuleCount > 0,
        detail: `Raw segment retention: ${pref?.rawSegmentRetentionDays === 0 ? 'Forever' : `${pref?.rawSegmentRetentionDays ?? 180} days`}`,
        href: '/privacy',
      },
    ];

    const completedCount = steps.filter((s) => s.done).length;
    return {
      completedCount,
      totalCount: steps.length,
      completionPercentage: Math.round((completedCount / steps.length) * 100),
      steps,
    };
  }

  @Get()
  async getSettings(@CurrentUser() user: AuthenticatedUser) {
    const userObjId = new Types.ObjectId(user.userId);
    const [account, preferences] = await Promise.all([
      this.userModel.findById(userObjId).lean().exec(),
      this.prefModel.findOne({ userId: userObjId }).lean().exec(),
    ]);
    return { account, preferences };
  }

  @Patch()
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSettingsDto,
  ) {
    const userObjId = new Types.ObjectId(user.userId);
    if (dto.name || dto.timezone || dto.avatarUrl !== undefined) {
      await this.userModel.updateOne(
        { _id: userObjId },
        {
          $set: {
            ...(dto.name ? { name: dto.name.trim() } : {}),
            ...(dto.timezone ? { timezone: dto.timezone } : {}),
            ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl } : {}),
          },
        },
      );
    }

    const prefUpdate: Record<string, unknown> = {};
    if (dto.timezone) prefUpdate.timezone = dto.timezone;
    if (dto.theme) prefUpdate.theme = dto.theme;
    if (dto.idleThresholdMinutes !== undefined) {
      prefUpdate.idleThresholdMinutes = dto.idleThresholdMinutes;
    }
    if (dto.includeNeutralInProductivity !== undefined) {
      prefUpdate.includeNeutralInProductivity = dto.includeNeutralInProductivity;
    }
    if (dto.weekStartsOn !== undefined) {
      prefUpdate.weekStartsOn = dto.weekStartsOn;
    }
    if (dto.rawSegmentRetentionDays !== undefined) {
      prefUpdate.rawSegmentRetentionDays = dto.rawSegmentRetentionDays;
    }

    const preferences = await this.prefModel.findOneAndUpdate(
      { userId: userObjId },
      { $set: prefUpdate },
      { upsert: true, new: true },
    );

    if (dto.timezone !== undefined || dto.weekStartsOn !== undefined) {
      await this.dataLifecycleService.invalidateAllRollupsForUser(user.userId);
    }

    void this.auditService.record({
      userId: userObjId,
      action: 'settings.updated',
      metadata: { fields: Object.keys(prefUpdate) },
    });

    return { preferences };
  }

  @Post('retention/compact')
  async runRetentionCompaction(
    @CurrentUser() user: AuthenticatedUser,
    @Query('dryRun') dryRun?: string,
    @Query('graceDays') graceDays?: string,
  ) {
    const result = await this.dataLifecycleService.compactUserSegments(user.userId, new Date(), {
      dryRun: dryRun === 'true',
      softDeleteGraceDays: graceDays ? Math.min(30, Math.max(0, Number(graceDays) || 0)) : 0,
    });
    if (dryRun !== 'true') {
      void this.auditService.record({
        userId: new Types.ObjectId(user.userId),
        action: 'settings.retention_compacted',
        metadata: result as unknown as Record<string, unknown>,
      });
    }
    return result;
  }

  @Get('export')
  async exportData(@CurrentUser() user: AuthenticatedUser) {
    const userObjId = new Types.ObjectId(user.userId);
    const [account, preferences, repositories, projects, journalEntries, goals, activitySegments] =
      await Promise.all([
        this.userModel.findById(userObjId).lean().exec(),
        this.prefModel.findOne({ userId: userObjId }).lean().exec(),
        this.repoModel.find({ userId: userObjId }).lean().exec(),
        this.projectModel.find({ userId: userObjId }).lean().exec(),
        this.journalModel.find({ userId: userObjId }).lean().exec(),
        this.goalModel.find({ userId: userObjId }).lean().exec(),
        this.segmentModel.find({ userId: userObjId }).limit(5000).lean().exec(),
      ]);

    void this.auditService.record({
      userId: userObjId,
      action: 'settings.data_exported',
    });

    return {
      exportedAt: new Date().toISOString(),
      account,
      preferences,
      repositories,
      projects,
      journalEntries,
      goals,
      activitySegments,
    };
  }

  @Get('export/csv')
  async exportCsv(
    @CurrentUser() user: AuthenticatedUser,
    @Query('dataset') dataset: string = 'segments',
    @Res() res: Response,
  ) {
    const userObjId = new Types.ObjectId(user.userId);
    let csv = '';
    const allowed = new Set(['segments', 'commits', 'journal', 'projects']);
    const target = allowed.has(dataset) ? dataset : 'segments';

    if (target === 'segments') {
      const rows = await this.segmentModel
        .find({ userId: userObjId })
        .sort({ startedAt: -1 })
        .limit(5000)
        .lean()
        .exec();
      csv = buildCsv(
        ['startedAt', 'endedAt', 'durationSeconds', 'source', 'appName', 'domain', 'classification', 'isManual'],
        rows as unknown as Array<Record<string, unknown>>,
      );
    } else if (target === 'commits') {
      const rows = await this.commitModel
        .find({ userId: userObjId })
        .sort({ committedAt: -1 })
        .limit(5000)
        .lean()
        .exec();
      csv = buildCsv(
        ['committedAt', 'repositoryName', 'sha', 'branch', 'authorName', 'message', 'url'],
        rows as unknown as Array<Record<string, unknown>>,
      );
    } else if (target === 'journal') {
      const rows = await this.journalModel
        .find({ userId: userObjId })
        .sort({ date: -1 })
        .limit(2000)
        .lean()
        .exec();
      csv = buildCsv(
        ['date', 'category', 'title', 'timeSpentMinutes', 'description'],
        rows as unknown as Array<Record<string, unknown>>,
      );
    } else {
      const rows = await this.projectModel
        .find({ userId: userObjId })
        .sort({ createdAt: -1 })
        .lean()
        .exec();
      csv = buildCsv(
        ['name', 'status', 'progressPercentage', 'workspaceName', 'description'],
        rows as unknown as Array<Record<string, unknown>>,
      );
    }

    void this.auditService.record({
      userId: userObjId,
      action: 'settings.csv_exported',
      metadata: { dataset: target },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="devtrack-${target}-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  }

  @Get('api-keys')
  async listApiKeys(@CurrentUser() user: AuthenticatedUser) {
    const keys = await this.apiKeyModel
      .find({ userId: new Types.ObjectId(user.userId), revokedAt: null })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return keys.map((k) => ({
      id: k._id.toString(),
      name: k.name,
      prefix: k.prefix,
      scopes: k.scopes,
      lastUsedAt: k.lastUsedAt ? new Date(k.lastUsedAt).toISOString() : null,
      createdAt: new Date(k.createdAt).toISOString(),
    }));
  }

  @Post('api-keys')
  async createApiKey(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { name?: string; scopes?: ApiKeyScope[]; expiresInDays?: number },
  ) {
    const name = (body?.name ?? '').trim();
    if (!name || name.length > 80) {
      throw new BadRequestException('API key name is required (max 80 chars)');
    }
    const validScopes: ApiKeyScope[] = ['read:stats', 'read:activity', 'write:journal'];
    const requested = Array.isArray(body?.scopes)
      ? body.scopes.filter((s): s is ApiKeyScope => validScopes.includes(s))
      : ['read:stats' as ApiKeyScope];
    const scopes: ApiKeyScope[] = requested.length > 0 ? requested : ['read:stats'];

    let expiresAt: Date | null = null;
    if (body?.expiresInDays !== undefined) {
      const days = Number(body.expiresInDays);
      if (!Number.isFinite(days) || days < 1 || days > 365) {
        throw new BadRequestException('expiresInDays must be between 1 and 365');
      }
      expiresAt = new Date(Date.now() + days * 86_400_000);
    }

    const rawKey = `dt_pat_${randomBytes(24).toString('hex')}`;
    const prefix = rawKey.slice(0, 14);
    const userObjId = new Types.ObjectId(user.userId);

    const created = await this.apiKeyModel.create({
      userId: userObjId,
      name,
      prefix,
      keyHash: sha256Hex(rawKey),
      scopes,
      expiresAt,
    });

    void this.auditService.record({
      userId: userObjId,
      action: 'apikey.created',
      metadata: { name, scopes, expiresAt: expiresAt?.toISOString() ?? null },
    });

    return {
      key: {
        id: created._id.toString(),
        name: created.name,
        prefix: created.prefix,
        scopes: created.scopes,
        expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
        createdAt: created.createdAt.toISOString(),
      },
      /** Returned ONCE at creation time */
      secret: rawKey,
    };
  }

  @Delete('api-keys/:id')
  async revokeApiKey(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid API key ID');
    }
    const userObjId = new Types.ObjectId(user.userId);
    await this.apiKeyModel.updateOne(
      { _id: new Types.ObjectId(id), userId: userObjId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    void this.auditService.record({
      userId: userObjId,
      action: 'apikey.revoked',
      metadata: { apiKeyId: id },
    });
    return { revoked: true };
  }

  @Delete('account')
  async deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { confirmation?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    if (body?.confirmation && body.confirmation !== 'DELETE') {
      throw new BadRequestException('Type DELETE to confirm permanent account deletion');
    }
    const userObjId = new Types.ObjectId(user.userId);

    // Cascade hard-delete across EVERY registered Mongoose model containing a userId field
    const cascadeOps = Object.values(this.connection.models)
      .filter((model) => Boolean(model.schema.path('userId')))
      .map((model) => model.deleteMany({ userId: userObjId }).exec());

    await Promise.all([
      ...cascadeOps,
      this.userModel.deleteOne({ _id: userObjId }).exec(),
    ]);

    const secure = process.env.NODE_ENV === 'production';
    res.clearCookie(REFRESH_TOKEN_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/api/v1/auth',
    });
    res.clearCookie(CSRF_TOKEN_COOKIE, {
      httpOnly: false,
      sameSite: 'lax',
      secure,
      path: '/',
    });

    return { deleted: true, collectionsCleared: cascadeOps.length + 1 };
  }
}
