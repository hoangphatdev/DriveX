import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { KycStatusDto, ListingCardDto, ListingFunnelMetricsDto, StorefrontDto } from '@drivex/shared';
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

  /** `BR-22`: own KYC state. */
  async getOwnKyc(userId: string): Promise<KycStatusDto> {
    const profile = await this.prisma.sellerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Seller profile was not found.' });
    return this.toKycDto(profile);
  }

  /** `BR-22`: (re)submit from NOT_SUBMITTED/REJECTED; PENDING is returned as-is. */
  async submitKyc(userId: string): Promise<KycStatusDto> {
    const profile = await this.prisma.sellerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Seller profile was not found.' });
    if (profile.kycStatus === 'VERIFIED') {
      throw new ConflictException({ code: 'INVALID_KYC_STATE', message: 'Dealer is already verified.' });
    }
    if (profile.kycStatus === 'PENDING') return this.toKycDto(profile);
    const updated = await this.prisma.sellerProfile.update({
      where: { userId },
      data: {
        kycStatus: 'PENDING',
        kycSubmittedAt: new Date(),
        kycDecidedBy: null,
        kycDecidedAt: null,
        kycDecisionReason: null,
      },
    });
    return this.toKycDto(updated);
  }

  /** `#65` (delivered in v2.0): view → booking → deposit funnel for an owned listing. */
  async getListingMetrics(userId: string, listingId: string): Promise<ListingFunnelMetricsDto> {
    const listing = await this.prisma.carListing.findUnique({
      where: { id: listingId },
      select: { id: true, sellerId: true },
    });
    if (!listing || listing.sellerId !== userId) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Listing was not found.' });
    }
    const [views, bookings, held, released, refunded] = await Promise.all([
      this.prisma.listingView.count({ where: { listingId } }),
      this.prisma.testDriveAppointment.count({ where: { listingId } }),
      this.prisma.escrowDeposit.count({ where: { listingId, status: 'HELD' } }),
      this.prisma.escrowDeposit.count({ where: { listingId, status: 'RELEASED' } }),
      this.prisma.escrowDeposit.count({ where: { listingId, status: 'REFUNDED' } }),
    ]);
    const ratio = (numerator: number) => (views > 0 ? Math.round((numerator / views) * 10_000) / 10_000 : 0);
    return {
      listingId,
      views,
      bookings,
      depositsHeld: held,
      depositsReleased: released,
      depositsRefunded: refunded,
      bookingConversion: ratio(bookings),
      depositConversion: ratio(held + released),
    };
  }

  private toKycDto(profile: {
    userId: string;
    kycStatus: KycStatusDto['kycStatus'];
    kycSubmittedAt: Date | null;
    kycDecidedBy: string | null;
    kycDecidedAt: Date | null;
    kycDecisionReason: string | null;
  }): KycStatusDto {
    return {
      sellerId: profile.userId,
      kycStatus: profile.kycStatus,
      submittedAt: profile.kycSubmittedAt?.toISOString() ?? null,
      decidedBy: profile.kycDecidedBy,
      decidedAt: profile.kycDecidedAt?.toISOString() ?? null,
      decisionReason: profile.kycDecisionReason,
    };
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
