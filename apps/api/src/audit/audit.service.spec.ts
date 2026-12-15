import { Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditService } from './audit.service';

describe('AuditService (audit logs & idempotent webhook delivery IDs)', () => {
  const mockAuditModel = {
    create: vi.fn(),
    find: vi.fn(),
  };
  const mockDeliveryModel = {
    create: vi.fn(),
  };

  let service: AuditService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuditService(mockAuditModel as never, mockDeliveryModel as never);
  });

  it('records security audit events with userId and action', async () => {
    const userId = new Types.ObjectId().toString();
    mockAuditModel.create.mockResolvedValue({});

    await service.record({
      userId,
      action: 'auth.login',
      ipAddress: '127.0.0.1',
      metadata: { method: 'password' },
    });

    expect(mockAuditModel.create).toHaveBeenCalledOnce();
    expect(mockAuditModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'auth.login',
        ipAddress: '127.0.0.1',
        metadata: { method: 'password' },
      }),
    );
  });

  it('claims first webhook delivery and rejects duplicate delivery IDs (E11000)', async () => {
    mockDeliveryModel.create
      .mockResolvedValueOnce({ deliveryId: 'deliv-1' })
      .mockRejectedValueOnce({ code: 11000 });

    const first = await service.claimWebhookDelivery('deliv-1', 'github', 'push');
    const second = await service.claimWebhookDelivery('deliv-1', 'github', 'push');

    expect(first).toBe(true);
    expect(second).toBe(false);
  });
});
