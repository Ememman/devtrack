import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type {
  AiSummaryOutboundPayload,
  AiSummaryProviderMode,
  AiSummaryScope,
} from '@devtrack/shared-types';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type AiSummaryDocument = HydratedDocument<AiSummary>;

@Schema({ collection: 'aisummaries', timestamps: true })
export class AiSummary {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['weekly_recap', 'standup_brief', 'retro_insights'],
    required: true,
  })
  scope!: AiSummaryScope;

  @Prop({ type: Number, required: true })
  days!: number;

  @Prop({ type: String, enum: ['local', 'provider'], required: true })
  providerMode!: AiSummaryProviderMode;

  @Prop({ required: true, maxlength: 80 })
  modelName!: string;

  /** SHA-256 hex digest of the exact sanitized payload JSON approved by the user */
  @Prop({ required: true, maxlength: 64 })
  payloadHash!: string;

  /** Exact sanitized aggregate-only payload that was approved & used */
  @Prop({ type: Object, required: true })
  payloadSnapshot!: AiSummaryOutboundPayload;

  @Prop({ required: true, maxlength: 12000 })
  summaryMarkdown!: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const AiSummarySchema = SchemaFactory.createForClass(AiSummary);
AiSummarySchema.index({ userId: 1, createdAt: -1 });
