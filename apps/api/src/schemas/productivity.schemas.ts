import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

// --- focusSessions ---
export type FocusSessionDocument = HydratedDocument<FocusSession>;

@Schema({ collection: 'focusSessions', timestamps: true })
export class FocusSession {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  title!: string;

  @Prop({ type: Types.ObjectId, required: false })
  projectId?: Types.ObjectId;

  @Prop({ default: 50 })
  targetMinutes!: number;

  @Prop({ default: 10 })
  breakMinutes!: number;

  @Prop({
    type: String,
    enum: ['active', 'paused', 'completed', 'cancelled'],
    default: 'active',
  })
  status!: 'active' | 'paused' | 'completed' | 'cancelled';

  @Prop({ required: true })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  endedAt!: Date | null;

  @Prop({ default: 0 })
  actualProductiveSeconds!: number;

  @Prop({ default: 0 })
  distractionSeconds!: number;

  @Prop({ default: 0 })
  idleSeconds!: number;

  @Prop({ default: 0 })
  interruptionsCount!: number;

  @Prop({ default: 0 })
  completionPercentage!: number;
}
export const FocusSessionSchema = SchemaFactory.createForClass(FocusSession);
FocusSessionSchema.index({ userId: 1, startedAt: -1 });
FocusSessionSchema.index({ userId: 1, status: 1, startedAt: -1 });

// --- productivityreports ---
export type ProductivityReportDocument = HydratedDocument<ProductivityReport>;

@Schema({ collection: 'productivityreports', timestamps: true })
export class ProductivityReport {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  dateKey!: string;

  @Prop({ type: String, enum: ['daily', 'weekly', 'monthly'], required: true })
  period!: 'daily' | 'weekly' | 'monthly';

  @Prop({ default: 0 })
  productiveSeconds!: number;

  /** Tracked-only productive seconds (excludes manual entries) */
  @Prop({ default: 0 })
  trackedProductiveSeconds!: number;

  /** Manual-entry productive seconds (stored separately from tracked time) */
  @Prop({ default: 0 })
  manualProductiveSeconds!: number;

  @Prop({ default: 0 })
  distractingSeconds!: number;

  @Prop({ default: 0 })
  neutralSeconds!: number;

  @Prop({ default: 0 })
  idleSeconds!: number;

  @Prop({ default: 0 })
  productivityPercentage!: number;
}
export const ProductivityReportSchema = SchemaFactory.createForClass(ProductivityReport);
ProductivityReportSchema.index({ userId: 1, period: 1, dateKey: 1 }, { unique: true });

// --- distractionsessions ---
export type DistractionSessionDocument = HydratedDocument<DistractionSession>;

@Schema({ collection: 'distractionsessions', timestamps: true })
export class DistractionSession {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  sourceName!: string;

  @Prop({ type: String, enum: ['desktop', 'browser'], required: true })
  source!: 'desktop' | 'browser';

  @Prop({ required: true })
  startedAt!: Date;

  @Prop({ required: true })
  endedAt!: Date;

  @Prop({ required: true })
  durationSeconds!: number;
}
export const DistractionSessionSchema = SchemaFactory.createForClass(DistractionSession);
DistractionSessionSchema.index({ userId: 1, startedAt: -1 });

// --- dailyproductivityrollups (compacted daily aggregates preserved after raw segment retention) ---
export type DailyProductivityRollupDocument = HydratedDocument<DailyProductivityRollup>;

@Schema({ collection: 'dailyproductivityrollups', timestamps: true })
export class DailyProductivityRollup {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  /** Local YYYY-MM-DD in the user's timezone */
  @Prop({ required: true })
  dateKey!: string;

  @Prop({ required: true })
  timezone!: string;

  @Prop({ default: 0 })
  productiveSeconds!: number;

  /** Tracked-only productive seconds (excludes manual entries) */
  @Prop({ default: 0 })
  trackedProductiveSeconds!: number;

  /** Manual-entry productive seconds (stored separately from tracked time) */
  @Prop({ default: 0 })
  manualProductiveSeconds!: number;

  @Prop({ default: 0 })
  distractingSeconds!: number;

  @Prop({ default: 0 })
  neutralSeconds!: number;

  @Prop({ default: 0 })
  idleSeconds!: number;

  @Prop({ default: 0 })
  unclassifiedSeconds!: number;

  @Prop({ default: 0 })
  backgroundAudioSeconds!: number;

  @Prop({ default: 0 })
  totalSwitches!: number;

  @Prop({ default: 0 })
  distractionSessionsCount!: number;

  @Prop({ default: 0 })
  segmentCount!: number;

  @Prop({
    type: [
      {
        name: { type: String, required: true },
        seconds: { type: Number, required: true },
      },
    ],
    default: [],
  })
  topApps!: Array<{ name: string; seconds: number }>;

  @Prop({ type: Date, default: null })
  compactedAt!: Date | null;

  /** True when this rollup contains compacted historical totals whose raw segments were deleted */
  @Prop({ default: true })
  compactedFromRaw!: boolean;

  /** Marked true whenever underlying segments or timezone/weekStartsOn preferences change */
  @Prop({ default: false })
  stale!: boolean;
}
export const DailyProductivityRollupSchema = SchemaFactory.createForClass(
  DailyProductivityRollup,
);
DailyProductivityRollupSchema.index({ userId: 1, dateKey: 1 }, { unique: true });
DailyProductivityRollupSchema.index({ userId: 1, compactedAt: -1 });
DailyProductivityRollupSchema.index({ userId: 1, stale: 1 });
