import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { AuthResponse } from '@devtrack/shared-types';
import { createPublicKey } from 'crypto';
import { Model, Types } from 'mongoose';
import { PasskeyCredential, PasskeyCredentialDocument } from '../schemas/passkey.schema';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import {
  fromBase64Url,
  generateWebAuthnChallenge,
  verifyClientDataJson,
  verifyWebAuthnAssertion,
} from './passkey.util';

interface StoredChallenge {
  challenge: string;
  userId?: string;
  kind: 'register' | 'login';
  expiresAt: number;
}

const CHALLENGE_TTL_MS = 5 * 60_000;

@Injectable()
export class PasskeyService {
  private readonly challenges = new Map<string, StoredChallenge>();

  constructor(
    @InjectModel(PasskeyCredential.name)
    private readonly passkeyModel: Model<PasskeyCredentialDocument>,
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private getAllowedOrigins(): string[] {
    const frontend = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const origins = new Set<string>([
      frontend.replace(/\/+$/, ''),
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ]);
    return Array.from(origins);
  }

  private getRpId(): string {
    const explicit = this.configService.get<string>('WEBAUTHN_RP_ID')?.trim();
    if (explicit) return explicit;
    try {
      const frontend = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
      return new URL(frontend).hostname;
    } catch {
      return 'localhost';
    }
  }

  private pruneExpiredChallenges(): void {
    const now = Date.now();
    for (const [key, item] of this.challenges.entries()) {
      if (item.expiresAt <= now) this.challenges.delete(key);
    }
  }

  async createRegistrationOptions(userId: string) {
    this.pruneExpiredChallenges();
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('Account not found');

    const existing = await this.passkeyModel
      .find({ userId: new Types.ObjectId(userId) })
      .select({ credentialId: 1, transports: 1 })
      .lean()
      .exec();

    const challenge = generateWebAuthnChallenge();
    this.challenges.set(challenge, {
      challenge,
      userId,
      kind: 'register',
      expiresAt: Date.now() + CHALLENGE_TTL_MS,
    });

    return {
      challenge,
      rp: { name: 'DevTrack', id: this.getRpId() },
      user: {
        id: Buffer.from(userId, 'utf8').toString('base64url'),
        name: user.email,
        displayName: user.name,
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      timeout: 60_000,
      attestation: 'none',
      excludeCredentials: existing.map((c) => ({
        id: c.credentialId,
        type: 'public-key',
        transports: c.transports ?? [],
      })),
    };
  }

  async verifyRegistration(
    userId: string,
    payload: {
      challenge: string;
      credentialId: string;
      clientDataJSON: string;
      publicKeySpki: string;
      algorithm?: number;
      name?: string;
      transports?: string[];
    },
  ) {
    this.pruneExpiredChallenges();
    const stored = this.challenges.get(payload.challenge);
    if (!stored || stored.kind !== 'register' || stored.userId !== userId) {
      throw new UnauthorizedException('Invalid or expired passkey registration challenge');
    }
    this.challenges.delete(payload.challenge);

    try {
      verifyClientDataJson({
        clientDataJSON: payload.clientDataJSON,
        expectedType: 'webauthn.create',
        expectedChallenge: stored.challenge,
        allowedOrigins: this.getAllowedOrigins(),
      });
    } catch (err) {
      throw new BadRequestException(err instanceof Error ? err.message : 'Invalid clientDataJSON');
    }

    // Validate SPKI public key parses cleanly as a real DER public key
    try {
      createPublicKey({
        key: fromBase64Url(payload.publicKeySpki),
        format: 'der',
        type: 'spki',
      });
    } catch {
      throw new BadRequestException('Invalid SPKI public key');
    }

    const cleanName = (payload.name ?? 'Passkey').trim().slice(0, 80) || 'Passkey';
    const created = await this.passkeyModel.create({
      userId: new Types.ObjectId(userId),
      credentialId: payload.credentialId.trim(),
      publicKeySpki: payload.publicKeySpki.trim(),
      algorithm: payload.algorithm === -257 ? -257 : -7,
      counter: 0,
      name: cleanName,
      transports: Array.isArray(payload.transports) ? payload.transports.slice(0, 6) : [],
      lastUsedAt: null,
    });

    return {
      id: created._id.toString(),
      credentialId: created.credentialId,
      name: created.name,
      algorithm: created.algorithm,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async listPasskeys(userId: string) {
    const docs = await this.passkeyModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    return docs.map((d) => ({
      id: d._id.toString(),
      credentialId: d.credentialId,
      name: d.name,
      algorithm: d.algorithm,
      transports: d.transports ?? [],
      lastUsedAt: d.lastUsedAt ? new Date(d.lastUsedAt).toISOString() : null,
      createdAt: new Date(d.createdAt).toISOString(),
    }));
  }

  async removePasskey(
    userId: string,
    passkeyId: string,
    stepUpProof: { currentPassword?: string; totpCode?: string },
  ): Promise<{ deleted: true }> {
    if (!Types.ObjectId.isValid(passkeyId)) {
      throw new NotFoundException('Passkey not found');
    }
    await this.authService.verifyStepUp(userId, stepUpProof);

    const res = await this.passkeyModel
      .deleteOne({
        _id: new Types.ObjectId(passkeyId),
        userId: new Types.ObjectId(userId),
      })
      .exec();
    if ((res.deletedCount ?? 0) === 0) {
      throw new NotFoundException('Passkey not found');
    }
    return { deleted: true };
  }

  async createLoginOptions(email?: string) {
    this.pruneExpiredChallenges();
    const challenge = generateWebAuthnChallenge();
    let allowCredentials: Array<{ id: string; type: 'public-key'; transports: string[] }> = [];

    if (email?.trim()) {
      const user = await this.usersService.findByEmailWithPassword(email.trim().toLowerCase());
      if (user) {
        const creds = await this.passkeyModel
          .find({ userId: user._id })
          .select({ credentialId: 1, transports: 1 })
          .lean()
          .exec();
        allowCredentials = creds.map((c) => ({
          id: c.credentialId,
          type: 'public-key' as const,
          transports: c.transports ?? [],
        }));
      }
    }

    this.challenges.set(challenge, {
      challenge,
      kind: 'login',
      expiresAt: Date.now() + CHALLENGE_TTL_MS,
    });

    return {
      challenge,
      rpId: this.getRpId(),
      timeout: 60_000,
      userVerification: 'preferred',
      allowCredentials,
    };
  }

  async verifyLogin(
    payload: {
      challenge: string;
      credentialId: string;
      clientDataJSON: string;
      authenticatorData: string;
      signature: string;
    },
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    this.pruneExpiredChallenges();
    const stored = this.challenges.get(payload.challenge);
    if (!stored || stored.kind !== 'login') {
      throw new UnauthorizedException('Invalid or expired passkey login challenge');
    }
    this.challenges.delete(payload.challenge);

    const cred = await this.passkeyModel
      .findOne({ credentialId: payload.credentialId })
      .select('+publicKeySpki')
      .exec();
    if (!cred) {
      throw new UnauthorizedException('Passkey not recognized');
    }

    const verified = verifyWebAuthnAssertion({
      clientDataJSON: payload.clientDataJSON,
      authenticatorData: payload.authenticatorData,
      signature: payload.signature,
      publicKeySpki: cred.publicKeySpki,
      expectedChallenge: stored.challenge,
      expectedRpId: this.getRpId(),
      allowedOrigins: this.getAllowedOrigins(),
      previousCounter: cred.counter ?? 0,
    });

    if (!verified.valid) {
      throw new UnauthorizedException(verified.reason ?? 'Passkey verification failed');
    }

    cred.counter = verified.newCounter;
    cred.lastUsedAt = new Date();
    await cred.save();

    return this.authService.issueSessionForUserId(cred.userId.toString(), meta);
  }
}
