import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { ActivityClassification, DailyScheduleWindow } from '@devtrack/shared-types';
import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

// --- devices ---
export type DeviceDocument = HydratedDocument<Device>;

@Schema({ collection: 'devices', timestamps: true })
export class Device {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true, default: 'windows' })
  platform!: string;

  @Prop({ required: true, index: true })
  deviceTokenHash!: string;

  @Prop({ type: String, default: 'companion_offline' })
  lastReportedStatus!: string;

  @Prop({ type: Date, default: null })
  lastHeartbeatAt!: Date | null;

  @Prop({ type: Date, default: null })
  revokedAt!: Date | null;
}
export const DeviceSchema = SchemaFactory.createForClass(Device);

// --- applicationcategories ---
export type ApplicationCategoryDocument = HydratedDocument<ApplicationCategory>;

@Schema({ collection: 'applicationcategories', timestamps: true })
export class ApplicationCategory {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  name!: string;

  @Prop({
    type: String,
    enum: ['productive', 'neutral', 'distracting', 'idle', 'unclassified'],
    required: true,
  })
  classification!: ActivityClassification;

  @Prop({ default: '#38bdf8' })
  color!: string;
}
export const ApplicationCategorySchema = SchemaFactory.createForClass(ApplicationCategory);

// --- applications (classification rules for desktop apps & websites) ---
export type TrackedApplicationDocument = HydratedDocument<TrackedApplication>;

@Schema({ collection: 'applications', timestamps: true })
export class TrackedApplication {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, enum: ['app', 'domain'], required: true })
  kind!: 'app' | 'domain';

  @Prop({ required: true })
  identifier!: string;

  @Prop({ required: true })
  displayName!: string;

  @Prop({
    type: String,
    enum: ['productive', 'neutral', 'distracting', 'idle', 'unclassified'],
    required: true,
  })
  classification!: ActivityClassification;

  @Prop({ default: false })
  excluded!: boolean;

  @Prop({ default: false })
  whitelisted!: boolean;

  @Prop({ default: false })
  allowBackgroundAudioNeutral!: boolean;

  /** Optional per-project classification override (`null` = global user rule) */
  @Prop({ type: Types.ObjectId, required: false, default: null })
  projectId?: Types.ObjectId | null;
}
export const TrackedApplicationSchema = SchemaFactory.createForClass(TrackedApplication);
TrackedApplicationSchema.index(
  { userId: 1, kind: 1, identifier: 1, projectId: 1 },
  { unique: true },
);

// --- applicationsessions ---
export type ApplicationSessionDocument = HydratedDocument<ApplicationSession>;

@Schema({ collection: 'applicationsessions', timestamps: true })
export class ApplicationSession {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Device.name, required: true })
  deviceId!: Types.ObjectId;

  @Prop({ required: true })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  endedAt!: Date | null;

  @Prop({ type: String, enum: ['active', 'paused', 'ended'], default: 'active' })
  status!: 'active' | 'paused' | 'ended';
}
export const ApplicationSessionSchema = SchemaFactory.createForClass(ApplicationSession);

// --- activitysegments (mutually exclusive foreground segments + separate background audio/idle) ---
export type ActivitySegmentDocument = HydratedDocument<ActivitySegment>;

