import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import type { AuthResponse, AuthTokens, UserProfile } from '@devtrack/shared-types';
import { DEFAULT_TIMEZONE } from '@devtrack/shared-utils';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { Model, Types } from 'mongoose';
import { encryptSecret } from '../common/crypto.util';
import { GitHubAccount, GitHubAccountDocument } from '../schemas/github.schemas';
import { Session, SessionDocument } from '../schemas/session.schema';
import { UserDocument } from '../schemas/user.schema';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const BCRYPT_SALT_ROUNDS = 12;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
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

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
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

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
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
    const existingSession = await this.sessionModel
      .findOne({
        userId: new Types.ObjectId(payload.sub),
        refreshTokenHash: tokenHash,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      })
      .exec();

    if (!existingSession) {
      throw new UnauthorizedException('Session has been revoked or expired');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or no longer exists');
    }

    // Rotate refresh token: revoke the old session and create a fresh one
    existingSession.revokedAt = new Date();
    await existingSession.save();

    const tokens = await this.issueSessionTokens(user, meta);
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
      name?: string;
      picture?: string;
    };

    const user = await this.usersService.findOrCreateOAuthUser({
      provider: 'google',
      providerId: profile.id,
      email: profile.email,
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
      const encKey =
        this.configService.get<string>('ENCRYPTION_KEY') ??
        this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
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
            encryptedAccessToken: encryptSecret(tokenData.access_token, encKey),
            isActive: true,
          },
        },
        { upsert: true },
      );
    }

    const tokens = await this.issueSessionTokens(user, meta);
    return { user: this.usersService.toUserProfile(user), tokens };
  }

  private async issueSessionTokens(
    user: UserDocument,
    meta?: { userAgent?: string; ipAddress?: string },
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
      deviceType: 'web',
      userAgent: meta?.userAgent,
      ipAddress: meta?.ipAddress,
      expiresAt: new Date(Date.now() + SEVEN_DAYS_MS),
      revokedAt: null,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: accessExpiresIn,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
