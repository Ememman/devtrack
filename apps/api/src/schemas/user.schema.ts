import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({
  collection: 'users',
  timestamps: true,
})
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true, unique: true, trim: true })
  username!: string;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: false, select: false })
  passwordHash?: string;

  @Prop({ required: false, sparse: true })
  googleId?: string;

  @Prop({ required: false, sparse: true })
  githubId?: string;

  @Prop({ type: [String], default: ['local'] })
  authProviders!: string[];

  @Prop({ required: false })
  avatarUrl?: string;

  @Prop({ required: true, default: 'Asia/Manila' })
  timezone!: string;

  @Prop({ required: true, default: false })
  githubConnected!: boolean;

  @Prop({ required: true, default: true })
  isActive!: boolean;

  @Prop({ required: false })
  lastLoginAt?: Date;

  @Prop({ required: true, default: false })
  emailVerified!: boolean;

  @Prop({ required: false, select: false })
  emailVerifyTokenHash?: string;

  @Prop({ required: false, select: false })
  emailVerifyExpiresAt?: Date;

  @Prop({ required: false, select: false })
  passwordResetTokenHash?: string;

  @Prop({ required: false, select: false })
  passwordResetExpiresAt?: Date;

  @Prop({ required: true, default: 0 })
  failedLoginAttempts!: number;

  @Prop({ type: Date, default: null })
  lockoutUntil?: Date | null;

  @Prop({ required: true, default: false })
  totpEnabled!: boolean;

  @Prop({ required: false, select: false })
  totpSecretEnc?: string;

  @Prop({ type: [String], default: [], select: false })
  totpRecoveryCodeHashes?: string[];

  createdAt!: Date;
  updatedAt!: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
