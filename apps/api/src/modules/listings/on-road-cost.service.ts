import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { OnRoadCostDto } from '@drivex/shared';
import {
  FALLBACK_ON_ROAD_FEES,
  ON_ROAD_COST_DISCLAIMER,
} from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/request';

const PUBLICLY_VIEWABLE_STATUSES = ['AVAILABLE', 'RESERVED', 'SOLD'];

function todayInVietnam(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

@Injectable()
export class OnRoadCostService {
  constructor(private readonly prisma: PrismaService) {}

  /** `GET /listings/:id/on-road-cost` — `BR-06` formula with safe fallback. */
  async estimate(
    listingId: string,
    provinceId: string,
    viewer: AuthenticatedUser | null,
  ): Promise<OnRoadCostDto> {
    const listing = await this.prisma.carListing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        sellerId: true,
        status: true,
        askingPrice: true,
      },
    });

    if (!listing) {
      throw new NotFoundException({
        code: 'LISTING_NOT_FOUND',
        message: 'Listing was not found.',
      });
    }

    const isOwner = viewer?.sub === listing.sellerId;
    const isAdmin = viewer?.role === 'ADMIN';

    if (!PUBLICLY_VIEWABLE_STATUSES.includes(listing.status) && !isOwner && !isAdmin) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'This listing is not publicly visible.',
      });
    }

    const province = await this.prisma.province.findUnique({
      where: { id: provinceId },
      select: { id: true, name: true },
    });

    if (!province) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'A valid provinceId is required.',
        details: [{ field: 'provinceId', message: 'Choose an existing province.' }],
      });
    }

    const schedule = await this.prisma.regionalFeeSchedule.findUnique({
      where: { provinceId },
      select: {
        transferTaxRate: true,
        licensePlateFee: true,
        roadMaintenanceFee: true,
        inspectionFee: true,
        civilInsuranceFee: true,
        effectiveFrom: true,
      },
    });

    const fallbackApplied = schedule === null;
    const transferTaxRate = schedule
      ? Number(schedule.transferTaxRate)
      : FALLBACK_ON_ROAD_FEES.transferTaxRate;
    const licensePlateFee = schedule
      ? Number(schedule.licensePlateFee)
      : FALLBACK_ON_ROAD_FEES.licensePlateFee;
    const roadMaintenanceFee = schedule
      ? Number(schedule.roadMaintenanceFee)
      : FALLBACK_ON_ROAD_FEES.roadMaintenanceFee;
    const inspectionFee = schedule
      ? Number(schedule.inspectionFee)
      : FALLBACK_ON_ROAD_FEES.inspectionFee;
    const civilInsuranceFee = schedule
      ? Number(schedule.civilInsuranceFee)
      : FALLBACK_ON_ROAD_FEES.civilInsuranceFee;

    const askingPrice = Number(listing.askingPrice);
    const transferTaxAmount = Math.round(askingPrice * transferTaxRate);
    const totalOnRoadCost =
      askingPrice +
      transferTaxAmount +
      licensePlateFee +
      roadMaintenanceFee +
      inspectionFee +
      civilInsuranceFee;

    return {
      listingId: listing.id,
      province,
      effectiveFrom: schedule
        ? schedule.effectiveFrom.toISOString().slice(0, 10)
        : todayInVietnam(),
      askingPrice,
      transferTaxRate,
      transferTaxAmount,
      licensePlateFee,
      roadMaintenanceFee,
      inspectionFee,
      civilInsuranceFee,
      totalOnRoadCost,
      fallbackApplied,
      disclaimer: ON_ROAD_COST_DISCLAIMER,
    };
  }
}
