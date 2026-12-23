import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type ApiKeyScope = 'read:stats' | 'read:activity' | 'write:journal' | 'write:ide';
export type ApiKeyDocument = HydratedDocument<ApiKey>;

@Schema({ collection: 'apikeys', timestamps: true })
export class ApiKey {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true })
  prefix!: string;

  @Prop({ required: true, unique: true, select: false })
  keyHash!: string;

  @Prop({ type: [String], default: ['read:stats'] })
  scopes!: ApiKeyScope[];

  @Prop({ type: Date, default: null })
  lastUsedAt!: Date | null;

  @Prop({ type: Date, default: null })
  expiresAt!: Date | null;

  @Prop({ type: Date, default: null })
  revokedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ApiKeySchema = SchemaFactory.createForClass(ApiKey);
ApiKeySchema.index({ userId: 1, revokedAt: 1, createdAt: -1 });
