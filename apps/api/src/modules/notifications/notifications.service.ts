import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  MarkAlertReadResponseDto,
  PriceDropAlertDto,
  PriceDropAlertListDto,
  UnreadAlertCountDto,
} from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

/** `BR-16`: in-app price-drop alerts for wishlisting buyers. */
@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(buyerId: string): Promise<PriceDropAlertListDto> {
    const [alerts, unreadCount] = await Promise.all([
      this.prisma.priceDropAlert.findMany({
        where: { buyerId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { listing: { select: { title: true } } },
      }),
      this.prisma.priceDropAlert.count({ where: { buyerId, status: 'UNREAD' } }),
    ]);

    return {
      items: alerts.map(
        (alert): PriceDropAlertDto => ({
          id: alert.id,
          listingId: alert.listingId,
          title: alert.listing.title,
          oldPrice: Number(alert.oldPrice),
          newPrice: Number(alert.newPrice),
          status: alert.status,
          createdAt: alert.createdAt.toISOString(),
          readAt: alert.readAt?.toISOString() ?? null,
        }),
      ),
      unreadCount,
    };
  }

  async countUnread(buyerId: string): Promise<UnreadAlertCountDto> {
    return {
      count: await this.prisma.priceDropAlert.count({ where: { buyerId, status: 'UNREAD' } }),
    };
  }

  async markRead(buyerId: string, alertId: string): Promise<MarkAlertReadResponseDto> {
    const alert = await this.prisma.priceDropAlert.findUnique({ where: { id: alertId } });
    if (!alert) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Alert was not found.' });
    }
    if (alert.buyerId !== buyerId) {
      throw new ForbiddenException({
        code: 'ALERT_NOT_OWNED',
        message: 'This alert belongs to another buyer.',
      });
    }
    if (alert.status === 'READ' && alert.readAt) {
      return { id: alert.id, status: 'READ', readAt: alert.readAt.toISOString() };
    }

    const updated = await this.prisma.priceDropAlert.update({
      where: { id: alertId },
      data: { status: 'READ', readAt: new Date() },
    });
    return {
      id: updated.id,
      status: updated.status,
      readAt: updated.readAt!.toISOString(),
    };
  }
}
