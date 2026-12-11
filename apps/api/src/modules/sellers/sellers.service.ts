import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ListingCardDto, StorefrontDto } from '@drivex/shared';
import { PaginatedResult, paginate } from '../../common/http/paginated';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../common/storage/storage.interface';

const SELLER_ROLES = ['INDIVIDUAL_SELLER', 'DEALER'] as const;
const PUBLIC_STATUSES = ['AVAILABLE', 'RESERVED'] as const;

const CARD_INCLUDE = {
  make: { select: { id: true, name: true } },
  model: { select: { id: true, name: true } },
  bodyType: { select: { id: true, name: true } },
  province: { select: { id: true, name: true } },
  seller: {
    select: {
      id: true,
      fullName: true,
      sellerProfile: { select: { showroomName: true, sellerType: true } },
    },
  },
  images: {
    orderBy: { sortOrder: 'asc' },
    select: {
      isPrimary: true,
      media: { select: { storageKey: true } },
    },
  },
} satisfies Prisma.CarListingInclude;

type ListingWithCardRelations = Prisma.CarListingGetPayload<{ include: typeof CARD_INCLUDE }>;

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
        include: CARD_INCLUDE,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return paginate(
      listings.map((listing) => this.toCard(listing)),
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

  private toCard(listing: ListingWithCardRelations): ListingCardDto {
    const primary =
      listing.images.find((image) => image.isPrimary) ?? listing.images[0] ?? null;

    return {
      id: listing.id,
      title: listing.title,
      status: listing.status as ListingCardDto['status'],
      askingPrice: Number(listing.askingPrice),
      manufacturingYear: listing.manufacturingYear,
      mileageOdo: listing.mileageOdo,
      transmission: listing.transmission,
      fuelType: listing.fuelType,
      make: listing.make,
      model: listing.model,
      bodyType: listing.bodyType,
      province: listing.province,
      primaryImageUrl: primary ? this.storage.getUrl(primary.media.storageKey) : null,
      photoCount: listing.images.length,
      seller: {
        id: listing.seller.id,
        name:
          listing.seller.sellerProfile?.showroomName ?? listing.seller.fullName,
        sellerType: listing.seller.sellerProfile?.sellerType ?? 'INDIVIDUAL',
      },
      publishedAt: listing.publishedAt?.toISOString() ?? null,
    };
  }
}
