import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

// --- monthlyreports ---
export type MonthlyReportDocument = HydratedDocument<MonthlyReport>;

@Schema({ collection: 'monthlyreports', timestamps: true })
export class MonthlyReport {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  year!: number;

  @Prop({ required: true })
  month!: number;

  @Prop({ required: true })
  label!: string;

  @Prop({ default: true })
  snapshotLocked!: boolean;

  @Prop({ type: Object, required: true })
  snapshot!: Record<string, unknown>;
}
export const MonthlyReportSchema = SchemaFactory.createForClass(MonthlyReport);
MonthlyReportSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

// --- yearlyreports ---
export type YearlyReportDocument = HydratedDocument<YearlyReport>;

@Schema({ collection: 'yearlyreports', timestamps: true })
export class YearlyReport {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  year!: number;

  @Prop({ required: true })
  label!: string;

  @Prop({ default: true })
  snapshotLocked!: boolean;

  @Prop({ type: Object, required: true })
  snapshot!: Record<string, unknown>;
}
export const YearlyReportSchema = SchemaFactory.createForClass(YearlyReport);
YearlyReportSchema.index({ userId: 1, year: 1 }, { unique: true });

// --- wrappedsharelinks (tokenized, expiring, revocable public read-only Wrapped links) ---
export type WrappedShareLinkDocument = HydratedDocument<WrappedShareLink>;

@Schema({ collection: 'wrappedsharelinks', timestamps: true })
export class WrappedShareLink {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  reportId!: string;

  @Prop({ type: String, enum: ['monthly', 'yearly'], required: true })
  periodType!: 'monthly' | 'yearly';

  /** SHA-256 hex digest of the raw public share token */
  @Prop({ required: true, unique: true, select: false })
  tokenHash!: string;

  @Prop({ default: true })
  maskPrivateRepos!: boolean;

  @Prop({ type: Date, required: true })
  expiresAt!: Date;

  @Prop({ type: Date, default: null })
  revokedAt!: Date | null;

  @Prop({ default: 0 })
  viewsCount!: number;

  createdAt!: Date;
  updatedAt!: Date;
}
export const WrappedShareLinkSchema = SchemaFactory.createForClass(WrappedShareLink);
WrappedShareLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
WrappedShareLinkSchema.index({ userId: 1, revokedAt: 1, createdAt: -1 });

// --- notifications ---
export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ collection: 'notifications', timestamps: true })
export class Notification {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  message!: string;

  @Prop({ type: String, enum: ['info', 'success', 'warning', 'error'], default: 'info' })
  level!: 'info' | 'success' | 'warning' | 'error';

  @Prop({ default: false })
  read!: boolean;

  @Prop({
    type: {
      branch: { type: String },
      commitTitle: { type: String },
      repository: { type: String },
    },
    _id: false,
  })
  meta?: {
    branch?: string;
    commitTitle?: string;
    repository?: string;
  };
}
export const NotificationSchema = SchemaFactory.createForClass(Notification);

// --- synclogs ---
export type SyncLogDocument = HydratedDocument<SyncLog>;

@Schema({ collection: 'synclogs', timestamps: true })
export class SyncLog {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, enum: ['github', 'desktop', 'browser'], required: true })
  source!: 'github' | 'desktop' | 'browser';

  @Prop({ type: String, enum: ['manual', 'webhook', 'scheduled', 'batch'], required: true })
  trigger!: 'manual' | 'webhook' | 'scheduled' | 'batch';

  @Prop({ type: String, enum: ['started', 'completed', 'failed'], required: true })
  status!: 'started' | 'completed' | 'failed';

  @Prop({ default: 0 })
  recordsProcessed!: number;

  @Prop()
  errorMessage?: string;

  @Prop({ required: true })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  completedAt!: Date | null;
}
export const SyncLogSchema = SchemaFactory.createForClass(SyncLog);
SyncLogSchema.index({ userId: 1, startedAt: -1 });
