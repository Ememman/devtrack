import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SyncLockDocument = HydratedDocument<SyncLock>;

@Schema({ collection: 'synclocks', timestamps: true })
export class SyncLock {
  @Prop({ required: true, unique: true })
  lockKey!: string;

  @Prop({ required: true })
  ownerId!: string;

  @Prop({ required: true })
  expiresAt!: Date;
}

export const SyncLockSchema = SchemaFactory.createForClass(SyncLock);
// Automatically expire abandoned locks if an instance crashes mid-sync
SyncLockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
