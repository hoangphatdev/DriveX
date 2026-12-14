import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CHAT_RULES, type ChatMessageDto, type ChatThreadDto } from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/request';

type ThreadRow = {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  status: ChatThreadDto['status'];
  lastMessageAt: Date | null;
  createdAt: Date;
  listing?: { status: string };
  _count?: { messages: number };
};

/** `BR-21`: listing-scoped threads, participant-only access, closed on Sold. */
@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async createThread(user: AuthenticatedUser, listingId: string): Promise<ChatThreadDto> {
    const listing = await this.prisma.carListing.findUnique({
      where: { id: listingId },
      select: { id: true, sellerId: true, status: true },
    });
    if (!listing) throw new NotFoundException({ code: 'LISTING_NOT_FOUND', message: 'Listing was not found.' });
    if (listing.sellerId === user.sub) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'You cannot chat on your own listing as a buyer.' });
    }

    const existing = await this.prisma.chatThread.findUnique({
      where: {
        buyerId_sellerId_listingId: {
          buyerId: user.sub,
          sellerId: listing.sellerId,
          listingId,
        },
      },
    });
    if (existing) return this.toThreadDto(existing, 0);

    const created = await this.prisma.chatThread.create({
      data: {
        buyerId: user.sub,
        sellerId: listing.sellerId,
        listingId,
        status: listing.status === 'SOLD' ? 'CLOSED' : 'ACTIVE',
      },
    });
    return this.toThreadDto(created, 0);
  }

  async listThreads(user: AuthenticatedUser): Promise<ChatThreadDto[]> {
    const rows = await this.prisma.chatThread.findMany({
      where: { OR: [{ buyerId: user.sub }, { sellerId: user.sub }] },
      orderBy: [{ lastMessageAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
      take: 50,
      include: { listing: { select: { status: true } } },
    });
    const result: ChatThreadDto[] = [];
    for (const row of rows) {
      const live = await this.closeIfSold(row as ThreadRow);
      const unread = await this.prisma.chatMessage.count({
        where: { threadId: live.id, senderId: { not: user.sub }, readAt: null },
      });
      result.push(this.toThreadDto(live, unread));
    }
    return result;
  }

  async listMessages(
    user: AuthenticatedUser,
    threadId: string,
    page: number,
    limit: number,
  ): Promise<{ messages: ChatMessageDto[]; total: number }> {
    const thread = await this.assertParticipant(user, threadId);
    await this.closeIfSold(thread);
    const [rows, total] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where: { threadId },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.chatMessage.count({ where: { threadId } }),
    ]);
    return { messages: rows.map((row) => this.toMessageDto(row)), total };
  }

  /** Persist-first send used by the gateway (`NFR-12`). */
  async sendMessage(user: AuthenticatedUser, threadId: string, rawBody: string): Promise<ChatMessageDto> {
    const body = rawBody.trim();
    if (!body || body.length > CHAT_RULES.MAX_BODY_LENGTH) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Message must be 1–1000 characters.' });
    }
    const thread = await this.assertParticipant(user, threadId);
    const live = await this.closeIfSold(thread);
    if (live.status === 'CLOSED') {
      throw new ConflictException({ code: 'THREAD_CLOSED', message: 'This conversation is closed.' });
    }
    const created = await this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: { threadId, senderId: user.sub, body },
      });
      await tx.chatThread.update({
        where: { id: threadId },
        data: { lastMessageAt: message.createdAt },
      });
      return message;
    });
    return this.toMessageDto(created);
  }

  async markRead(user: AuthenticatedUser, threadId: string): Promise<void> {
    await this.assertParticipant(user, threadId);
    await this.prisma.chatMessage.updateMany({
      where: { threadId, senderId: { not: user.sub }, readAt: null },
      data: { readAt: new Date() },
    });
  }

  async assertParticipant(user: AuthenticatedUser, threadId: string): Promise<ThreadRow> {
    const thread = await this.prisma.chatThread.findUnique({
      where: { id: threadId },
      include: { listing: { select: { status: true } } },
    });
    if (!thread) throw new NotFoundException({ code: 'THREAD_NOT_FOUND', message: 'Thread was not found.' });
    if (user.role === 'ADMIN') return thread as ThreadRow;
    if (thread.buyerId !== user.sub && thread.sellerId !== user.sub) {
      throw new ForbiddenException({ code: 'FORBIDDEN_PARTICIPANT', message: 'You are not a participant of this thread.' });
    }
    return thread as ThreadRow;
  }

  private async closeIfSold(thread: ThreadRow): Promise<ThreadRow> {
    if (thread.status === 'CLOSED') return thread;
    const listingStatus =
      thread.listing?.status ??
      (await this.prisma.carListing.findUnique({ where: { id: thread.listingId }, select: { status: true } }))?.status;
    if (listingStatus !== 'SOLD') return thread;
    return this.prisma.chatThread.update({
      where: { id: thread.id },
      data: { status: 'CLOSED' },
      include: { listing: { select: { status: true } } },
    }) as Promise<ThreadRow>;
  }

  private toThreadDto(
    row: { id: string; listingId: string; buyerId: string; sellerId: string; status: ChatThreadDto['status']; lastMessageAt: Date | null; createdAt: Date },
    unreadCount: number,
  ): ChatThreadDto {
    return {
      id: row.id,
      listingId: row.listingId,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      status: row.status,
      lastMessageAt: row.lastMessageAt?.toISOString() ?? null,
      unreadCount,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toMessageDto(row: {
    id: string;
    threadId: string;
    senderId: string;
    body: string;
    readAt: Date | null;
    createdAt: Date;
  }): ChatMessageDto {
    return {
      id: row.id,
      threadId: row.threadId,
      senderId: row.senderId,
      body: row.body,
      readAt: row.readAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
