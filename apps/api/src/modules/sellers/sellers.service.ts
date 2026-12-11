import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ListingCardDto, StorefrontDto } from '@drivex/shared';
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

const SELLER_ROLES = ['INDIVIDUAL_SELLER', 'DEALER'] as const;
const PUBLIC_STATUSES = ['AVAILABLE', 'RESERVED'] as const;

@Injectable()
export class SellersService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async getStorefront(sellerId: string): Promise<StorefrontDto> {
    const seller = await this.assertActiveSeller(sellerId);

    const activeListingCount = await this.prisma.carListing.count({
      where: { sellerId, status: { in: [...PUBLIC_STATUSES] } },
    });

    return {
      id: seller.id,
      name: seller.sellerProfile?.showroomName ?? seller.fullName,
      sellerType: seller.sellerProfile?.sellerType ?? 'INDIVIDUAL',
      showroomName: seller.sellerProfile?.showroomName ?? null,
      showroomAddress: seller.sellerProfile?.showroomAddress ?? null,
      province: seller.province,
      phone: seller.phone,
      bio: seller.sellerProfile?.bio ?? null,
      activeListingCount,
    };
  }

  async getPublicListings(
    sellerId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ListingCardDto>> {
    await this.assertActiveSeller(sellerId);

    const where: Prisma.CarListingWhereInput = {
      sellerId,
      status: { in: [...PUBLIC_STATUSES] },
    };

    const [total, listings] = await this.prisma.$transaction([
      this.prisma.carListing.count({ where }),
      this.prisma.carListing.findMany({
        where,
        include: LISTING_CARD_INCLUDE,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return paginate(
      listings.map((listing) => toListingCard(listing, this.storage)),
      total,
      page,
      limit,
    );
  }

  private async assertActiveSeller(sellerId: string) {
    const seller = await this.prisma.user.findFirst({
      where: {
        id: sellerId,
        isActive: true,
        role: { in: [...SELLER_ROLES] },
        sellerProfile: { isNot: null },
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        province: { select: { id: true, name: true } },
        sellerProfile: {
          select: {
            sellerType: true,
            showroomName: true,
            showroomAddress: true,
            bio: true,
          },
        },
      },
    });

    if (!seller) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Seller storefront was not found.',
      });
    }

    return seller;
  }
}
