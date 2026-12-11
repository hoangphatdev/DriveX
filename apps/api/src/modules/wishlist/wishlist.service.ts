import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { WishlistItemDto, WishlistToggleDto } from '@drivex/shared';
import { PaginatedResult, paginate } from '../../common/http/paginated';
import {
  LISTING_CARD_INCLUDE,
  toListingCard,
} from '../../common/listing/listing-card';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../common/storage/storage.interface';

const WISHLISTABLE_STATUSES = new Set(['AVAILABLE', 'RESERVED']);

@Injectable()
export class WishlistService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  /** `GET /wishlist` — saved listings keep their current status including `SOLD` (`BR-11`). */
  async list(
    buyerId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<WishlistItemDto>> {
    const where = { buyerId };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.wishlist.count({ where }),
      this.prisma.wishlist.findMany({
        where,
        include: {
          listing: {
            include: LISTING_CARD_INCLUDE,
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return paginate(
      items.map((item) => {
        const card = toListingCard(item.listing, this.storage);
        return {
          ...card,
          status: item.listing.status,
          savedAt: item.createdAt.toISOString(),
        };
      }),
      total,
      page,
      limit,
    );
  }

  /** `POST /wishlist` — only `AVAILABLE`/`RESERVED`; idempotent `200` on duplicate (`BR-11`). */
  async add(buyerId: string, listingId: string): Promise<WishlistToggleDto> {
    const listing = await this.prisma.carListing.findUnique({
      where: { id: listingId },
      select: { id: true, status: true },
    });

    if (!listing) {
      throw new NotFoundException({
        code: 'LISTING_NOT_FOUND',
        message: 'Listing was not found.',
      });
    }

    if (!WISHLISTABLE_STATUSES.has(listing.status)) {
      throw new ConflictException({
        code: 'INVALID_LISTING_STATE',
        message: 'Only available or reserved listings can be added to your wishlist.',
      });
    }

    await this.prisma.wishlist.upsert({
      where: {
        buyerId_listingId: {
          buyerId,
          listingId,
        },
      },
      create: {
        buyerId,
        listingId,
      },
      update: {},
    });

    return { listingId, isWishlisted: true };
  }

  /** `DELETE /wishlist/:listingId` — idempotent removal. */
  async remove(buyerId: string, listingId: string): Promise<WishlistToggleDto> {
    await this.prisma.wishlist.deleteMany({
      where: { buyerId, listingId },
    });

    return { listingId, isWishlisted: false };
  }
}
