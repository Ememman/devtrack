import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import type {
  ActiveSessionRecord,
  AuthResponse,
  AuthTokens,
  TotpEnableResponse,
  TotpSetupResponse,
  UserProfile,
} from '@devtrack/shared-types';
import { DEFAULT_TIMEZONE } from '@devtrack/shared-utils';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'crypto';
import { Model, Types } from 'mongoose';
import {
  buildEncryptionKeyring,
  decryptSecretVersioned,
  encryptSecretVersioned,
} from '../common/crypto.util';
import { GitHubAccount, GitHubAccountDocument } from '../schemas/github.schemas';
import { Session, SessionDocument } from '../schemas/session.schema';
import { UserDocument } from '../schemas/user.schema';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { hashPassword, verifyPassword } from './password.util';
import {
  buildTotpOtpAuthUrl,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from './totp.util';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  /** Short-lived (60s), single-use OAuth exchange codes so JWTs never appear in URLs */
  private readonly oauthExchangeCodes = new Map<
    string,
    { auth: AuthResponse; expiresAt: number }
  >();

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectModel(Session.name)
    private readonly sessionModel: Model<SessionDocument>,
    @InjectModel(GitHubAccount.name)
    private readonly githubAccountModel?: Model<GitHubAccountDocument>,
  ) {}

  async register(
    dto: RegisterDto,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    const existing = await this.usersService.findByEmailOrUsername(
      dto.email,
      dto.username,
    );

    if (existing) {
      throw new ConflictException(
        'An account with this email or username already exists',
      );
    }

    const passwordHash = await hashPassword(dto.password);
    const user = await this.usersService.createUserWithPreferences({
      name: dto.name,
      username: dto.username,
      email: dto.email,
      passwordHash,
      timezone: dto.timezone ?? DEFAULT_TIMEZONE,
    });

    const tokens = await this.issueSessionTokens(user, meta);
    return {
      user: this.usersService.toUserProfile(user),
      tokens,
    };
  }

  async login(
    dto: LoginDto,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user || !user.isActive || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Account lockout check
    if (user.lockoutUntil && user.lockoutUntil.getTime() > Date.now()) {
      const remainingMin = Math.max(
        1,
        Math.ceil((user.lockoutUntil.getTime() - Date.now()) / 60_000),
      );
      throw new UnauthorizedException(
        `Account temporarily locked due to repeated failed attempts. Try again in ${remainingMin} minute(s).`,
      );
    }

    const { valid, needsRehash } = await verifyPassword(dto.password, user.passwordHash);
    if (!valid) {
      const nextAttempts = (user.failedLoginAttempts ?? 0) + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGINS;
      if (typeof this.usersService.updateSecurityFields === 'function') {
        await this.usersService.updateSecurityFields(user._id, {
          failedLoginAttempts: shouldLock ? 0 : nextAttempts,
          lockoutUntil: shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null,
        });
      }
      throw new UnauthorizedException('Invalid email or password');
    }

    // TOTP 2FA verification when enabled
    if (user.totpEnabled && user.totpSecretEnc) {
      const code = dto.totpCode?.trim();
      if (!code) {
        throw new UnauthorizedException('2FA_REQUIRED');
      }
      const ok2fa = await this.verifyUserTotpOrRecovery(user, code);
      if (!ok2fa) {
        throw new UnauthorizedException('Invalid 2FA or recovery code');
      }
    }

    // Reset lockout counters and transparently rehash legacy bcrypt hashes to scrypt
    const securityUpdates: Record<string, unknown> = {
      failedLoginAttempts: 0,
      lockoutUntil: null,
    };
    if (needsRehash) {
      securityUpdates.passwordHash = await hashPassword(dto.password);
    }
    if (typeof this.usersService.updateSecurityFields === 'function') {
      await this.usersService.updateSecurityFields(user._id, securityUpdates);
    }

    await this.usersService.markLastLogin(user._id);
    const tokens = await this.issueSessionTokens(user, meta);

    return {
      user: this.usersService.toUserProfile(user),
      tokens,
    };
  }

  async refresh(
    refreshToken: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    const refreshSecret = this.configService.getOrThrow<string>(
      'JWT_REFRESH_SECRET',
    );

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = this.hashToken(refreshToken);
    const userObjId = new Types.ObjectId(payload.sub);

    // Look up session regardless of revocation status so we can detect refresh-token reuse
    const matchedSession = await this.sessionModel
      .findOne({
        userId: userObjId,
        refreshTokenHash: tokenHash,
      })
      .exec();

    if (!matchedSession) {
      throw new UnauthorizedException('Session has been revoked or expired');
    }

    // Refresh-token reuse detection with a 10s multi-tab rotation grace window:
    // - Replayed within 10s of rotation -> concurrent tab race; reject 401 without nuking family
    // - Replayed after 10s -> true token theft/reuse; revoke entire session family!
    if (matchedSession.revokedAt) {
      const revokedAgoMs = Date.now() - matchedSession.revokedAt.getTime();
      if (revokedAgoMs >= 0 && revokedAgoMs < 10_000) {
        throw new UnauthorizedException(
          'Refresh token was just rotated by another tab. Retry with the latest session.',
        );
      }

      if (matchedSession.familyId) {
        await this.sessionModel
          .updateMany(
            {
              userId: userObjId,
              familyId: matchedSession.familyId,
              revokedAt: null,
            },
            { $set: { revokedAt: new Date() } },
          )
          .exec();
      }
      this.logger.warn(
        `Refresh token reuse detected for user ${payload.sub} (family ${matchedSession.familyId}). Revoked entire session family.`,
      );
      throw new UnauthorizedException(
        'Refresh token reuse detected. Please sign in again.',
      );
    }

    if (matchedSession.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Session has expired');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or no longer exists');
    }

    // Rotate refresh token within the same familyId
    matchedSession.revokedAt = new Date();
    matchedSession.lastUsedAt = new Date();
    await matchedSession.save();

    const tokens = await this.issueSessionTokens(user, meta, matchedSession.familyId);
    return {
      user: this.usersService.toUserProfile(user),
      tokens,
    };
  }

  async logout(userId: string, refreshToken?: string): Promise<{ loggedOut: true }> {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      await this.sessionModel
        .updateOne(
          {
            userId: new Types.ObjectId(userId),
            refreshTokenHash: tokenHash,
            revokedAt: null,
          },
          { $set: { revokedAt: new Date() } },
        )
        .exec();
    } else {
      await this.sessionModel
        .updateMany(
          { userId: new Types.ObjectId(userId), revokedAt: null },
          { $set: { revokedAt: new Date() } },
        )
        .exec();
    }

    return { loggedOut: true };
  }

  async getCurrentProfile(userId: string): Promise<UserProfile> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return this.usersService.toUserProfile(user);
  }

  createOAuthExchangeCode(auth: AuthResponse): string {
    const code = randomBytes(32).toString('hex');
    const now = Date.now();
    // Prune expired codes
    for (const [k, v] of this.oauthExchangeCodes.entries()) {
      if (v.expiresAt <= now) this.oauthExchangeCodes.delete(k);
    }
    this.oauthExchangeCodes.set(code, { auth, expiresAt: now + 60_000 });
    return code;
  }

  consumeOAuthExchangeCode(code: string): AuthResponse {
    const entry = this.oauthExchangeCodes.get(code);
    this.oauthExchangeCodes.delete(code);
    if (!entry || entry.expiresAt <= Date.now()) {
      throw new UnauthorizedException('OAuth exchange code is invalid or expired');
    }
    return entry.auth;
  }

  verifyOAuthState(expected: string | undefined, received: string | undefined): boolean {
    if (!expected || !received) return false;
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(received, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  getGoogleAuthUrl(state: string): string | null {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const redirectUri = this.configService.get<string>(
      'GOOGLE_CALLBACK_URL',
      'http://localhost:4000/api/v1/auth/google/callback',
    );
    if (!clientId) return null;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'select_account',
      state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async handleGoogleCallback(
    code: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
    const redirectUri = this.configService.get<string>(
      'GOOGLE_CALLBACK_URL',
      'http://localhost:4000/api/v1/auth/google/callback',
    );

    if (!clientId || !clientSecret) {
      throw new UnauthorizedException('Google OAuth is not configured on the server');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedException('Failed to exchange Google OAuth code');
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new UnauthorizedException('Google did not return an access token');
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!profileRes.ok) {
      throw new UnauthorizedException('Failed to fetch Google user profile');
    }

    const profile = (await profileRes.json()) as {
      id: string;
      email: string;
      verified_email?: boolean;
      name?: string;
      picture?: string;
    };

    const user = await this.usersService.findOrCreateOAuthUser({
      provider: 'google',
      providerId: profile.id,
      email: profile.email,
      emailVerifiedByProvider: profile.verified_email === true,
      name: profile.name ?? profile.email.split('@')[0],
      preferredUsername: profile.email.split('@')[0],
      avatarUrl: profile.picture,
    });

    const tokens = await this.issueSessionTokens(user, meta);
    return { user: this.usersService.toUserProfile(user), tokens };
  }

  getGitHubAuthUrl(state: string): string | null {
    const clientId = this.configService.get<string>('GITHUB_CLIENT_ID');
    const redirectUri = this.configService.get<string>(
      'GITHUB_CALLBACK_URL',
      'http://localhost:4000/api/v1/auth/github/callback',
    );
    if (!clientId) return null;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'read:user user:email repo',
      state,
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  async handleGitHubCallback(
    code: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    const clientId = this.configService.get<string>('GITHUB_CLIENT_ID');
    const clientSecret = this.configService.get<string>('GITHUB_CLIENT_SECRET');
    const redirectUri = this.configService.get<string>(
      'GITHUB_CALLBACK_URL',
      'http://localhost:4000/api/v1/auth/github/callback',
    );

    if (!clientId || !clientSecret) {
      throw new UnauthorizedException('GitHub OAuth is not configured on the server');
    }

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new UnauthorizedException('Failed to exchange GitHub OAuth code');
    }

    const ghHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'DevTrack-App',
    };

    const userRes = await fetch('https://api.github.com/user', { headers: ghHeaders });
    if (!userRes.ok) {
      throw new UnauthorizedException('Failed to fetch GitHub user profile');
    }
    const ghUser = (await userRes.json()) as {
      id: number;
      login: string;
      name?: string;
      email?: string | null;
      avatar_url?: string;
      html_url?: string;
      public_repos?: number;
    };

    let email = ghUser.email;
    if (!email) {
      const emailsRes = await fetch('https://api.github.com/user/emails', {
        headers: ghHeaders,
      });
      if (emailsRes.ok) {
        const emails = (await emailsRes.json()) as Array<{
          email: string;
          primary: boolean;
          verified: boolean;
        }>;
        email =
          emails.find((e) => e.primary && e.verified)?.email ??
          emails.find((e) => e.verified)?.email ??
          emails[0]?.email;
      }
    }

    const user = await this.usersService.findOrCreateOAuthUser({
      provider: 'github',
      providerId: String(ghUser.id),
      email: email ?? `${ghUser.login}@users.noreply.github.com`,
      name: ghUser.name ?? ghUser.login,
      preferredUsername: ghUser.login,
      avatarUrl: ghUser.avatar_url,
    });

    // Automatically store encrypted GitHub token so 24/7 GitHub sync works immediately!
    if (this.githubAccountModel) {
      const keyring = this.getEncryptionKeyring();
      await this.githubAccountModel.findOneAndUpdate(
        { userId: user._id },
        {
          $set: {
            userId: user._id,
            githubUserId: String(ghUser.id),
            username: ghUser.login,
            name: ghUser.name ?? ghUser.login,
            avatarUrl: ghUser.avatar_url,
            profileUrl: ghUser.html_url,
            publicRepos: ghUser.public_repos ?? 0,
            encryptedAccessToken: encryptSecretVersioned(tokenData.access_token, keyring),
            isActive: true,
          },
        },
        { upsert: true },
      );
    }

    const tokens = await this.issueSessionTokens(user, meta);
    return { user: this.usersService.toUserProfile(user), tokens };
  }

  // --- Email Verification ---
  async requestEmailVerification(userId: string): Promise<{ sent: true; devToken?: string }> {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    if (user.emailVerified) return { sent: true };

    const rawToken = randomBytes(32).toString('hex');
    await this.usersService.updateSecurityFields(user._id, {
      emailVerifyTokenHash: this.hashToken(rawToken),
      emailVerifyExpiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
    });

    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    this.logger.log(`Email verification requested for ${user.email}`);
    return isProd ? { sent: true } : { sent: true, devToken: rawToken };
  }

  async confirmEmailVerification(token: string): Promise<{ verified: true }> {
    const user = await this.usersService.findByEmailVerifyTokenHash(this.hashToken(token));
    if (!user) {
      throw new BadRequestException('Verification token is invalid or expired');
    }

    await this.usersService.updateSecurityFields(
      user._id,
      { emailVerified: true },
      { emailVerifyTokenHash: 1, emailVerifyExpiresAt: 1 },
    );
    return { verified: true };
  }

  // --- Password Reset ---
  async requestPasswordReset(email: string): Promise<{ sent: true; devToken?: string }> {
    const user = await this.usersService.findByEmailWithPassword(email);
    // Always return generic success to prevent email enumeration
    if (!user || !user.isActive) {
      return { sent: true };
    }

    const rawToken = randomBytes(32).toString('hex');
    await this.usersService.updateSecurityFields(user._id, {
      passwordResetTokenHash: this.hashToken(rawToken),
      passwordResetExpiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
    });

    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    this.logger.log(`Password reset requested for ${user.email}`);
    return isProd ? { sent: true } : { sent: true, devToken: rawToken };
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<{ reset: true }> {
    const user = await this.usersService.findByPasswordResetTokenHash(this.hashToken(token));
    if (!user) {
      throw new BadRequestException('Password reset token is invalid or expired');
    }

    const passwordHash = await hashPassword(newPassword);
    await this.usersService.updateSecurityFields(
      user._id,
      {
        passwordHash,
        failedLoginAttempts: 0,
        lockoutUntil: null,
      },
      { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
    );

    // Revoke all active sessions after password reset
    await this.sessionModel
      .updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } })
      .exec();

    return { reset: true };
  }

  // --- TOTP 2FA ---
  private getEncryptionKeyring() {
    const activeKey =
      this.configService.get<string>('ENCRYPTION_KEY') ??
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const activeKid = this.configService.get<string>('ENCRYPTION_KEY_ID', 'k1');
    const previousKeys = this.configService.get<string>('ENCRYPTION_KEY_PREVIOUS');
    return buildEncryptionKeyring(activeKey, activeKid, previousKeys);
  }

  async setupTotp(userId: string): Promise<TotpSetupResponse> {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');

    const secret = generateTotpSecret();
    const enc = encryptSecretVersioned(secret, this.getEncryptionKeyring());
    await this.usersService.updateSecurityFields(user._id, {
      totpSecretEnc: enc,
    });

    return {
      secret,
      otpauthUrl: buildTotpOtpAuthUrl(user.email, secret),
    };
  }

  async enableTotp(userId: string, code: string): Promise<TotpEnableResponse> {
    const user = await this.usersService.findByIdWithSecurity(userId);
    if (!user || !user.totpSecretEnc) {
      throw new BadRequestException('Run 2FA setup first before enabling');
    }

    const keyring = this.getEncryptionKeyring();
    const { plaintext: secret, needsReencrypt } = decryptSecretVersioned(
      user.totpSecretEnc,
      keyring,
    );
    if (!verifyTotpCode(secret, code)) {
      throw new BadRequestException('Invalid 6-digit authenticator code');
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryHashes = recoveryCodes.map((c) => hashRecoveryCode(c));

    await this.usersService.updateSecurityFields(user._id, {
      totpEnabled: true,
      totpRecoveryCodeHashes: recoveryHashes,
      ...(needsReencrypt
        ? { totpSecretEnc: encryptSecretVersioned(secret, keyring) }
        : {}),
    });

    return { enabled: true, recoveryCodes };
  }

  async disableTotp(userId: string, code: string): Promise<{ enabled: false }> {
    const user = await this.usersService.findByIdWithSecurity(userId);
    if (!user || !user.totpEnabled || !user.totpSecretEnc) {
      return { enabled: false };
    }

    const valid = await this.verifyUserTotpOrRecovery(user, code);
    if (!valid) {
      throw new BadRequestException('Invalid authenticator or recovery code');
    }

    await this.usersService.updateSecurityFields(
      user._id,
      { totpEnabled: false, totpRecoveryCodeHashes: [] },
      { totpSecretEnc: 1 },
    );

    return { enabled: false };
  }

  private async verifyUserTotpOrRecovery(
    user: UserDocument,
    code: string,
  ): Promise<boolean> {
    if (!user.totpSecretEnc) return false;
    const keyring = this.getEncryptionKeyring();
    const { plaintext: secret, needsReencrypt } = decryptSecretVersioned(
      user.totpSecretEnc,
      keyring,
    );
    if (needsReencrypt) {
      void this.usersService
        .updateSecurityFields(user._id, {
          totpSecretEnc: encryptSecretVersioned(secret, keyring),
        })
        .catch(() => {});
    }
    if (verifyTotpCode(secret, code)) return true;

    const hashes = user.totpRecoveryCodeHashes ?? [];
    if (hashes.length === 0) return false;
    const candidateHash = hashRecoveryCode(code);
    const matchIdx = hashes.findIndex((h) => h === candidateHash);
    if (matchIdx === -1) return false;

    // Single-use recovery code: consume it immediately
    const remaining = hashes.filter((_, idx) => idx !== matchIdx);
    await this.usersService.updateSecurityFields(user._id, {
      totpRecoveryCodeHashes: remaining,
    });
    return true;
  }

  // --- Active Sessions Management ---
  async listActiveSessions(
    userId: string,
    currentRefreshToken?: string,
  ): Promise<ActiveSessionRecord[]> {
    const currentHash = currentRefreshToken ? this.hashToken(currentRefreshToken) : null;
    const sessions = await this.sessionModel
      .find({
        userId: new Types.ObjectId(userId),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean()
      .exec();

    return sessions.map((s) => ({
      id: s._id.toString(),
      deviceType: s.deviceType,
      userAgent: s.userAgent ?? 'Unknown browser',
      ipAddress: s.ipAddress ?? '—',
      createdAt: s.createdAt.toISOString(),
      lastUsedAt: s.lastUsedAt ? s.lastUsedAt.toISOString() : null,
      expiresAt: s.expiresAt.toISOString(),
      isCurrent: Boolean(currentHash && s.refreshTokenHash === currentHash),
    }));
  }

  async revokeSessionById(userId: string, sessionId: string): Promise<{ revoked: true }> {
    if (!Types.ObjectId.isValid(sessionId)) {
      throw new BadRequestException('Invalid session ID');
    }
    await this.sessionModel
      .updateOne(
        {
          _id: new Types.ObjectId(sessionId),
          userId: new Types.ObjectId(userId),
          revokedAt: null,
        },
        { $set: { revokedAt: new Date() } },
      )
      .exec();
    return { revoked: true };
  }

  async revokeOtherSessions(
    userId: string,
    currentRefreshToken?: string,
  ): Promise<{ revokedCount: number }> {
    const filter: Record<string, unknown> = {
      userId: new Types.ObjectId(userId),
      revokedAt: null,
    };
    if (currentRefreshToken) {
      filter.refreshTokenHash = { $ne: this.hashToken(currentRefreshToken) };
    }
    const res = await this.sessionModel
      .updateMany(filter, { $set: { revokedAt: new Date() } })
      .exec();
    return { revokedCount: res.modifiedCount };
  }

  private async issueSessionTokens(
    user: UserDocument,
    meta?: { userAgent?: string; ipAddress?: string },
    familyId?: string,
  ): Promise<AuthTokens> {
    const accessSecret = this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const accessExpiresIn = this.configService.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
      '15m',
    );
    const refreshSecret = this.configService.getOrThrow<string>(
      'JWT_REFRESH_SECRET',
    );
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );

    const basePayload = {
      sub: user._id.toString(),
      email: user.email,
      username: user.username,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...basePayload, type: 'access' } satisfies JwtPayload,
        {
          secret: accessSecret,
          expiresIn: accessExpiresIn as JwtSignOptions['expiresIn'],
        },
      ),
      this.jwtService.signAsync(
        { ...basePayload, type: 'refresh' } satisfies JwtPayload,
        {
          secret: refreshSecret,
          expiresIn: refreshExpiresIn as JwtSignOptions['expiresIn'],
        },
      ),
    ]);

    await this.sessionModel.create({
      userId: user._id,
      refreshTokenHash: this.hashToken(refreshToken),
      familyId: familyId ?? randomUUID(),
      deviceType: 'web',
      userAgent: meta?.userAgent,
      ipAddress: meta?.ipAddress,
      lastUsedAt: new Date(),
      expiresAt: new Date(Date.now() + SEVEN_DAYS_MS),
      revokedAt: null,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: accessExpiresIn,
    };
  }

  /**
   * Step-up re-authentication helper for high-risk actions (disabling 2FA,
   * creating/revoking PATs, changing email/password, account deletion, unlinking OAuth).
   */
  async verifyStepUp(
    userId: string,
    proof: { currentPassword?: string; totpCode?: string },
  ): Promise<void> {
    const user = await this.usersService.findByIdWithSecurity(userId);
    if (!user) throw new UnauthorizedException('Account not found');

    if (user.totpEnabled && user.totpSecretEnc) {
      if (!proof.totpCode?.trim()) {
        throw new UnauthorizedException('Step-up verification required: provide your 6-digit 2FA code');
      }
      const { plaintext: secret } = decryptSecretVersioned(
        user.totpSecretEnc,
        this.getEncryptionKeyring(),
      );
      if (!verifyTotpCode(secret, proof.totpCode.trim())) {
        throw new UnauthorizedException('Invalid 2FA verification code');
      }
      return;
    }

    if (user.passwordHash) {
      if (!proof.currentPassword) {
        throw new UnauthorizedException('Step-up verification required: provide your current password');
      }
      const { valid } = await verifyPassword(proof.currentPassword, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedException('Invalid current password');
      }
    }
  }

  async logoutAll(userId: string): Promise<{ revokedCount: number }> {
    const res = await this.sessionModel
      .updateMany(
        { userId: new Types.ObjectId(userId), revokedAt: null },
        { $set: { revokedAt: new Date() } },
      )
      .exec();
    return { revokedCount: res.modifiedCount ?? 0 };
  }

  async unlinkOAuthProviderWithStepUp(
    userId: string,
    provider: 'google' | 'github',
    proof: { currentPassword?: string; totpCode?: string },
  ) {
    await this.verifyStepUp(userId, proof);
    return this.usersService.unlinkOAuthProvider(userId, provider);
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
