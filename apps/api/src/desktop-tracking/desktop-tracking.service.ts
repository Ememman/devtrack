import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type {
  ActivityClassification,
  ActivitySegmentInput,
  DailyScheduleWindow,
  TrackingStatus,
} from '@devtrack/shared-types';
import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import { randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { sha256Hex } from '../common/crypto.util';
import {
  ActivitySegment,
  ActivitySegmentDocument,
  ApplicationSession,
  ApplicationSessionDocument,
  BrowserSession,
  BrowserSessionDocument,
  Device,
  DeviceDocument,
  DistractionSession,
  DistractionSessionDocument,
  SyncLog,
  SyncLogDocument,
  TrackedApplication,
  TrackedApplicationDocument,
  TrackingSchedule,
  TrackingScheduleDocument,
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
  ) {}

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
      /** Returned ONCE at registration so the user can paste it into Electron companion */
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
    },
  ) {
    const userObjId = new Types.ObjectId(userId);
    return this.appRuleModel.findOneAndUpdate(
      { userId: userObjId, kind: rule.kind, identifier: rule.identifier.toLowerCase().trim() },
      {
        $set: {
          userId: userObjId,
          kind: rule.kind,
          identifier: rule.identifier.toLowerCase().trim(),
          displayName: rule.displayName.trim(),
          classification: rule.classification,
          excluded: Boolean(rule.excluded),
          whitelisted: Boolean(rule.whitelisted),
        },
      },
      { upsert: true, new: true },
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
    // Close any lingering active session to prevent overlapping tracking sessions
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
  ) {
    const userObjId = new Types.ObjectId(userId);
    const rules = await this.ensureDefaultRules(userId);

    const ruleByApp = new Map(
      rules.filter((r) => r.kind === 'app').map((r) => [r.identifier.toLowerCase(), r]),
    );
    const ruleByDomain = new Map(
      rules.filter((r) => r.kind === 'domain').map((r) => [r.identifier.toLowerCase(), r]),
    );

    let inserted = 0;
    for (const seg of segments) {
      if (seg.durationSeconds <= 0) continue;

      // Classify using user rules; idle is NEVER productive or distracting; background audio is neutral
      let classification: ActivityClassification = seg.classification ?? 'unclassified';
      let excluded = false;

      if (seg.isIdle) {
        classification = 'idle';
      } else if (seg.isBackgroundAudio) {
        classification = 'neutral';
      } else if (seg.domain) {
        const domainKey = seg.domain.toLowerCase();
        const domainRule =
          ruleByDomain.get(domainKey) ??
          ruleByDomain.get(domainKey.replace(/^www\./, ''));
        if (domainRule) {
          excluded = domainRule.excluded;
          classification = domainRule.whitelisted ? 'productive' : domainRule.classification;
        }
      } else {
        const appKey = (seg.executableName ?? seg.appName).toLowerCase();
        const appRule = ruleByApp.get(appKey);
        if (appRule) {
          excluded = appRule.excluded;
          classification = appRule.classification;
        }
      }

      if (excluded) continue;

      const startedAt = new Date(seg.startedAt);
      const endedAt = new Date(seg.endedAt);

      const res = await this.segmentModel.updateOne(
        { userId: userObjId, segmentId: seg.segmentId },
        {
          $setOnInsert: {
            userId: userObjId,
            deviceId: deviceId ? new Types.ObjectId(deviceId) : undefined,
            segmentId: seg.segmentId,
            source: seg.source,
            appName: seg.appName,
            executableName: seg.executableName,
            windowTitle: seg.windowTitle,
            domain: seg.domain?.toLowerCase(),
            browserName: seg.browserName,
            workspaceName: seg.workspaceName,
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
          await this.browserSessionModel.create({
            userId: userObjId,
            domain: seg.domain.toLowerCase(),
            browserName: seg.browserName ?? seg.appName,
            startedAt,
            endedAt,
            durationSeconds: Math.round(seg.durationSeconds),
          });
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

    return {
      received: segments.length,
      inserted,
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
}
