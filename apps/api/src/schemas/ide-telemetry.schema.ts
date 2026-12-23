import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Project } from './journey.schemas';
import { User } from './user.schema';

export type IdeTelemetrySegmentDocument = HydratedDocument<IdeTelemetrySegment>;

@Schema({ collection: 'idetelemetrysegments', timestamps: true })
export class IdeTelemetrySegment {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Project.name, default: null })
  projectId!: Types.ObjectId | null;

  @Prop({ required: true })
  segmentId!: string;

  /** Workspace folder basename only (never full local path) */
  @Prop({ required: true, trim: true, maxlength: 120 })
  workspaceName!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 64 })
  language!: string;

  @Prop({ type: String, default: null, trim: true, maxlength: 120 })
  branch!: string | null;

  @Prop({ required: true })
  startedAt!: Date;

  @Prop({ required: true })
  endedAt!: Date;

  @Prop({ required: true, min: 1 })
  durationSeconds!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const IdeTelemetrySegmentSchema = SchemaFactory.createForClass(IdeTelemetrySegment);
IdeTelemetrySegmentSchema.index({ userId: 1, segmentId: 1 }, { unique: true });
IdeTelemetrySegmentSchema.index({ userId: 1, startedAt: -1 });
