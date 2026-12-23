import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { CalendarSourceProvider } from '@devtrack/shared-types';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type CalendarSourceDocument = HydratedDocument<CalendarSource>;
export type CalendarEventDocument = HydratedDocument<CalendarEvent>;

@Schema({ collection: 'calendarsources', timestamps: true })
export class CalendarSource {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, maxlength: 80 })
  name!: string;

  @Prop({ type: String, enum: ['ics_url', 'ics_upload'], required: true })
  provider!: CalendarSourceProvider;

  /** AES-256-GCM encrypted ICS URL (select: false so it is never leaked in responses/exports) */
  @Prop({ type: String, default: null, select: false })
  feedUrlEncrypted!: string | null;

  /** Privacy default: strip event titles and store busy/meeting time blocks only */
  @Prop({ type: Boolean, default: false })
  storeTitles!: boolean;

  @Prop({ type: Date, default: null })
  lastSyncedAt!: Date | null;

  @Prop({ type: String, default: null, maxlength: 240 })
  lastError!: string | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const CalendarSourceSchema = SchemaFactory.createForClass(CalendarSource);
CalendarSourceSchema.index({ userId: 1, createdAt: -1 });

@Schema({ collection: 'calendarevents', timestamps: true })
export class CalendarEvent {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: CalendarSource.name, required: true, index: true })
  sourceId!: Types.ObjectId;

  @Prop({ required: true, maxlength: 240 })
  externalUid!: string;

  @Prop({ type: Date, required: true })
  startedAt!: Date;

  @Prop({ type: Date, required: true })
  endedAt!: Date;

  @Prop({ type: Number, required: true, min: 0 })
  durationMinutes!: number;

  @Prop({ type: Boolean, default: false })
  isAllDay!: boolean;

  @Prop({ type: Boolean, default: true })
  isMeeting!: boolean;

  /** Null unless the user explicitly opts in to storeTitles on the source */
  @Prop({ type: String, default: null, maxlength: 120 })
  title!: string | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const CalendarEventSchema = SchemaFactory.createForClass(CalendarEvent);
CalendarEventSchema.index({ userId: 1, sourceId: 1, externalUid: 1 }, { unique: true });
CalendarEventSchema.index({ userId: 1, startedAt: 1, endedAt: 1 });