@Schema({ collection: 'activitysegments', timestamps: true })
export class ActivitySegment {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Device.name, required: false })
  deviceId?: Types.ObjectId;

  @Prop({ required: true })
  segmentId!: string;

  @Prop({ type: String, enum: ['desktop', 'browser'], required: true })
  source!: 'desktop' | 'browser';

  @Prop({ required: true })
  appName!: string;

  @Prop()
  executableName?: string;

  @Prop()
  windowTitle?: string;

  @Prop()
  domain?: string;

  @Prop()
  browserName?: string;

  @Prop()
  workspaceName?: string;

  @Prop({ default: false })
  isBackgroundAudio!: boolean;

  @Prop({ default: false })
  isIdle!: boolean;

  @Prop({
    type: String,
    enum: ['productive', 'neutral', 'distracting', 'idle', 'unclassified'],
    required: true,
  })
  classification!: ActivityClassification;

  @Prop({ required: true, index: true })
  startedAt!: Date;

  @Prop({ required: true })
  endedAt!: Date;

  @Prop({ required: true })
  durationSeconds!: number;

  @Prop({ type: Types.ObjectId, required: false, default: null })
  projectId?: Types.ObjectId | null;

  @Prop({ default: false })
  isManual!: boolean;

  /** Soft-delete timestamp set during retention compaction grace window before hard purge */
  @Prop({ type: Date, default: null })
  softDeletedAt?: Date | null;
}
export const ActivitySegmentSchema = SchemaFactory.createForClass(ActivitySegment);
ActivitySegmentSchema.index({ userId: 1, segmentId: 1 }, { unique: true });
ActivitySegmentSchema.index({ userId: 1, startedAt: -1 });
ActivitySegmentSchema.index({ userId: 1, classification: 1, startedAt: -1 });
ActivitySegmentSchema.index({ userId: 1, appName: 1, startedAt: -1 });
ActivitySegmentSchema.index({ userId: 1, domain: 1, startedAt: -1 });
ActivitySegmentSchema.index({ userId: 1, projectId: 1, startedAt: -1 });
ActivitySegmentSchema.index({ userId: 1, softDeletedAt: 1 });

// --- browsersessions ---
export type BrowserSessionDocument = HydratedDocument<BrowserSession>;

@Schema({ collection: 'browsersessions', timestamps: true })
export class BrowserSession {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  domain!: string;

  @Prop({ required: true })
  browserName!: string;

  @Prop({ required: true })
  startedAt!: Date;

  @Prop({ required: true })
  endedAt!: Date;

  @Prop({ required: true })
  durationSeconds!: number;
}
export const BrowserSessionSchema = SchemaFactory.createForClass(BrowserSession);
BrowserSessionSchema.index({ userId: 1, startedAt: -1 });

// --- trackingschedules ---
export type TrackingScheduleDocument = HydratedDocument<TrackingSchedule>;

@Schema({ collection: 'trackingschedules', timestamps: true })
export class TrackingSchedule {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, unique: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, default: DEFAULT_WORKING_SCHEDULE.timezone })
  timezone!: string;

  @Prop({ required: true, default: DEFAULT_WORKING_SCHEDULE.idleThresholdMinutes })
  idleThresholdMinutes!: number;

  @Prop({ default: false })
  isPaused!: boolean;

  @Prop({ type: Date, default: null })
  pausedAt!: Date | null;

  @Prop({
    type: [
      {
        day: { type: String, required: true },
        enabled: { type: Boolean, required: true },
        startTime: { type: String, default: null },
        endTime: { type: String, default: null },
      },
    ],
    default: () => DEFAULT_WORKING_SCHEDULE.windows,
  })
  windows!: DailyScheduleWindow[];
}
export const TrackingScheduleSchema = SchemaFactory.createForClass(TrackingSchedule);

// --- syncbatchidempotencies (server-side X-Idempotency-Key enforcement, 30d TTL) ---
export type SyncBatchIdempotencyDocument = HydratedDocument<SyncBatchIdempotency>;

@Schema({ collection: 'syncbatchidempotencies', timestamps: true })
export class SyncBatchIdempotency {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  idempotencyKey!: string;

  @Prop({ default: 0 })
  receivedCount!: number;

  @Prop({ default: 0 })
  insertedCount!: number;

  @Prop({ type: Date, required: true })
  expiresAt!: Date;
}
export const SyncBatchIdempotencySchema = SchemaFactory.createForClass(SyncBatchIdempotency);
SyncBatchIdempotencySchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
SyncBatchIdempotencySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
