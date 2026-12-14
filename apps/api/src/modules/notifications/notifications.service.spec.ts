import { ForbiddenException } from '@nestjs/common';
import type { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from './notifications.service';

const BUYER = '11111111-1111-4111-8111-111111111111';
const ALERT = '22222222-2222-4222-8222-222222222222';
const LISTING = '33333333-3333-4333-8333-333333333333';

function alert(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: ALERT,
    buyerId: BUYER,
    listingId: LISTING,
    oldPrice: 765_000_000n,
    newPrice: 735_000_000n,
    status: 'UNREAD',
    createdAt: new Date('2026-12-14T10:00:00Z'),
    readAt: null,
    listing: { title: '2019 Toyota Camry 2.0' },
    ...overrides,
  };
}

function mockPrisma(options: {
  alerts?: Record<string, unknown>[];
  unread?: number;
  findUnique?: Record<string, unknown> | null;
  updated?: Record<string, unknown>;
}): PrismaService {
  return {
    priceDropAlert: {
      findMany: jest.fn().mockResolvedValue(options.alerts ?? []),
      count: jest.fn().mockResolvedValue(options.unread ?? 0),
      findUnique: jest.fn().mockResolvedValue(options.findUnique ?? null),
      update: jest.fn().mockResolvedValue(options.updated ?? alert({ status: 'READ' })),
    },
  } as unknown as PrismaService;
}

describe('NotificationsService (BR-16)', () => {
  it('maps alerts with integer VND and unread count', async () => {
    const service = new NotificationsService(
      mockPrisma({ alerts: [alert()], unread: 1 }),
    );

    const result = await service.list(BUYER);

    expect(result.unreadCount).toBe(1);
    expect(result.items[0]).toMatchObject({
      oldPrice: 765_000_000,
      newPrice: 735_000_000,
      title: '2019 Toyota Camry 2.0',
      status: 'UNREAD',
    });
  });

  it('marks an alert as read', async () => {
    const service = new NotificationsService(
      mockPrisma({
        findUnique: alert(),
        updated: alert({ status: 'READ', readAt: new Date('2026-12-14T10:05:00Z') }),
      }),
    );

    const result = await service.markRead(BUYER, ALERT);

    expect(result.status).toBe('READ');
    expect(result.readAt).toBe('2026-12-14T10:05:00.000Z');
  });

  it('rejects reading another buyer\'s alert', async () => {
    const service = new NotificationsService(
      mockPrisma({ findUnique: alert({ buyerId: 'other-buyer' }) }),
    );

    await expect(service.markRead(BUYER, ALERT)).rejects.toMatchObject({
      response: { code: 'ALERT_NOT_OWNED' },
    });
    expect(ForbiddenException).toBeDefined();
  });

  it('is idempotent when the alert was already read', async () => {
    const readAt = new Date('2026-12-14T10:05:00Z');
    const service = new NotificationsService(
      mockPrisma({ findUnique: alert({ status: 'READ', readAt }) }),
    );

    const result = await service.markRead(BUYER, ALERT);

    expect(result.readAt).toBe(readAt.toISOString());
  });
});
