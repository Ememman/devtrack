import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { PasskeyService } from './passkey.service';

describe('PasskeyService authorization isolation & step-up enforcement', () => {
  const userAId = new Types.ObjectId();
  const userBId = new Types.ObjectId();
  const passkeyBId = new Types.ObjectId();

  it('prevents User A from deleting User B passkey (IDOR protection) and enforces verifyStepUp', async () => {
    const deleteOne = vi.fn((filter: { _id: Types.ObjectId; userId: Types.ObjectId }) => ({
      exec: async () => ({
        deletedCount:
          filter._id.equals(passkeyBId) && filter.userId.equals(userBId) ? 1 : 0,
      }),
    }));

    const verifyStepUp = vi.fn().mockResolvedValue(undefined);
    const service = new PasskeyService(
      { deleteOne } as never,
      {} as never,
      { verifyStepUp } as never,
      { get: vi.fn(() => 'http://localhost:3000') } as never,
    );

    // User A attempts to delete User B's passkey -> 404 NotFoundException
    await expect(
      service.removePasskey(userAId.toString(), passkeyBId.toString(), {
        currentPassword: 'pw',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(verifyStepUp).toHaveBeenCalledTimes(1);

    // Step-up failure blocks deletion even for owner
    verifyStepUp.mockRejectedValueOnce(new UnauthorizedException('Step-up required'));
    await expect(
      service.removePasskey(userBId.toString(), passkeyBId.toString(), {}),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    // Owner with valid step-up succeeds
    const ok = await service.removePasskey(userBId.toString(), passkeyBId.toString(), {
      currentPassword: 'pw',
    });
    expect(ok).toEqual({ deleted: true });
  });
});
