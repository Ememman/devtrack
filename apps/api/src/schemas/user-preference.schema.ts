import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { DailyScheduleWindow } from '@devtrack/shared-types';
import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type UserPreferenceDocument = HydratedDocument<UserPreference>;

@Schema({
  collection: 'userpreferences',
  timestamps: true,
})
export class UserPreference {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, unique: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, default: DEFAULT_WORKING_SCHEDULE.timezone })
  timezone!: string;

  @Prop({
    type: String,
    required: true,
    enum: ['dark', 'light', 'system'],
    default: 'dark',
  })
  theme!: 'dark' | 'light' | 'system';

  @Prop({ required: true, default: DEFAULT_WORKING_SCHEDULE.idleThresholdMinutes })
  idleThresholdMinutes!: number;

  @Prop({ required: true, default: true })
  includeNeutralInProductivity!: boolean;

  @Prop({ type: Number, enum: [0, 1], default: 1 })
  weekStartsOn!: 0 | 1;

  @Prop({ type: Number, enum: [0, 90, 180, 365], default: 180 })
  rawSegmentRetentionDays!: 0 | 90 | 180 | 365;

  @Prop({ type: String, default: null })
  trackingConsentVersion!: string | null;

  @Prop({ type: Date, default: null })
  trackingConsentAcceptedAt!: Date | null;

  @Prop({ type: Boolean, default: true })
  optInGitHubSync!: boolean;

  @Prop({ type: Boolean, default: false })
  optInDesktopTracking!: boolean;

  @Prop({ type: Boolean, default: false })
  optInBrowserExtension!: boolean;

  @Prop({ type: Boolean, default: false })
  optInIdeTelemetry!: boolean;

  @Prop({ type: Boolean, default: false })
  optInCalendarSync!: boolean;

  @Prop({ type: Boolean, default: false })
  optInAiSummaries!: boolean;

  @Prop({ type: Boolean, default: true })
  optInWrappedAnalytics!: boolean;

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
  workingSchedule!: DailyScheduleWindow[];

  createdAt!: Date;
  updatedAt!: Date;
}

export const UserPreferenceSchema = SchemaFactory.createForClass(UserPreference);
