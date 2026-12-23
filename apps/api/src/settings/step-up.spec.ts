import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { SettingsController } from './settings.controller';

describe('SEC-01: Step-up re-authentication (Account Deletion, API Keys, Export & OAuth-only)', () => {
  const userId = new Types.ObjectId();

  function buildSettingsController(verifyStepUpImpl = vi.fn().mockRejectedValue(new UnauthorizedException('Step-up required'))) {
    const emptyChain = {
      sort: () => emptyChain,
      limit: () => emptyChain,
      select: () => emptyChain,
      lean: () => ({ exec: async () => [] }),
    };
    const stubModel = {
      modelName: 'Stub',
      schema: { path: () => undefined },
      find: vi.fn(() => emptyChain),
      findById: vi.fn(() => ({ lean: () => ({ exec: async () => ({ _id: userId, email: 'a@b.com' }) }) })),
      findOne: vi.fn(() => ({ lean: () => ({ exec: async () => null }) })),
      create: vi.fn(async (doc: Record<string, unknown>) => ({
        _id: new Types.ObjectId(),
        ...doc,
        createdAt: new Date(),
      })),
      updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
      deleteMany: vi.fn(() => ({ exec: async () => ({ deletedCount: 0 }) })),
      deleteOne: vi.fn(() => ({ exec: async () => ({ deletedCount: 1 }) })),
    };

    const connection = { models: { User: stubModel } } as any;
    const auditService = { record: vi.fn().mockResolvedValue(undefined) } as any;
    const dataLifecycleService = {
      compactUserSegments: vi.fn(),
      invalidateAllRollupsForUser: vi.fn(),
    } as any;
    const authService = { verifyStepUp: verifyStepUpImpl } as any;

    const controller = new SettingsController(
      connection,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      stubModel as any,
      auditService,
      dataLifecycleService,
      authService,
    );

    return { controller, authService };
  }

  it('requires step-up verification on DELETE /settings/account', async () => {
    const { controller, authService } = buildSettingsController();
    const res = { clearCookie: vi.fn() } as any;
    const req = { headers: {}, query: {} } as any;

    await expect(
      controller.deleteAccount({ userId: userId.toString() } as any, { confirmation: 'DELETE' }, req, res),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(authService.verifyStepUp).toHaveBeenCalledTimes(1);
  });

  it('requires step-up verification on POST /settings/api-keys and DELETE /settings/api-keys/:id', async () => {
    const { controller, authService } = buildSettingsController();
    const req = { headers: {}, query: {} } as any;

    await expect(
      controller.createApiKey({ userId: userId.toString() } as any, { name: 'CI Key' }, req),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    await expect(
      controller.revokeApiKey({ userId: userId.toString() } as any, new Types.ObjectId().toString(), req),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(authService.verifyStepUp).toHaveBeenCalledTimes(2);
  });

  it('requires step-up via headers on GET /settings/export and rejects credentials in URL query params', async () => {
    const verifyStepUp = vi.fn().mockResolvedValue(undefined);
    const { controller } = buildSettingsController(verifyStepUp);

    // Rejects credentials in URL query parameters
    await expect(
      controller.exportData(
        { userId: userId.toString() } as any,
        { headers: {}, query: { password: 'leaked-in-url' } } as any,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    // Accepts credentials via X-Step-Up-Password header
    const exported = await controller.exportData(
      { userId: userId.toString() } as any,
      { headers: { 'x-step-up-password': 'my-password' }, query: {} } as any,
    );
    expect(exported.exportSchemaVersion).toBe('1.1');
    expect(verifyStepUp).toHaveBeenCalledWith(userId.toString(), {
      currentPassword: 'my-password',
      totpCode: undefined,
    });
  });

  it('AuthService.verifyStepUp supports OAuth-only accounts by enforcing recent login (15 min) and rejecting stale sessions', async () => {
    const staleUser = {
      _id: userId,
      totpEnabled: false,
      passwordHash: undefined,
      authProviders: ['github'],
      lastLoginAt: new Date(Date.now() - 30 * 60_000), // 30 mins ago -> stale
    };
    const freshUser = {
      ...staleUser,
      lastLoginAt: new Date(Date.now() - 2 * 60_000), // 2 mins ago -> fresh
    };

    const usersService = {
      findByIdWithSecurity: vi.fn(),
    };
    const authService = new AuthService(
      usersService as never,
      {} as never,
      { get: vi.fn() } as never,
      {} as never,
      {} as never,
    );

    usersService.findByIdWithSecurity.mockResolvedValueOnce(staleUser);
    await expect(authService.verifyStepUp(userId.toString(), {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    usersService.findByIdWithSecurity.mockResolvedValueOnce(freshUser);
    await expect(authService.verifyStepUp(userId.toString(), {})).resolves.toBeUndefined();
  });
});
