import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const mockUsersService = {
    findByEmailOrUsername: vi.fn(),
    findByEmailWithPassword: vi.fn(),
    findById: vi.fn(),
    createUserWithPreferences: vi.fn(),
    markLastLogin: vi.fn(),
    toUserProfile: vi.fn(),
    updateSecurityFields: vi.fn(),
  };

  const mockJwtService = {
    signAsync: vi.fn(),
    verifyAsync: vi.fn(),
  };

  const mockConfigService = {
    getOrThrow: vi.fn((key: string) =>
      key === 'JWT_ACCESS_SECRET'
        ? 'access-secret-1234567890'
        : 'refresh-secret-1234567890',
    ),
    get: vi.fn((_key: string, defaultVal?: string) => defaultVal),
  };

  const mockSessionModel = {
    create: vi.fn(),
    findOne: vi.fn(),
    updateOne: vi.fn(),
    updateMany: vi.fn(),
  };

  let authService: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    authService = new AuthService(
      mockUsersService as never,
      mockJwtService as unknown as JwtService,
      mockConfigService as unknown as ConfigService,
      mockSessionModel as never,
    );
  });

  it('throws ConflictException when registering an existing email or username', async () => {
    mockUsersService.findByEmailOrUsername.mockResolvedValue({ _id: new Types.ObjectId() });

    await expect(
      authService.register({
        name: 'Test Dev',
        username: 'testdev',
        email: 'dev@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('registers a new user and issues tokens', async () => {
    const userId = new Types.ObjectId();
    const now = new Date();
    const userDoc = {
      _id: userId,
      name: 'Test Dev',
      username: 'testdev',
      email: 'dev@example.com',
      timezone: 'Asia/Manila',
      githubConnected: false,
      createdAt: now,
      updatedAt: now,
    };

    mockUsersService.findByEmailOrUsername.mockResolvedValue(null);
    mockUsersService.createUserWithPreferences.mockResolvedValue(userDoc);
    mockUsersService.toUserProfile.mockReturnValue({
      id: userId.toString(),
      name: userDoc.name,
      username: userDoc.username,
      email: userDoc.email,
      timezone: userDoc.timezone,
      githubConnected: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    mockJwtService.signAsync
      .mockResolvedValueOnce('access-token-value')
      .mockResolvedValueOnce('refresh-token-value');
    mockSessionModel.create.mockResolvedValue({});

    const result = await authService.register({
      name: 'Test Dev',
      username: 'testdev',
      email: 'dev@example.com',
      password: 'password123',
    });

    expect(result.user.email).toBe('dev@example.com');
    expect(result.tokens.accessToken).toBe('access-token-value');
    expect(result.tokens.refreshToken).toBe('refresh-token-value');
    expect(mockSessionModel.create).toHaveBeenCalledOnce();
  });

  it('rejects login with invalid password', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    mockUsersService.findByEmailWithPassword.mockResolvedValue({
      _id: new Types.ObjectId(),
      email: 'dev@example.com',
      username: 'testdev',
      passwordHash,
      isActive: true,
    });

    await expect(
      authService.login({
        email: 'dev@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('blocks login when account is temporarily locked out', async () => {
    mockUsersService.findByEmailWithPassword.mockResolvedValue({
      _id: new Types.ObjectId(),
      email: 'dev@example.com',
      username: 'testdev',
      passwordHash: 'scrypt$16384$8$1$aa$bb',
      isActive: true,
      lockoutUntil: new Date(Date.now() + 10 * 60_000),
    });

    await expect(
      authService.login({
        email: 'dev@example.com',
        password: 'any-password',
      }),
    ).rejects.toThrow(/temporarily locked/i);
  });

  it('revokes entire session family when an already-revoked refresh token is reused', async () => {
    const userId = new Types.ObjectId();
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: userId.toString(),
      email: 'dev@example.com',
      username: 'testdev',
      type: 'refresh',
    });
    mockSessionModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        userId,
        familyId: 'family-compromised-1',
        revokedAt: new Date(Date.now() - 60_000),
        expiresAt: new Date(Date.now() + 60_000),
      }),
    });
    mockSessionModel.updateMany.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ modifiedCount: 2 }),
    });

    await expect(authService.refresh('replayed-refresh-token')).rejects.toThrow(
      /reuse detected/i,
    );
    expect(mockSessionModel.updateMany).toHaveBeenCalledWith(
      { userId, familyId: 'family-compromised-1', revokedAt: null },
      expect.objectContaining({ $set: expect.objectContaining({ revokedAt: expect.any(Date) }) }),
    );
  });
});
