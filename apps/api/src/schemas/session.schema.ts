import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type SessionDocument = HydratedDocument<Session>;

export type SessionDeviceType = 'web' | 'desktop' | 'extension';

@Schema({
  collection: 'sessions',
  timestamps: true,
})
export class Session {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, index: true })
  refreshTokenHash!: string;

  @Prop({ required: true, index: true, default: 'legacy' })
  familyId!: string;

  @Prop({
    type: String,
    required: true,
    enum: ['web', 'desktop', 'extension'],
    default: 'web',
  })
  deviceType!: SessionDeviceType;

  @Prop({ required: false })
  userAgent?: string;

  @Prop({ required: false })
  ipAddress?: string;

  @Prop({ type: Date, default: null })
  lastUsedAt?: Date | null;

  @Prop({ required: true })
  expiresAt!: Date;

  @Prop({ type: Date, default: null })
  revokedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);

SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
SessionSchema.index({ userId: 1, revokedAt: 1 });
SessionSchema.index({ userId: 1, familyId: 1, revokedAt: 1 });
