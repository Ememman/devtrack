import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type PasskeyCredentialDocument = HydratedDocument<PasskeyCredential>;

@Schema({ collection: 'passkeycredentials', timestamps: true })
export class PasskeyCredential {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, unique: true })
  credentialId!: string;

  /** Base64url-encoded SubjectPublicKeyInfo (SPKI) DER key exported by WebAuthn getPublicKey() */
  @Prop({ required: true, select: false })
  publicKeySpki!: string;

  /** COSE algorithm identifier (-7 = ES256, -257 = RS256) */
  @Prop({ required: true, default: -7 })
  algorithm!: number;

  @Prop({ required: true, default: 0 })
  counter!: number;

  @Prop({ required: true, trim: true, maxlength: 80 })
  name!: string;

  @Prop({ type: [String], default: [] })
  transports!: string[];

  @Prop({ type: Date, default: null })
  lastUsedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const PasskeyCredentialSchema = SchemaFactory.createForClass(PasskeyCredential);
PasskeyCredentialSchema.index({ userId: 1, createdAt: -1 });
