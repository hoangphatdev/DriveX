import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import type { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/request';
import { ChatService } from './chat.service';

const BUYER = '11111111-1111-4111-8111-111111111111';
const SELLER = '22222222-2222-4222-8222-222222222222';
const LISTING = '33333333-3333-4333-8333-333333333333';
const THREAD = '44444444-4444-4444-8444-444444444444';

const buyer: AuthenticatedUser = { sub: BUYER, role: 'BUYER', email: 'b@test.vn' } as AuthenticatedUser;
const outsider: AuthenticatedUser = { sub: '99999999-9999-4999-8999-999999999999', role: 'BUYER', email: 'x@test.vn' } as AuthenticatedUser;

function thread(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: THREAD,
    listingId: LISTING,
    buyerId: BUYER,
    sellerId: SELLER,
    status: 'ACTIVE',
    lastMessageAt: null,
    createdAt: new Date(),
    listing: { status: 'AVAILABLE' },
    ...overrides,
  };
}

function mockPrisma(options: { thread?: Record<string, unknown> | null; listingStatus?: string } = {}): PrismaService {
  const tx = {
    chatMessage: {
      create: jest.fn().mockResolvedValue({
        id: 'msg-1',
        threadId: THREAD,
        senderId: BUYER,
        body: 'hello',
        readAt: null,
        createdAt: new Date(),
      }),
    },
    chatThread: { update: jest.fn().mockResolvedValue(thread()) },
  };
  return {
    chatThread: {
      findUnique: jest.fn().mockResolvedValue(options.thread === undefined ? thread({ listing: { status: options.listingStatus ?? 'AVAILABLE' } }) : options.thread),
      update: jest.fn().mockResolvedValue(thread({ status: 'CLOSED' })),
    },
    carListing: { findUnique: jest.fn().mockResolvedValue({ status: options.listingStatus ?? 'AVAILABLE' }) },
    $transaction: jest.fn(async (cb: (client: typeof tx) => unknown) => cb(tx)),
  } as unknown as PrismaService;
}

describe('ChatService (BR-21)', () => {
  it('rejects an empty message', async () => {
    const service = new ChatService(mockPrisma());
    await expect(service.sendMessage(buyer, THREAD, '   ')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a non-participant', async () => {
    const service = new ChatService(mockPrisma());
    await expect(service.sendMessage(outsider, THREAD, 'hello')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects sending on a thread whose listing is Sold (closed)', async () => {
    const service = new ChatService(mockPrisma({ listingStatus: 'SOLD' }));
    await expect(service.sendMessage(buyer, THREAD, 'hello')).rejects.toBeInstanceOf(ConflictException);
  });

  it('persists a participant message', async () => {
    const service = new ChatService(mockPrisma());
    const message = await service.sendMessage(buyer, THREAD, 'hello');
    expect(message.body).toBe('hello');
    expect(message.senderId).toBe(BUYER);
  });
});
