import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import {
  COMPARISON_RULES,
  ON_ROAD_COST_DISCLAIMER,
  PUBLIC_LISTING_STATUSES,
  type ComparisonResultDto,
  type ComparedVehicleDto,
  type ListingStatus,
} from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { OnRoadCostService } from '../listings/on-road-cost.service';

/** `BR-13`: read-only comparison of 2–3 public listings with one shared province. */
@Injectable()
export class ComparisonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly onRoadCost: OnRoadCostService,
  ) {}

  async compare(listingIds: string[], provinceId: string): Promise<ComparisonResultDto> {
    const ids = Array.from(new Set(listingIds));
    if (
      ids.length < COMPARISON_RULES.MIN_VEHICLES ||
      ids.length > COMPARISON_RULES.MAX_VEHICLES ||
      ids.some((id) => !isUUID(id))
    ) {
      throw new BadRequestException({
        code: 'INVALID_COMPARISON_SIZE',
        message: 'Select between 2 and 3 valid vehicles to compare.',
      });
    }

    if (!isUUID(provinceId)) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'A valid provinceId is required.',
        details: [{ field: 'provinceId', message: 'Choose an existing province.' }],
      });
    }

    const province = await this.prisma.province.findUnique({
      where: { id: provinceId },
      select: { id: true },
    });
    if (!province) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'A valid provinceId is required.',
        details: [{ field: 'provinceId', message: 'Choose an existing province.' }],
      });
    }

    const listings = await this.prisma.carListing.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        title: true,
        status: true,
        askingPrice: true,
        manufacturingYear: true,
        mileageOdo: true,
        transmission: true,
        fuelType: true,
      },
    });

    if (listings.length !== ids.length) {
      throw new NotFoundException({
        code: 'LISTING_NOT_FOUND',
        message: 'One of the selected vehicles was not found.',
      });
    }

    for (const listing of listings) {
      if (!(PUBLIC_LISTING_STATUSES as readonly string[]).includes(listing.status)) {
        throw new NotFoundException({
          code: 'LISTING_NOT_PUBLIC',
          message: 'Only Available or Reserved vehicles can be compared.',
        });
      }
    }

    const byId = new Map(listings.map((listing) => [listing.id, listing]));
    const vehicles = await Promise.all(
      ids.map(async (id): Promise<ComparedVehicleDto> => {
        const listing = byId.get(id)!;
        const estimate = await this.onRoadCost.estimate(id, provinceId, null);
        return {
          listingId: id,
          title: listing.title,
          askingPrice: Number(listing.askingPrice),
          status: listing.status as ListingStatus,
          specs: {
            year: listing.manufacturingYear,
            odoKm: listing.mileageOdo,
            transmission: listing.transmission,
            fuelType: listing.fuelType,
          },
          onRoadEstimate: {
            total: estimate.totalOnRoadCost,
            fallbackApplied: estimate.fallbackApplied,
          },
        };
      }),
    );

    return { provinceId, vehicles, disclaimer: ON_ROAD_COST_DISCLAIMER };
  }
}
