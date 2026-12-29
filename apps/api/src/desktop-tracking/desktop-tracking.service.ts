import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type {
  ActivityClassification,
  ActivitySegmentInput,
  DailyScheduleWindow,
  TrackingStatus,
} from '@devtrack/shared-types';
import {
  DEFAULT_TIMEZONE,
  DEFAULT_WORKING_SCHEDULE,
  formatDateKeyInTimeZone,
  getDayBoundsInTimeZone,
  safeTimeZone,
} from '@devtrack/shared-utils';
import { randomBytes, randomUUID } from 'crypto';
import { Model, Types } from 'mongoose';
import { sha256Hex } from '../common/crypto.util';
import { enforceServerPrivacy } from './server-privacy.util';
import {
  classifyWithExplanation,
  RULE_PACKS,
  type ClassificationExplanation,
} from './classification-engine.util';
import {
  ActivitySegment,
  ActivitySegmentDocument,
  ApplicationSession,
  ApplicationSessionDocument,
  BrowserSession,
  BrowserSessionDocument,
  DailyProductivityRollup,
  DailyProductivityRollupDocument,
  Device,
  DeviceDocument,
  DistractionSession,
  DistractionSessionDocument,
  Project,
  ProjectDocument,
  Repository,
  RepositoryDocument,
  SyncBatchIdempotency,
  SyncBatchIdempotencyDocument,
  SyncLog,
  SyncLogDocument,
  TrackedApplication,
  TrackedApplicationDocument,
  TrackingSchedule,
  TrackingScheduleDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';

const DEFAULT_RULES: Array<{
  kind: 'app' | 'domain';
  identifier: string;
  displayName: string;
  classification: ActivityClassification;
  allowBackgroundAudioNeutral?: boolean;
}> = [
  { kind: 'app', identifier: 'code.exe', displayName: 'Visual Studio Code', classification: 'productive' },
  { kind: 'app', identifier: 'devenv.exe', displayName: 'Visual Studio', classification: 'productive' },
  { kind: 'app', identifier: 'webstorm64.exe', displayName: 'WebStorm', classification: 'productive' },
  { kind: 'app', identifier: 'windowsterminal.exe', displayName: 'Windows Terminal', classification: 'productive' },
  { kind: 'app', identifier: 'postman.exe', displayName: 'Postman', classification: 'productive' },
  { kind: 'app', identifier: 'githubdesktop.exe', displayName: 'GitHub Desktop', classification: 'productive' },
  { kind: 'app', identifier: 'figma.exe', displayName: 'Figma', classification: 'productive' },
  { kind: 'app', identifier: 'notion.exe', displayName: 'Notion', classification: 'productive' },
  { kind: 'app', identifier: 'spotify.exe', displayName: 'Spotify', classification: 'neutral', allowBackgroundAudioNeutral: true },
  { kind: 'app', identifier: 'discord.exe', displayName: 'Discord', classification: 'neutral' },
  { kind: 'domain', identifier: 'facebook.com', displayName: 'Facebook', classification: 'distracting' },
  { kind: 'domain', identifier: 'www.facebook.com', displayName: 'Facebook', classification: 'distracting' },
  { kind: 'domain', identifier: 'm.facebook.com', displayName: 'Facebook Mobile', classification: 'distracting' },
  { kind: 'domain', identifier: 'github.com', displayName: 'GitHub', classification: 'productive' },
  { kind: 'domain', identifier: 'stackoverflow.com', displayName: 'Stack Overflow', classification: 'productive' },
  { kind: 'domain', identifier: 'developer.mozilla.org', displayName: 'MDN Web Docs', classification: 'productive' },
  { kind: 'domain', identifier: 'youtube.com', displayName: 'YouTube', classification: 'neutral' },
];

@Injectable()
export class DesktopTrackingService {
  constructor(
    @InjectModel(Device.name) private readonly deviceModel: Model<DeviceDocument>,
    @InjectModel(ApplicationSession.name)
    private readonly sessionModel: Model<ApplicationSessionDocument>,
    @InjectModel(ActivitySegment.name)
    private readonly segmentModel: Model<ActivitySegmentDocument>,
    @InjectModel(BrowserSession.name)
    private readonly browserSessionModel: Model<BrowserSessionDocument>,
    @InjectModel(TrackedApplication.name)
    private readonly appRuleModel: Model<TrackedApplicationDocument>,
    @InjectModel(TrackingSchedule.name)
    private readonly scheduleModel: Model<TrackingScheduleDocument>,
    @InjectModel(DistractionSession.name)
    private readonly distractionModel: Model<DistractionSessionDocument>,
    @InjectModel(SyncLog.name)
    private readonly syncLogModel: Model<SyncLogDocument>,
    @InjectModel(Project.name)
    private readonly projectModel?: Model<ProjectDocument>,
    @InjectModel(Repository.name)
    private readonly repoModel?: Model<RepositoryDocument>,
    @InjectModel(SyncBatchIdempotency.name)
    private readonly idempotencyModel?: Model<SyncBatchIdempotencyDocument>,
    @InjectModel(DailyProductivityRollup.name)
    private readonly rollupModel?: Model<DailyProductivityRollupDocument>,
    @InjectModel(UserPreference.name)
    private readonly prefModel?: Model<UserPreferenceDocument>,
  ) {}

  private async invalidateRollups(userId: string, dates: Date[]): Promise<void> {
    if (!this.rollupModel || dates.length === 0) return;
    const userObjId = new Types.ObjectId(userId);
    const pref = this.prefModel
      ? await this.prefModel.findOne({ userId: userObjId }).lean().exec()
      : null;
    const tz = safeTimeZone(pref?.timezone, DEFAULT_TIMEZONE);
    const keys = Array.from(
      new Set(
        dates
          .filter((d) => !Number.isNaN(d.getTime()))
          .map((d) => formatDateKeyInTimeZone(d, tz)),
      ),
    );
    if (keys.length === 0) return;
    await this.rollupModel.deleteMany({
      userId: userObjId,
      dateKey: { $in: keys },
      compactedFromRaw: false,
    });
    await this.rollupModel.updateMany(
      { userId: userObjId, dateKey: { $in: keys }, compactedFromRaw: { $ne: false } },
      { $set: { stale: true } },
    );
  }

  async registerDevice(userId: string, name: string, platform = 'windows') {
    const rawToken = `dt_dev_${randomBytes(32).toString('hex')}`;
    const device = await this.deviceModel.create({
      userId: new Types.ObjectId(userId),
      name,
      platform,
      deviceTokenHash: sha256Hex(rawToken),
      lastReportedStatus: 'companion_offline',
      lastHeartbeatAt: new Date(),
    });

    return {
      device: {
        id: device._id.toString(),
        name: device.name,
        platform: device.platform,
        createdAt: new Date().toISOString(),
      },
      deviceToken: rawToken,
    };
  }

  async listDevices(userId: string) {
    const devices = await this.deviceModel
      .find({ userId: new Types.ObjectId(userId), revokedAt: null })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    return devices.map((d) => ({
      id: d._id.toString(),
      name: d.name,
      platform: d.platform,
      lastReportedStatus: d.lastReportedStatus,
      lastHeartbeatAt: d.lastHeartbeatAt ? d.lastHeartbeatAt.toISOString() : null,
    }));
  }

  async revokeDevice(userId: string, deviceId: string) {
    const updated = await this.deviceModel.findOneAndUpdate(
      { _id: new Types.ObjectId(deviceId), userId: new Types.ObjectId(userId) },
      { $set: { revokedAt: new Date(), lastReportedStatus: 'companion_offline' } },
      { new: true },
    );
    if (!updated) throw new NotFoundException('Device not found');
    return { revoked: true };
  }

  async resolveUserFromDeviceToken(rawToken: string): Promise<{
    userId: string;
    deviceId: string;
  }> {
    const device = await this.deviceModel
      .findOne({ deviceTokenHash: sha256Hex(rawToken), revokedAt: null })
      .exec();
    if (!device) {
      throw new UnauthorizedException('Invalid or revoked device token');
    }
    return { userId: device.userId.toString(), deviceId: device._id.toString() };
  }

  async getOrCreateSchedule(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    let schedule = await this.scheduleModel.findOne({ userId: userObjId }).exec();
    if (!schedule) {
      schedule = await this.scheduleModel.create({
        userId: userObjId,
        timezone: DEFAULT_WORKING_SCHEDULE.timezone,
        idleThresholdMinutes: DEFAULT_WORKING_SCHEDULE.idleThresholdMinutes,
        isPaused: false,
        windows: DEFAULT_WORKING_SCHEDULE.windows,
      });
    }
    return schedule;
  }

  async updateSchedule(
    userId: string,
    payload: {
      timezone?: string;
      idleThresholdMinutes?: number;
      windows?: DailyScheduleWindow[];
    },
  ) {
    const schedule = await this.getOrCreateSchedule(userId);
    if (payload.timezone) schedule.timezone = payload.timezone;
    if (payload.idleThresholdMinutes !== undefined) {
      schedule.idleThresholdMinutes = Math.max(1, Math.min(60, payload.idleThresholdMinutes));
    }
    if (payload.windows && payload.windows.length === 7) {
      schedule.windows = payload.windows;
    }
    await schedule.save();
    return schedule;
  }

  async setPaused(userId: string, paused: boolean) {
    const schedule = await this.getOrCreateSchedule(userId);
    schedule.isPaused = paused;
    schedule.pausedAt = paused ? new Date() : null;
    await schedule.save();
    return schedule;
  }

  async ensureDefaultRules(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const count = await this.appRuleModel.countDocuments({ userId: userObjId });
    if (count === 0) {
      await this.appRuleModel.insertMany(
        DEFAULT_RULES.map((rule) => ({ ...rule, userId: userObjId })),
      );
    }
    return this.appRuleModel.find({ userId: userObjId }).sort({ kind: 1, displayName: 1 }).lean().exec();
  }

  async upsertRule(
    userId: string,
    rule: {
      kind: 'app' | 'domain';
      identifier: string;
      displayName: string;
      classification: ActivityClassification;
      excluded?: boolean;
      whitelisted?: boolean;
      projectId?: string | null;
    },
  ) {
    const userObjId = new Types.ObjectId(userId);
    const projectObjId =
      rule.projectId && Types.ObjectId.isValid(rule.projectId)
        ? new Types.ObjectId(rule.projectId)
        : null;
    return this.appRuleModel.findOneAndUpdate(
      {
        userId: userObjId,
        kind: rule.kind,
        identifier: rule.identifier.toLowerCase().trim(),
        projectId: projectObjId,
      },
      {
        $set: {
          userId: userObjId,
          kind: rule.kind,
          identifier: rule.identifier.toLowerCase().trim(),
          displayName: rule.displayName.trim(),
          classification: rule.classification,
          excluded: Boolean(rule.excluded),
          whitelisted: Boolean(rule.whitelisted),
          projectId: projectObjId,
        },
      },
      { upsert: true, new: true },
    );
  }

  async applyRulePack(
    userId: string,
    packName: keyof typeof RULE_PACKS,
  ) {
    const entries = RULE_PACKS[packName];
    if (!entries) {
      throw new BadRequestException(
        `Unknown rule pack "${String(packName)}". Valid packs: ${Object.keys(RULE_PACKS).join(', ')}`,
      );
    }
    const applied = [];
    for (const entry of entries) {
      const saved = await this.upsertRule(userId, {
        kind: entry.kind,
        identifier: entry.identifier,
        displayName: entry.displayName,
        classification: entry.classification,
        projectId: null,
      });
      applied.push(saved);
    }
    return {
      packName,
      appliedCount: applied.length,
      rules: applied,
    };
  }

  async explainClassification(
    userId: string,
    input: {
      appName?: string;
      executableName?: string;
      domain?: string;
      isIdle?: boolean;
      isBackgroundAudio?: boolean;
      projectId?: string | null;
    },
  ): Promise<ClassificationExplanation> {
    const rules = await this.ensureDefaultRules(userId);
    return classifyWithExplanation(
      input,
      rules.map((r) => ({
        _id: r._id,
        kind: r.kind,
        identifier: r.identifier,
        displayName: r.displayName,
        classification: r.classification,
        excluded: r.excluded,
        whitelisted: r.whitelisted,
        projectId: r.projectId ? r.projectId.toString() : null,
      })),
    );
  }

  async deleteRule(userId: string, ruleId: string) {
    await this.appRuleModel.deleteOne({
      _id: new Types.ObjectId(ruleId),
      userId: new Types.ObjectId(userId),
    });
    return { deleted: true };
  }

  async getDesktopStatus(userId: string): Promise<{
    status: TrackingStatus;
    lastHeartbeatAt: string | null;
    isPaused: boolean;
    activeDevices: number;
  }> {
    const userObjId = new Types.ObjectId(userId);
    const [schedule, devices] = await Promise.all([
      this.getOrCreateSchedule(userId),
      this.deviceModel
        .find({ userId: userObjId, revokedAt: null })
        .sort({ lastHeartbeatAt: -1 })
        .lean()
        .exec(),
    ]);

    const latestDevice = devices[0];
    const now = Date.now();
    const isOnline =
      latestDevice?.lastHeartbeatAt &&
      now - latestDevice.lastHeartbeatAt.getTime() < 2 * 60 * 1000;

    if (!isOnline) {
      return {
        status: 'companion_offline',
        lastHeartbeatAt: latestDevice?.lastHeartbeatAt
          ? latestDevice.lastHeartbeatAt.toISOString()
          : null,
        isPaused: schedule.isPaused,
        activeDevices: devices.length,
      };
    }

    if (schedule.isPaused) {
      return {
        status: 'paused',
        lastHeartbeatAt: latestDevice.lastHeartbeatAt!.toISOString(),
        isPaused: true,
        activeDevices: devices.length,
      };
    }

    return {
      status: (latestDevice.lastReportedStatus as TrackingStatus) ?? 'tracking_active',
      lastHeartbeatAt: latestDevice.lastHeartbeatAt!.toISOString(),
      isPaused: false,
      activeDevices: devices.length,
    };
  }

  async startSession(userId: string, deviceId?: string) {
    const userObjId = new Types.ObjectId(userId);
    const devId = deviceId ? new Types.ObjectId(deviceId) : new Types.ObjectId();
    await this.sessionModel.updateMany(
      { userId: userObjId, status: 'active' },
      { $set: { status: 'ended', endedAt: new Date() } },
    );

    const session = await this.sessionModel.create({
      userId: userObjId,
      deviceId: devId,
      startedAt: new Date(),
      status: 'active',
    });

    if (deviceId) {
      await this.deviceModel.updateOne(
        { _id: devId },
        { $set: { lastHeartbeatAt: new Date(), lastReportedStatus: 'tracking_active' } },
      );
    }

    return { sessionId: session._id.toString(), startedAt: session.startedAt.toISOString() };
  }

  async endSession(userId: string, sessionId?: string, deviceId?: string) {
    const userObjId = new Types.ObjectId(userId);
    const filter: Record<string, unknown> = { userId: userObjId, status: 'active' };
    if (sessionId && Types.ObjectId.isValid(sessionId)) {
      filter._id = new Types.ObjectId(sessionId);
    }
    await this.sessionModel.updateMany(filter, {
      $set: { status: 'ended', endedAt: new Date() },
    });
    if (deviceId && Types.ObjectId.isValid(deviceId)) {
      await this.deviceModel.updateOne(
        { _id: new Types.ObjectId(deviceId) },
        { $set: { lastHeartbeatAt: new Date(), lastReportedStatus: 'outside_scheduled_hours' } },
      );
    }
    return { ended: true };
  }

  async ingestBatch(
    userId: string,
    segments: ActivitySegmentInput[],
    deviceId?: string,
    reportedStatus?: TrackingStatus,
    idempotencyKey?: string,
  ) {
    const userObjId = new Types.ObjectId(userId);
    const cleanKey = idempotencyKey?.trim();

    if (cleanKey && this.idempotencyModel) {
      try {
        await this.idempotencyModel.create({
          userId: userObjId,
          idempotencyKey: cleanKey,
          receivedCount: segments.length,
          insertedCount: 0,
          expiresAt: new Date(Date.now() + 30 * 86_400_000),
        });
      } catch (err: unknown) {
        const code = (err as { code?: number })?.code;
        if (code === 11000) {
          return {
            received: segments.length,
            inserted: 0,
            deduplicated: true,
            serverTime: new Date().toISOString(),
          };
        }
        throw err;
      }
    }

    const [rules, pref, projects, repos] = await Promise.all([
      this.ensureDefaultRules(userId),
      this.prefModel
        ? this.prefModel
            .findOne({ userId: userObjId })
            .select({
              trackingConsentAcceptedAt: 1,
              optInDesktopTracking: 1,
              optInBrowserExtension: 1,
            })
            .lean()
            .exec()
        : Promise.resolve(null),
      this.projectModel && typeof this.projectModel.find === 'function'
        ? this.projectModel.find({ userId: userObjId }).lean().exec()
        : Promise.resolve([]),
      this.repoModel && typeof this.repoModel.find === 'function'
        ? this.repoModel.find({ userId: userObjId }).lean().exec()
        : Promise.resolve([]),
    ]);

    const repoNameById = new Map<string, string>();
    for (const r of repos) {
      if (r?._id && r?.name) {
        repoNameById.set(r._id.toString(), String(r.name).toLowerCase());
      }
    }

    const projectMatchers = projects.map((p) => {
      const keywords = new Set<string>();
      if (p.workspaceName?.trim()) keywords.add(p.workspaceName.trim().toLowerCase());
      for (const rid of p.repositoryIds ?? []) {
        const rname = repoNameById.get(rid);
        if (rname) keywords.add(rname);
      }
      const domains = new Set<string>(
        (p.domains ?? []).map((d) => d.trim().toLowerCase()).filter(Boolean),
      );
      return {
        projectId: p._id.toString(),
        keywords: Array.from(keywords),
        domains,
      };
    });

    const normalizedRules = rules.map((r) => ({
      _id: r._id,
      kind: r.kind,
      identifier: r.identifier,
      displayName: r.displayName,
      classification: r.classification,
      excluded: r.excluded,
      whitelisted: r.whitelisted,
      projectId: r.projectId ? r.projectId.toString() : null,
    }));

    // PRIV-02: Require explicit tracking consent and per-feature opt-in server-side
    const desktopOptedIn = Boolean(
      pref?.trackingConsentAcceptedAt && pref.optInDesktopTracking === true,
    );
    const browserOptedIn = Boolean(
      pref?.trackingConsentAcceptedAt && pref.optInBrowserExtension === true,
    );

    let inserted = 0;
    for (const seg of segments) {
      if (seg.durationSeconds <= 0) continue;
      if (seg.source === 'desktop' && !desktopOptedIn) continue;
      if (seg.source === 'browser' && !browserOptedIn) continue;

      const ws = (seg.workspaceName ?? '').toLowerCase();
      const title = (seg.windowTitle ?? '').toLowerCase();
      const dom = (seg.domain ?? '').toLowerCase();
      const matchedProject = projectMatchers.find((m) => {
        if (dom && m.domains.has(dom)) return true;
        return m.keywords.some((kw) => kw.length >= 2 && (ws.includes(kw) || title.includes(kw)));
      });
      const rawSegProjectId = (seg as unknown as { projectId?: unknown }).projectId;
      const explicitProjectId =
        typeof rawSegProjectId === 'string' && Types.ObjectId.isValid(rawSegProjectId)
          ? rawSegProjectId
          : null;
      const resolvedProjectId = explicitProjectId ?? matchedProject?.projectId ?? null;

      const explained = classifyWithExplanation(
        {
          appName: seg.appName,
          executableName: seg.executableName,
          domain: seg.domain,
          isIdle: seg.isIdle,
          isBackgroundAudio: seg.isBackgroundAudio,
          projectId: resolvedProjectId,
        },
        normalizedRules,
      );
      if (explained.excluded) continue;

      const classification: ActivityClassification =
        explained.source === 'default' && seg.classification
          ? seg.classification
          : explained.classification;

      const privacy = enforceServerPrivacy({
        appName: seg.appName,
        executableName: seg.executableName,
        windowTitle: seg.windowTitle,
        domain: seg.domain,
        workspaceName: seg.workspaceName,
      });
      if (privacy.blocked) continue;

      const startedAt = new Date(seg.startedAt);
      const endedAt = new Date(seg.endedAt);

      const res = await this.segmentModel.updateOne(
        { userId: userObjId, segmentId: seg.segmentId },
        {
          $setOnInsert: {
            userId: userObjId,
            deviceId: deviceId ? new Types.ObjectId(deviceId) : undefined,
            projectId: resolvedProjectId ? new Types.ObjectId(resolvedProjectId) : null,
            segmentId: seg.segmentId,
            source: seg.source,
            appName: privacy.appName,
            executableName: privacy.executableName,
            windowTitle: privacy.windowTitle,
            domain: privacy.domain,
            browserName: seg.browserName,
            workspaceName: privacy.workspaceName,
            isBackgroundAudio: Boolean(seg.isBackgroundAudio),
            isIdle: Boolean(seg.isIdle),
            classification,
            startedAt,
            endedAt,
            durationSeconds: Math.round(seg.durationSeconds),
          },
        },
        { upsert: true },
      );

      if (res.upsertedCount > 0) {
        inserted++;

        if (seg.source === 'browser' && seg.domain) {
          await this.browserSessionModel.updateOne(
            { userId: userObjId, segmentId: seg.segmentId },
            {
              $setOnInsert: {
                userId: userObjId,
                segmentId: seg.segmentId,
                domain: seg.domain.toLowerCase(),
                browserName: seg.browserName ?? seg.appName,
                startedAt,
                endedAt,
                durationSeconds: Math.round(seg.durationSeconds),
              },
            },
            { upsert: true },
          );
        }

        if (classification === 'distracting' && !seg.isIdle && !seg.isBackgroundAudio) {
          await this.distractionModel.create({
            userId: userObjId,
            sourceName: seg.domain ?? seg.appName,
            source: seg.source,
            startedAt,
            endedAt,
            durationSeconds: Math.round(seg.durationSeconds),
          });
        }
      }
    }

    if (deviceId && Types.ObjectId.isValid(deviceId)) {
      await this.deviceModel.updateOne(
        { _id: new Types.ObjectId(deviceId) },
        {
          $set: {
            lastHeartbeatAt: new Date(),
            lastReportedStatus: reportedStatus ?? 'tracking_active',
          },
        },
      );
    }

    await this.syncLogModel.create({
      userId: userObjId,
      source: 'desktop',
      trigger: 'batch',
      status: 'completed',
      recordsProcessed: inserted,
      startedAt: new Date(),
      completedAt: new Date(),
    });

    if (inserted > 0) {
      const affectedDates: Date[] = [];
      for (const s of segments) {
        affectedDates.push(new Date(s.startedAt), new Date(s.endedAt));
      }
      await this.invalidateRollups(userId, affectedDates);
      if (cleanKey && this.idempotencyModel) {
        await this.idempotencyModel.updateOne(
          { userId: userObjId, idempotencyKey: cleanKey },
          { $set: { insertedCount: inserted } },
        );
      }
    }

    return {
      received: segments.length,
      inserted,
      deduplicated: false,
      serverTime: new Date().toISOString(),
    };
  }

  async deleteActivityHistory(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    await Promise.all([
      this.segmentModel.deleteMany({ userId: userObjId }),
      this.browserSessionModel.deleteMany({ userId: userObjId }),
      this.distractionModel.deleteMany({ userId: userObjId }),
    ]);
    return { cleared: true };
  }

  async listSegments(
    userId: string,
    opts: {
      date?: string;
      search?: string;
      projectId?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    const userObjId = new Types.ObjectId(userId);
    const filter: Record<string, unknown> = { userId: userObjId, softDeletedAt: null };

    if (opts.date && /^\d{4}-\d{2}-\d{2}$/.test(opts.date)) {
      const pref = this.prefModel
        ? await this.prefModel.findOne({ userId: userObjId }).lean().exec()
        : null;
      const tz = safeTimeZone(pref?.timezone, DEFAULT_TIMEZONE);
      const { start, end } = getDayBoundsInTimeZone(opts.date, tz);
      filter.startedAt = { $lt: end };
      filter.endedAt = { $gt: start };
    }
    if (opts.projectId === 'unassigned') {
      filter.projectId = null;
    } else if (opts.projectId && Types.ObjectId.isValid(opts.projectId)) {
      filter.projectId = new Types.ObjectId(opts.projectId);
    }
    if (opts.search?.trim()) {
      const rx = new RegExp(opts.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ appName: rx }, { domain: rx }, { windowTitle: rx }, { workspaceName: rx }];
    }

    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.min(100, Math.max(1, opts.limit ?? 25));
    const [items, total] = await Promise.all([
      this.segmentModel
        .find(filter)
        .sort({ startedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.segmentModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async createManualSegment(
    userId: string,
    input: {
      appName: string;
      classification: ActivityClassification;
      startedAt: string;
      endedAt: string;
      projectId?: string | null;
      windowTitle?: string;
      domain?: string;
    },
  ) {
    const start = new Date(input.startedAt);
    const end = new Date(input.endedAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new BadRequestException('endedAt must be after startedAt');
    }
    const durationSeconds = Math.max(1, Math.round((end.getTime() - start.getTime()) / 1000));
    const created = await this.segmentModel.create({
      userId: new Types.ObjectId(userId),
      segmentId: `manual_${randomUUID()}`,
      source: input.domain ? 'browser' : 'desktop',
      appName: input.appName.trim(),
      domain: input.domain?.trim() || undefined,
      windowTitle: input.windowTitle?.trim() || undefined,
      classification: input.classification,
      isIdle: input.classification === 'idle',
      isBackgroundAudio: false,
      isManual: true,
      projectId:
        input.projectId && Types.ObjectId.isValid(input.projectId)
          ? new Types.ObjectId(input.projectId)
          : null,
      startedAt: start,
      endedAt: end,
      durationSeconds,
    });
    await this.invalidateRollups(userId, [start, end]);
    return { segment: created.toObject() };
  }

  async updateSegment(
    userId: string,
    id: string,
    patch: {
      appName?: string;
      classification?: ActivityClassification;
      startedAt?: string;
      endedAt?: string;
      projectId?: string | null;
      windowTitle?: string;
    },
  ) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid segment ID');
    const userObjId = new Types.ObjectId(userId);
    const existing = await this.segmentModel
      .findOne({ _id: new Types.ObjectId(id), userId: userObjId })
      .lean()
      .exec();
    if (!existing) throw new NotFoundException('Activity segment not found');

    const start = patch.startedAt ? new Date(patch.startedAt) : new Date(existing.startedAt);
    const end = patch.endedAt ? new Date(patch.endedAt) : new Date(existing.endedAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new BadRequestException('endedAt must be after startedAt');
    }
    const durationSeconds = Math.max(1, Math.round((end.getTime() - start.getTime()) / 1000));

    const update: Record<string, unknown> = {
      startedAt: start,
      endedAt: end,
      durationSeconds,
    };
    if (patch.appName !== undefined) update.appName = patch.appName.trim();
    if (patch.classification !== undefined) {
      update.classification = patch.classification;
      update.isIdle = patch.classification === 'idle';
    }
    if (patch.windowTitle !== undefined) update.windowTitle = patch.windowTitle.trim();
    if (patch.projectId !== undefined) {
      update.projectId =
        patch.projectId && Types.ObjectId.isValid(patch.projectId)
          ? new Types.ObjectId(patch.projectId)
          : null;
    }

    const updated = await this.segmentModel
      .findOneAndUpdate(
        { _id: new Types.ObjectId(id), userId: userObjId },
        { $set: update },
        { new: true },
      )
      .lean()
      .exec();

    await this.invalidateRollups(userId, [
      new Date(existing.startedAt),
      new Date(existing.endedAt),
      start,
      end,
    ]);
    return { segment: updated, previous: existing };
  }

  async splitSegment(userId: string, id: string, splitAtIso: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid segment ID');
    const userObjId = new Types.ObjectId(userId);
    const original = await this.segmentModel
      .findOne({ _id: new Types.ObjectId(id), userId: userObjId })
      .lean()
      .exec();
    if (!original) throw new NotFoundException('Activity segment not found');

    const start = new Date(original.startedAt);
    const end = new Date(original.endedAt);
    const splitAt = new Date(splitAtIso);
    if (
      Number.isNaN(splitAt.getTime()) ||
      splitAt.getTime() <= start.getTime() + 1000 ||
      splitAt.getTime() >= end.getTime() - 1000
    ) {
      throw new BadRequestException('splitAt must fall strictly inside the segment interval');
    }

    const firstDur = Math.max(1, Math.round((splitAt.getTime() - start.getTime()) / 1000));
    const secondDur = Math.max(1, Math.round((end.getTime() - splitAt.getTime()) / 1000));

    const first = await this.segmentModel
      .findOneAndUpdate(
        { _id: original._id, userId: userObjId },
        { $set: { endedAt: splitAt, durationSeconds: firstDur } },
        { new: true },
      )
      .lean()
      .exec();

    const secondDoc = await this.segmentModel.create({
      userId: userObjId,
      deviceId: original.deviceId,
      segmentId: `split_${randomUUID()}`,
      source: original.source,
      appName: original.appName,
      executableName: original.executableName,
      windowTitle: original.windowTitle,
      domain: original.domain,
      browserName: original.browserName,
      workspaceName: original.workspaceName,
      isBackgroundAudio: original.isBackgroundAudio,
      isIdle: original.isIdle,
      classification: original.classification,
      projectId: original.projectId ?? null,
      isManual: true,
      startedAt: splitAt,
      endedAt: end,
      durationSeconds: secondDur,
    });

    await this.invalidateRollups(userId, [start, end]);
    return { first, second: secondDoc.toObject(), original };
  }

  async mergeSegments(userId: string, segmentIds: string[]) {
    if (!Array.isArray(segmentIds) || segmentIds.length < 2) {
      throw new BadRequestException('Provide at least 2 segment IDs to merge');
    }
    const validIds = segmentIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    if (validIds.length < 2) {
      throw new BadRequestException('Provide at least 2 valid segment IDs to merge');
    }

    const userObjId = new Types.ObjectId(userId);
    const originals = await this.segmentModel
      .find({ _id: { $in: validIds }, userId: userObjId })
      .sort({ startedAt: 1 })
      .lean()
      .exec();

    if (originals.length < 2) {
      throw new NotFoundException('Could not find at least 2 matching segments to merge');
    }

    const first = originals[0];
    const earliestStart = new Date(
      Math.min(...originals.map((s) => new Date(s.startedAt).getTime())),
    );
    const latestEnd = new Date(
      Math.max(...originals.map((s) => new Date(s.endedAt).getTime())),
    );
    const totalDuration = originals.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0);

    const mergedDoc = await this.segmentModel.create({
      userId: userObjId,
      deviceId: first.deviceId,
      segmentId: `merged_${randomUUID()}`,
      source: first.source,
      appName: first.appName,
      executableName: first.executableName,
      windowTitle: first.windowTitle,
      domain: first.domain,
      browserName: first.browserName,
      workspaceName: first.workspaceName,
      isBackgroundAudio: first.isBackgroundAudio,
      isIdle: first.isIdle,
      classification: first.classification,
      projectId: first.projectId ?? null,
      isManual: true,
      startedAt: earliestStart,
      endedAt: latestEnd,
      durationSeconds: Math.max(1, totalDuration),
    });

    await this.segmentModel.deleteMany({
      _id: { $in: originals.map((o) => o._id) },
      userId: userObjId,
    });

    await this.invalidateRollups(userId, [earliestStart, latestEnd]);
    return { merged: mergedDoc.toObject(), originals };
  }

  async deleteSegment(userId: string, id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid segment ID');
    const userObjId = new Types.ObjectId(userId);
    const previous = await this.segmentModel
      .findOneAndDelete({ _id: new Types.ObjectId(id), userId: userObjId })
      .lean()
      .exec();
    if (!previous) throw new NotFoundException('Activity segment not found');
    await this.invalidateRollups(userId, [
      new Date(previous.startedAt),
      new Date(previous.endedAt),
    ]);
    return { deleted: true, previous };
  }

  async restoreSegments(
    userId: string,
    payload: { deleteIds?: string[]; restoreDocs?: Array<Record<string, unknown>> },
  ) {
    const userObjId = new Types.ObjectId(userId);
    if (payload.deleteIds?.length) {
      const validIds = payload.deleteIds
        .filter((id) => Types.ObjectId.isValid(id))
        .map((id) => new Types.ObjectId(id));
      if (validIds.length > 0) {
        await this.segmentModel.deleteMany({ _id: { $in: validIds }, userId: userObjId });
      }
    }

    let restored = 0;
    for (const raw of payload.restoreDocs ?? []) {
      const doc = { ...raw };
      delete doc._id;
      delete doc.__v;
      const startedAt = new Date(String(doc.startedAt));
      const endedAt = new Date(String(doc.endedAt));
      if (Number.isNaN(startedAt.getTime()) || Number.isNaN(endedAt.getTime())) continue;

      const segmentId =
        typeof doc.segmentId === 'string' && doc.segmentId.length > 0
          ? doc.segmentId
          : `restored_${randomUUID()}`;

      await this.segmentModel.findOneAndUpdate(
        { userId: userObjId, segmentId },
        {
          $set: {
            userId: userObjId,
            segmentId,
            source: doc.source === 'browser' ? 'browser' : 'desktop',
            appName: String(doc.appName ?? 'Restored Activity'),
            executableName: doc.executableName ? String(doc.executableName) : undefined,
            windowTitle: doc.windowTitle ? String(doc.windowTitle) : undefined,
            domain: doc.domain ? String(doc.domain) : undefined,
            browserName: doc.browserName ? String(doc.browserName) : undefined,
            workspaceName: doc.workspaceName ? String(doc.workspaceName) : undefined,
            isBackgroundAudio: Boolean(doc.isBackgroundAudio),
            isIdle: Boolean(doc.isIdle),
            classification: (doc.classification as ActivityClassification) ?? 'unclassified',
            projectId:
              doc.projectId && Types.ObjectId.isValid(String(doc.projectId))
                ? new Types.ObjectId(String(doc.projectId))
                : null,
            isManual: Boolean(doc.isManual),
            startedAt,
            endedAt,
            durationSeconds: Math.max(1, Number(doc.durationSeconds ?? 60)),
          },
        },
        { upsert: true },
      );
      restored++;
    }

    const affectedRestoreDates: Date[] = [];
    for (const raw of payload.restoreDocs ?? []) {
      const s = new Date(String(raw.startedAt));
      const e = new Date(String(raw.endedAt));
      if (!Number.isNaN(s.getTime())) affectedRestoreDates.push(s);
      if (!Number.isNaN(e.getTime())) affectedRestoreDates.push(e);
    }
    await this.invalidateRollups(userId, affectedRestoreDates);
    return { restored };
  }

  async autoMapSegmentsToProjects(userId: string) {
    if (!this.projectModel) return { scanned: 0, mapped: 0 };
    const userObjId = new Types.ObjectId(userId);
    const [projects, repos, unassigned] = await Promise.all([
      this.projectModel.find({ userId: userObjId }).lean().exec(),
      this.repoModel ? this.repoModel.find({ userId: userObjId }).lean().exec() : Promise.resolve([]),
      this.segmentModel
        .find({ userId: userObjId, projectId: null, isIdle: false, isBackgroundAudio: false })
        .sort({ startedAt: -1 })
        .limit(1000)
        .lean()
        .exec(),
    ]);

    const repoNameById = new Map<string, string>();
    for (const r of repos) {
      repoNameById.set(r._id.toString(), r.name.toLowerCase());
    }

    const matchers = projects.map((p) => {
      const keywords = new Set<string>();
      if (p.workspaceName?.trim()) keywords.add(p.workspaceName.trim().toLowerCase());
      for (const rid of p.repositoryIds ?? []) {
        const rname = repoNameById.get(rid);
        if (rname) keywords.add(rname);
      }
      const domains = new Set<string>(
        (p.domains ?? []).map((d) => d.trim().toLowerCase()).filter(Boolean),
      );
      return { projectId: p._id, keywords: Array.from(keywords), domains };
    });

    let mapped = 0;
    for (const seg of unassigned) {
      const ws = (seg.workspaceName ?? '').toLowerCase();
      const title = (seg.windowTitle ?? '').toLowerCase();
      const dom = (seg.domain ?? '').toLowerCase();

      const match = matchers.find((m) => {
        if (dom && m.domains.has(dom)) return true;
        return m.keywords.some(
          (kw) => kw.length >= 2 && (ws.includes(kw) || title.includes(kw)),
        );
      });

      if (match) {
        await this.segmentModel.updateOne(
          { _id: seg._id, userId: userObjId },
          { $set: { projectId: match.projectId } },
        );
        mapped++;
      }
    }

    if (mapped > 0) {
      await this.invalidateRollups(
        userId,
        unassigned.map((s) => new Date(s.startedAt)),
      );
    }

    return { scanned: unassigned.length, mapped };
  }

  async getUnassignedTimeSummary(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const since = new Date(Date.now() - 14 * 86_400_000);
    const rows = await this.segmentModel
      .find({
        userId: userObjId,
        projectId: null,
        isIdle: false,
        isBackgroundAudio: false,
        classification: 'productive',
        startedAt: { $gte: since },
      })
      .select({ appName: 1, workspaceName: 1, domain: 1, durationSeconds: 1 })
      .lean()
      .exec();

    const grouped = new Map<string, { label: string; seconds: number; count: number }>();
    let totalSeconds = 0;
    for (const r of rows) {
      const label = r.workspaceName || r.domain || r.appName;
      const cur = grouped.get(label) ?? { label, seconds: 0, count: 0 };
      cur.seconds += r.durationSeconds ?? 0;
      cur.count += 1;
      grouped.set(label, cur);
      totalSeconds += r.durationSeconds ?? 0;
    }

    return {
      totalSeconds,
      segmentCount: rows.length,
      groups: Array.from(grouped.values())
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, 8),
    };
  }
}
