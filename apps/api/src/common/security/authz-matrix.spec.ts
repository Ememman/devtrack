import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { PatRateLimiter, validatePatAccess } from '../../auth/pat-scope.util';
import { DesktopTrackingService } from '../../desktop-tracking/desktop-tracking.service';
import { enforceServerPrivacy, MAX_WINDOW_TITLE_LEN } from '../../desktop-tracking/server-privacy.util';
import { UsersService } from '../../users/users.service';
import { sanitizeMongoObject } from './mongo-sanitize.middleware';

describe('Security Matrix: Cross-User Authorization (IDOR prevention)', () => {
  const userA = new Types.ObjectId().toString();
  const userBSegmentId = new Types.ObjectId().toString();
  const userBDeviceId = new Types.ObjectId().toString();

  it('prevents User A from updating, splitting, merging, or deleting User B segments', async () => {
    // DB query scoped to { _id, userId: userA } returns null for User B's document
    const segmentModel = {
      findOne: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
      find: vi.fn().mockReturnValue({
        sort: () => ({ lean: () => ({ exec: async () => [] }) }),
      }),
      findOneAndDelete: vi.fn().mockReturnValue({ lean: () => ({ exec: async () => null }) }),
    };
    const noop = {};
    const service = new DesktopTrackingService(
      noop as never,
      noop as never,
      segmentModel as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
    );

    await expect(service.updateSegment(userA, userBSegmentId, { appName: 'Hacked' })).rejects.toThrow(
      /not found/i,
    );
    await expect(
      service.splitSegment(userA, userBSegmentId, '2026-12-15T08:30:00.000Z'),
    ).rejects.toThrow(/not found/i);
    await expect(
      service.mergeSegments(userA, [userBSegmentId, new Types.ObjectId().toString()]),
    ).rejects.toThrow(/not find/i);
    await expect(service.deleteSegment(userA, userBSegmentId)).rejects.toThrow(/not found/i);

    // Confirm every query explicitly scoped by userId = ObjectId(userA)
    expect(segmentModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ userId: new Types.ObjectId(userA) }),
    );
    expect(segmentModel.findOneAndDelete).toHaveBeenCalledWith(
      expect.objectContaining({ userId: new Types.ObjectId(userA) }),
    );
  });

  it('scopes desktop device revocation strictly to the authenticated userId', async () => {
    const deviceModel = {
      findOneAndUpdate: vi.fn().mockResolvedValue(null),
    };
    const noop = {};
    const service = new DesktopTrackingService(
      deviceModel as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
      noop as never,
    );

    await expect(service.revokeDevice(userA, userBDeviceId)).rejects.toThrow(/not found/i);
    expect(deviceModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: new Types.ObjectId(userBDeviceId),
        userId: new Types.ObjectId(userA),
      }),
      expect.anything(),
      expect.anything(),
    );
  });
});

describe('Security: OAuth unverified-email takeover & last-login-method unlink protection', () => {
  it('blocks linking an unverified OAuth email to an existing account', async () => {
    const userModel = {
      findOne: vi
        .fn()
        // First lookup by providerId -> null
        .mockReturnValueOnce({ exec: async () => null })
        // Second lookup by email -> existing local victim account
        .mockReturnValueOnce({
          exec: async () => ({
            _id: new Types.ObjectId(),
            email: 'victim@example.com',
            authProviders: ['local'],
          }),
        }),
    };
    const service = new UsersService(userModel as never, {} as never);

    await expect(
      service.findOrCreateOAuthUser({
        provider: 'google',
        providerId: 'attacker-google-id',
        email: 'victim@example.com',
        emailVerifiedByProvider: false,
        name: 'Attacker',
        preferredUsername: 'attacker',
      }),
    ).rejects.toThrow(/unverified email/i);
  });

  it('blocks unlinking the user last remaining sign-in method', async () => {
    const userModel = {
      findById: vi.fn().mockReturnValue({
        select: () => ({
          exec: async () => ({
            _id: new Types.ObjectId(),
            passwordHash: undefined,
            authProviders: ['google'],
            googleId: 'g-123',
            save: vi.fn(),
          }),
        }),
      }),
    };
    const service = new UsersService(userModel as never, {} as never);

    await expect(service.unlinkOAuthProvider(new Types.ObjectId().toString(), 'google')).rejects.toThrow(
      /last remaining sign-in method/i,
    );
  });
});

describe('Security: PAT scopes, expiry, per-key rate limits, Mongo sanitization & server privacy', () => {
  it('enforces PAT least-privilege scopes, expiry, revocation, and per-key rate limits', () => {
    expect(
      validatePatAccess({ scopes: ['read:stats'], revokedAt: null, expiresAt: null }, 'read:stats'),
    ).toEqual({ allowed: true });

    expect(
      validatePatAccess({ scopes: ['read:stats'], revokedAt: null, expiresAt: null }, 'write:journal')
        .allowed,
    ).toBe(false);

    expect(
      validatePatAccess(
        { scopes: ['read:stats'], revokedAt: null, expiresAt: new Date(Date.now() - 1000) },
        'read:stats',
      ).allowed,
    ).toBe(false);

    const limiter = new PatRateLimiter(2, 60_000);
    expect(limiter.consume('pat-1', 1000).allowed).toBe(true);
    expect(limiter.consume('pat-1', 1001).allowed).toBe(true);
    expect(limiter.consume('pat-1', 1002).allowed).toBe(false);
    expect(limiter.consume('pat-1', 62_000).allowed).toBe(true);
  });

  it('strips MongoDB operator keys ($gt, $where) and prototype pollution keys recursively', () => {
    const dirty = {
      email: 'dev@example.com',
      password: { $ne: '' },
      nested: [{ $gt: 0, ok: 1 }],
      __proto__: { admin: true },
    };
    const clean = sanitizeMongoObject(dirty);
    expect(clean).toEqual({
      email: 'dev@example.com',
      password: {},
      nested: [{ ok: 1 }],
    });
  });

  it('enforces server-side privacy filtering on untrusted client segments', () => {
    expect(
      enforceServerPrivacy({ appName: 'Bitwarden', executableName: 'bitwarden.exe' }).blocked,
    ).toBe(true);
    expect(
      enforceServerPrivacy({
        appName: 'Chrome',
        windowTitle: 'Online Banking — Account Login',
      }).blocked,
    ).toBe(true);

    const discord = enforceServerPrivacy({
      appName: 'Discord',
      executableName: 'discord.exe',
      windowTitle: 'DM with Alice — secret',
    });
    expect(discord.blocked).toBe(false);
    expect(discord.windowTitle).toBeUndefined();

    const longWithToken = enforceServerPrivacy({
      appName: 'VS Code',
      windowTitle: `app.ts?token=supersecret123 ${'x'.repeat(300)}`,
    });
    expect(longWithToken.windowTitle).toContain('[REDACTED]');
    expect(longWithToken.windowTitle).not.toContain('supersecret123');
    expect((longWithToken.windowTitle ?? '').length).toBeLessThanOrEqual(MAX_WINDOW_TITLE_LEN);
  });
});
