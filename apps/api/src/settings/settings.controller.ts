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
  Req,
  Res,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { TelemetryPreviewResponse } from '@devtrack/shared-types';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { randomBytes } from 'crypto';
import type { Request, Response } from 'express';
import { Connection, Model, Types } from 'mongoose';
import { AuditService } from '../audit/audit.service';
import { AuthService } from '../auth/auth.service';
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

  @IsBoolean()
  @IsOptional()
  acceptTrackingConsent?: boolean;

  @IsString()
  @MaxLength(32)
  @IsOptional()
  trackingConsentVersion?: string;

  @IsBoolean()
  @IsOptional()
  optInGitHubSync?: boolean;

  @IsBoolean()
  @IsOptional()
  optInDesktopTracking?: boolean;

  @IsBoolean()
  @IsOptional()
  optInBrowserExtension?: boolean;

  @IsBoolean()
  @IsOptional()
  optInIdeTelemetry?: boolean;

  @IsBoolean()
  @IsOptional()
  optInCalendarSync?: boolean;

  @IsBoolean()
  @IsOptional()
  optInAiSummaries?: boolean;

  @IsBoolean()
  @IsOptional()
  optInWrappedAnalytics?: boolean;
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
    private readonly authService: AuthService,
  ) {}

  private extractStepUpProof(
    req?: Request,
    body?: { currentPassword?: string; totpCode?: string },
  ): { currentPassword?: string; totpCode?: string } {
    const query = (req?.query ?? {}) as Record<string, unknown>;
    if (
      query.password !== undefined ||
      query.currentPassword !== undefined ||
      query.totpCode !== undefined ||
      query.totp !== undefined
    ) {
      throw new BadRequestException(
        'Step-up credentials must not be sent in URL query parameters; use X-Step-Up-Password or X-Step-Up-Totp headers',
      );
    }
    const headers = (req?.headers ?? {}) as Record<string, string | string[] | undefined>;
    const headerVal = (key: string): string | undefined => {
      const raw = headers[key];
      return Array.isArray(raw) ? raw[0] : raw;
    };
    return {
      currentPassword: headerVal('x-step-up-password') ?? body?.currentPassword,
      totpCode: headerVal('x-step-up-totp') ?? body?.totpCode,
    };
  }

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
        title: 'Review Privacy Consent & Retention',
        done: Boolean(pref?.trackingConsentAcceptedAt),
        detail: pref?.trackingConsentAcceptedAt
          ? `Consent v${pref.trackingConsentVersion ?? '1.0'} accepted · Retention: ${pref.rawSegmentRetentionDays === 0 ? 'Forever' : `${pref.rawSegmentRetentionDays ?? 180} days`}`
          : `Confirm tracking consent & per-feature opt-ins in Privacy Center (${customRuleCount} rules configured).`,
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
    if (dto.acceptTrackingConsent === true) {
      prefUpdate.trackingConsentAcceptedAt = new Date();
      prefUpdate.trackingConsentVersion = dto.trackingConsentVersion ?? '1.0';
    }
    if (dto.optInGitHubSync !== undefined) {
      prefUpdate.optInGitHubSync = dto.optInGitHubSync;
    }
    if (dto.optInDesktopTracking !== undefined) {
      prefUpdate.optInDesktopTracking = dto.optInDesktopTracking;
    }
    if (dto.optInBrowserExtension !== undefined) {
      prefUpdate.optInBrowserExtension = dto.optInBrowserExtension;
    }
    if (dto.optInIdeTelemetry !== undefined) {
      prefUpdate.optInIdeTelemetry = dto.optInIdeTelemetry;
    }
    if (dto.optInCalendarSync !== undefined) {
      prefUpdate.optInCalendarSync = dto.optInCalendarSync;
    }
    if (dto.optInAiSummaries !== undefined) {
      prefUpdate.optInAiSummaries = dto.optInAiSummaries;
    }
    if (dto.optInWrappedAnalytics !== undefined) {
      prefUpdate.optInWrappedAnalytics = dto.optInWrappedAnalytics;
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
  async exportData(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    await this.authService.verifyStepUp(user.userId, this.extractStepUpProof(req));
    const userObjId = new Types.ObjectId(user.userId);
    const rollupModel = this.connection.models['DailyProductivityRollup'];
    const auditModel = this.connection.models['AuditLog'];
    const shareLinkModel = this.connection.models['WrappedShareLink'];
    const ideTelemetryModel = this.connection.models['IdeTelemetrySegment'];
    const ciEventModel = this.connection.models['CiDeploymentEvent'];
    const calendarSourceModel = this.connection.models['CalendarSource'];
    const calendarEventModel = this.connection.models['CalendarEvent'];
    const aiSummaryModel = this.connection.models['AiSummary'];

    const SEGMENTS_EXPORT_LIMIT = 5000;
    const AUDIT_EXPORT_LIMIT = 500;

    const [
      rawAccount,
      preferences,
      repositories,
      projects,
      journalEntries,
      goals,
      activitySegments,
      totalActivitySegments,
      dailyRollups,
      devices,
      apiKeys,
      auditLogs,
      totalAuditLogs,
      wrappedShareLinks,
      ideTelemetrySegments,
      ciDeploymentEvents,
      calendarSources,
      calendarEvents,
      aiSummaries,
    ] = await Promise.all([
      this.userModel.findById(userObjId).lean().exec(),
      this.prefModel.findOne({ userId: userObjId }).lean().exec(),
      this.repoModel.find({ userId: userObjId }).lean().exec(),
      this.projectModel.find({ userId: userObjId }).lean().exec(),
      this.journalModel.find({ userId: userObjId }).lean().exec(),
      this.goalModel.find({ userId: userObjId }).lean().exec(),
      this.segmentModel.find({ userId: userObjId }).limit(SEGMENTS_EXPORT_LIMIT).lean().exec(),
      typeof this.segmentModel.countDocuments === 'function'
        ? this.segmentModel.countDocuments({ userId: userObjId })
        : Promise.resolve(-1),
      rollupModel ? rollupModel.find({ userId: userObjId }).lean().exec() : Promise.resolve([]),
      this.deviceModel
        .find({ userId: userObjId })
        .select({ tokenHash: 0 })
        .lean()
        .exec(),
      this.apiKeyModel
        .find({ userId: userObjId })
        .select({ keyHash: 0 })
        .lean()
        .exec(),
      auditModel
        ? auditModel.find({ userId: userObjId }).sort({ createdAt: -1 }).limit(AUDIT_EXPORT_LIMIT).lean().exec()
        : Promise.resolve([]),
      auditModel && typeof auditModel.countDocuments === 'function'
        ? auditModel.countDocuments({ userId: userObjId })
        : Promise.resolve(-1),
      shareLinkModel
        ? shareLinkModel.find({ userId: userObjId }).select({ tokenHash: 0 }).lean().exec()
        : Promise.resolve([]),
      ideTelemetryModel
        ? ideTelemetryModel.find({ userId: userObjId }).sort({ startedAt: -1 }).limit(5000).lean().exec()
        : Promise.resolve([]),
      ciEventModel
        ? ciEventModel.find({ userId: userObjId }).sort({ occurredAt: -1 }).limit(5000).lean().exec()
        : Promise.resolve([]),
      calendarSourceModel
        ? calendarSourceModel.find({ userId: userObjId }).select({ feedUrlEncrypted: 0 }).lean().exec()
        : Promise.resolve([]),
      calendarEventModel
        ? calendarEventModel.find({ userId: userObjId }).sort({ startedAt: -1 }).limit(5000).lean().exec()
        : Promise.resolve([]),
      aiSummaryModel
        ? aiSummaryModel.find({ userId: userObjId }).sort({ createdAt: -1 }).limit(200).lean().exec()
        : Promise.resolve([]),
    ]);

    const resolvedTotalSegments =
      totalActivitySegments >= 0 ? totalActivitySegments : activitySegments.length;
    const resolvedTotalAudit =
      totalAuditLogs >= 0 ? totalAuditLogs : auditLogs.length;
    const segmentsTruncated = resolvedTotalSegments > activitySegments.length;
    const auditTruncated = resolvedTotalAudit > auditLogs.length;

    const account = rawAccount ? { ...rawAccount } : null;
    if (account) {
      delete (account as Record<string, unknown>).passwordHash;
      delete (account as Record<string, unknown>).totpSecretEncrypted;
      delete (account as Record<string, unknown>).totpRecoveryCodeHashes;
    }

    void this.auditService.record({
      userId: userObjId,
      action: 'settings.data_exported',
    });

    return {
      exportedAt: new Date().toISOString(),
      exportSchemaVersion: '1.1',
      truncation: {
        truncated: segmentsTruncated || auditTruncated,
        activitySegments: {
          returned: activitySegments.length,
          total: resolvedTotalSegments,
          limit: SEGMENTS_EXPORT_LIMIT,
          truncated: segmentsTruncated,
        },
        auditLogs: {
          returned: auditLogs.length,
          total: resolvedTotalAudit,
          limit: AUDIT_EXPORT_LIMIT,
          truncated: auditTruncated,
        },
      },
      account,
      preferences,
      repositories,
      projects,
      journalEntries,
      goals,
      activitySegments,
      dailyRollups,
      devices,
      apiKeys,
      auditLogs,
      wrappedShareLinks,
      ideTelemetrySegments,
      ciDeploymentEvents,
      calendarSources,
      calendarEvents,
      aiSummaries,
    };
  }

  @Get('export/csv')
  async exportCsv(
    @CurrentUser() user: AuthenticatedUser,
    @Query('dataset') dataset: string = 'segments',
    @Req() req: Request,
    @Res() res: Response,
  ) {
    await this.authService.verifyStepUp(user.userId, this.extractStepUpProof(req));
    const userObjId = new Types.ObjectId(user.userId);
    let csv = '';
    const allowed = new Set(['segments', 'commits', 'journal', 'projects']);
    const target = allowed.has(dataset) ? dataset : 'segments';
    let returnedCount = 0;
    let totalCount = 0;
    let limit = 0;

    if (target === 'segments') {
      limit = 5000;
      const [rows, total] = await Promise.all([
        this.segmentModel
          .find({ userId: userObjId })
          .sort({ startedAt: -1 })
          .limit(limit)
          .lean()
          .exec(),
        typeof this.segmentModel.countDocuments === 'function'
          ? this.segmentModel.countDocuments({ userId: userObjId })
          : Promise.resolve(-1),
      ]);
      returnedCount = rows.length;
      totalCount = total >= 0 ? total : rows.length;
      csv = buildCsv(
        ['startedAt', 'endedAt', 'durationSeconds', 'source', 'appName', 'domain', 'classification', 'isManual'],
        rows as unknown as Array<Record<string, unknown>>,
      );
    } else if (target === 'commits') {
      limit = 5000;
      const [rows, total] = await Promise.all([
        this.commitModel
          .find({ userId: userObjId })
          .sort({ committedAt: -1 })
          .limit(limit)
          .lean()
          .exec(),
        typeof this.commitModel.countDocuments === 'function'
          ? this.commitModel.countDocuments({ userId: userObjId })
          : Promise.resolve(-1),
      ]);
      returnedCount = rows.length;
      totalCount = total >= 0 ? total : rows.length;
      csv = buildCsv(
        ['committedAt', 'repositoryName', 'sha', 'branch', 'authorName', 'message', 'url'],
        rows as unknown as Array<Record<string, unknown>>,
      );
    } else if (target === 'journal') {
      limit = 2000;
      const [rows, total] = await Promise.all([
        this.journalModel
          .find({ userId: userObjId })
          .sort({ date: -1 })
          .limit(limit)
          .lean()
          .exec(),
        typeof this.journalModel.countDocuments === 'function'
          ? this.journalModel.countDocuments({ userId: userObjId })
          : Promise.resolve(-1),
      ]);
      returnedCount = rows.length;
      totalCount = total >= 0 ? total : rows.length;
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
      returnedCount = rows.length;
      totalCount = rows.length;
      const csvRows = rows.map((row) => ({
        ...row,
        domains: Array.isArray(row.domains) ? row.domains.join('; ') : '',
        repositoryIds: Array.isArray(row.repositoryIds) ? row.repositoryIds.join('; ') : '',
      }));
      csv = buildCsv(
        ['name', 'status', 'progressPercentage', 'workspaceName', 'domains', 'repositoryIds', 'description'],
        csvRows as unknown as Array<Record<string, unknown>>,
      );
    }

    const truncated = totalCount > returnedCount;

    void this.auditService.record({
      userId: userObjId,
      action: 'settings.csv_exported',
      metadata: { dataset: target, returnedCount, totalCount, truncated },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('X-Export-Truncated', String(truncated));
    res.setHeader('X-Export-Returned', String(returnedCount));
    res.setHeader('X-Export-Total', String(totalCount));
    if (limit > 0) {
      res.setHeader('X-Export-Limit', String(limit));
    }
    res.setHeader(
      'Access-Control-Expose-Headers',
      'X-Export-Truncated, X-Export-Returned, X-Export-Total, X-Export-Limit',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="devtrack-${target}-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  }

  @Get('telemetry-preview')
  async getTelemetryPreview(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TelemetryPreviewResponse> {
    const userObjId = new Types.ObjectId(user.userId);
    const ideTelemetryModel = this.connection.models['IdeTelemetrySegment'];
    const calendarEventModel = this.connection.models['CalendarEvent'];

    const [pref, desktopRows, browserRows, ideRows, calendarRows] = await Promise.all([
      this.prefModel
        .findOne({ userId: userObjId })
        .select({
          trackingConsentAcceptedAt: 1,
          optInDesktopTracking: 1,
          optInBrowserExtension: 1,
          optInIdeTelemetry: 1,
          optInCalendarSync: 1,
        })
        .lean()
        .exec(),
      this.segmentModel
        .find({ userId: userObjId, source: 'desktop' })
        .sort({ startedAt: -1 })
        .limit(5)
        .select({
          startedAt: 1,
          endedAt: 1,
          durationSeconds: 1,
          appName: 1,
          executableName: 1,
          windowTitle: 1,
          workspaceName: 1,
          classification: 1,
          isIdle: 1,
          isBackgroundAudio: 1,
        })
        .lean()
        .exec(),
      this.segmentModel
        .find({ userId: userObjId, source: 'browser' })
        .sort({ startedAt: -1 })
        .limit(5)
        .select({
          startedAt: 1,
          endedAt: 1,
          durationSeconds: 1,
          domain: 1,
          browserName: 1,
          classification: 1,
        })
        .lean()
        .exec(),
      ideTelemetryModel
        ? ideTelemetryModel
            .find({ userId: userObjId })
            .sort({ startedAt: -1 })
            .limit(5)
            .select({
              startedAt: 1,
              endedAt: 1,
              durationSeconds: 1,
              workspaceName: 1,
              language: 1,
              branch: 1,
            })
            .lean()
            .exec()
        : Promise.resolve([]),
      calendarEventModel
        ? calendarEventModel
            .find({ userId: userObjId })
            .sort({ startedAt: -1 })
            .limit(5)
            .select({
              startedAt: 1,
              endedAt: 1,
              durationMinutes: 1,
              title: 1,
              isAllDay: 1,
              isMeeting: 1,
            })
            .lean()
            .exec()
        : Promise.resolve([]),
    ]);

    const consentAccepted = Boolean(pref?.trackingConsentAcceptedAt);

    return {
      generatedAt: new Date().toISOString(),
      sensors: {
        desktop: {
          optedIn: consentAccepted && pref?.optInDesktopTracking === true,
          storedFields: [
            'startedAt',
            'endedAt',
            'durationSeconds',
            'appName',
            'executableName',
            'windowTitle (redacted for chat/email/banking)',
            'workspaceName (basename only)',
            'classification',
            'isIdle',
            'isBackgroundAudio',
          ],
          neverStoredFields: [
            'keystrokes',
            'screenshots',
            'clipboard contents',
            'password manager or banking titles',
          ],
          recentPayloads: desktopRows.map((row) => ({
            startedAt: new Date(row.startedAt).toISOString(),
            endedAt: new Date(row.endedAt).toISOString(),
            durationSeconds: Number(row.durationSeconds ?? 0),
            appName: String(row.appName ?? ''),
            executableName: row.executableName ? String(row.executableName) : null,
            windowTitle: row.windowTitle ? String(row.windowTitle) : null,
            workspaceName: row.workspaceName ? String(row.workspaceName) : null,
            classification: String(row.classification ?? 'unclassified'),
            isIdle: Boolean(row.isIdle),
            isBackgroundAudio: Boolean(row.isBackgroundAudio),
          })),
        },
        browser: {
          optedIn: consentAccepted && pref?.optInBrowserExtension === true,
          storedFields: [
            'startedAt',
            'endedAt',
            'durationSeconds',
            'domain (allow-listed hostname only)',
            'browserName',
            'classification',
          ],
          neverStoredFields: [
            'full URLs or paths',
            'query strings or form inputs',
            'page content or DOM',
            'incognito / private tabs',
          ],
          recentPayloads: browserRows.map((row) => ({
            startedAt: new Date(row.startedAt).toISOString(),
            endedAt: new Date(row.endedAt).toISOString(),
            durationSeconds: Number(row.durationSeconds ?? 0),
            domain: row.domain ? String(row.domain) : null,
            browserName: row.browserName ? String(row.browserName) : null,
            classification: String(row.classification ?? 'unclassified'),
          })),
        },
        ide: {
          optedIn: consentAccepted && pref?.optInIdeTelemetry === true,
          storedFields: [
            'startedAt',
            'endedAt',
            'durationSeconds',
            'workspaceName (folder basename only)',
            'language (VS Code languageId)',
            'branch (optional Git branch)',
          ],
          neverStoredFields: [
            'source code or diffs',
            'file names or absolute file paths',
            'keystrokes or cursor positions',
            'terminal output or env vars',
          ],
          recentPayloads: (ideRows as Array<Record<string, unknown>>).map((row) => ({
            startedAt: new Date(String(row.startedAt)).toISOString(),
            endedAt: new Date(String(row.endedAt)).toISOString(),
            durationSeconds: Number(row.durationSeconds ?? 0),
            workspaceName: String(row.workspaceName ?? ''),
            language: String(row.language ?? ''),
            branch: row.branch ? String(row.branch) : null,
          })),
        },
        calendar: {
          optedIn: consentAccepted && pref?.optInCalendarSync === true,
          storedFields: [
            'startedAt',
            'endedAt',
            'durationMinutes',
            'title (null unless storeTitles opted in)',
            'isAllDay',
            'isMeeting',
          ],
          neverStoredFields: [
            'attendee emails or names',
            'event descriptions or notes',
            'meeting links or dial-in codes',
            'unencrypted ICS feed URL',
          ],
          recentPayloads: (calendarRows as Array<Record<string, unknown>>).map((row) => ({
            startedAt: new Date(String(row.startedAt)).toISOString(),
            endedAt: new Date(String(row.endedAt)).toISOString(),
            durationMinutes: Number(row.durationMinutes ?? 0),
            title: row.title ? String(row.title) : null,
            isAllDay: Boolean(row.isAllDay),
            isMeeting: Boolean(row.isMeeting),
          })),
        },
      },
    };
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
    @Body()
    body: {
      name?: string;
      scopes?: ApiKeyScope[];
      expiresInDays?: number;
      currentPassword?: string;
      totpCode?: string;
    },
    @Req() req: Request,
  ) {
    await this.authService.verifyStepUp(user.userId, this.extractStepUpProof(req, body));
    const name = (body?.name ?? '').trim();
    if (!name || name.length > 80) {
      throw new BadRequestException('API key name is required (max 80 chars)');
    }
    const validScopes: ApiKeyScope[] = ['read:stats', 'read:activity', 'write:journal', 'write:ide'];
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
      secret: rawKey,
    };
  }

  @Delete('api-keys/:id')
  async revokeApiKey(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    await this.authService.verifyStepUp(user.userId, this.extractStepUpProof(req));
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
    @Body() body: { confirmation?: string; currentPassword?: string; totpCode?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (body?.confirmation !== 'DELETE') {
      throw new BadRequestException('Type DELETE to confirm permanent account deletion');
    }
    await this.authService.verifyStepUp(user.userId, this.extractStepUpProof(req, body));
    const userObjId = new Types.ObjectId(user.userId);

    const userScopedModels = Object.values(this.connection.models).filter((model) =>
      Boolean(model.schema.path('userId')),
    );
    const cascadeOps = userScopedModels.map((model) =>
      model.deleteMany({ userId: userObjId }).exec(),
    );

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

    return {
      deleted: true,
      collectionsCleared: userScopedModels.length + 1,
      clearedModels: [...userScopedModels.map((m) => m.modelName), this.userModel.modelName],
    };
  }
}
