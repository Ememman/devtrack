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
import { createHash } from 'crypto';
import { Model, Types } from 'mongoose';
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
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectModel(Session.name)
    private readonly sessionModel: Model<SessionDocument>,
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
    if (!user || !user.isActive) {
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
