import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BackgroundJobStatus = 'queued' | 'running' | 'completed' | 'dead_letter';

export type BackgroundJobDocument = HydratedDocument<BackgroundJob>;

@Schema({ collection: 'backgroundjobs', timestamps: true })
export class BackgroundJob {
  @Prop({ required: true, index: true })
  type!: string;

  @Prop({ type: Object, required: true, default: {} })
  payload!: Record<string, unknown>;

  @Prop({
    type: String,
    enum: ['queued', 'running', 'completed', 'dead_letter'],
    default: 'queued',
    index: true,
  })
  status!: BackgroundJobStatus;

  @Prop({ default: 0 })
  attempts!: number;

  @Prop({ default: 5 })
  maxAttempts!: number;

  @Prop({ type: Date, required: true, default: () => new Date(), index: true })
  nextRunAt!: Date;

  @Prop({ type: Date, default: null })
  leaseExpiresAt!: Date | null;

  @Prop({ type: String, default: null })
  workerId!: string | null;

  @Prop({ type: String, default: null })
  idempotencyKey!: string | null;

  @Prop({ type: String, default: null })
  lastError!: string | null;

  @Prop({ type: Date, default: null })
  completedAt!: Date | null;

  @Prop({ type: Date, default: null })
  deadLetteredAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const BackgroundJobSchema = SchemaFactory.createForClass(BackgroundJob);
BackgroundJobSchema.index({ status: 1, nextRunAt: 1 });
BackgroundJobSchema.index({ status: 1, leaseExpiresAt: 1 });
BackgroundJobSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);
// Auto-prune completed jobs after 14 days to protect Atlas M0 512MB storage
BackgroundJobSchema.index({ completedAt: 1 }, { expireAfterSeconds: 14 * 86_400 });
