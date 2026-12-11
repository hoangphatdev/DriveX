import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ListingCardDto } from '@drivex/shared';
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
import { normalizeSearch } from '../../common/utils/search-text';
import type { PublicListingQueryDto } from './dto/public-listing-query.dto';

function currentYear(): number {
  return Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
    }).format(new Date()),
  );
}

@Injectable()
export class ListingSearchService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  /** `GET /listings` — only `AVAILABLE`/`RESERVED` are public (`BR-01`). */
  async search(query: PublicListingQueryDto): Promise<PaginatedResult<ListingCardDto>> {
    this.assertRangeBounds(query);

    const where: Prisma.CarListingWhereInput = {
      status: { in: ['AVAILABLE', 'RESERVED'] },
    };

    const keyword = query.keyword ? normalizeSearch(query.keyword) : '';
    if (keyword) {
      where.searchText = { contains: keyword };
    }

    if (query.makeId) where.makeId = query.makeId;
    if (query.modelId) where.modelId = query.modelId;
    if (query.bodyTypeId) where.bodyTypeId = query.bodyTypeId;
    if (query.provinceId) where.provinceId = query.provinceId;

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.askingPrice = {
        ...(query.minPrice !== undefined ? { gte: BigInt(query.minPrice) } : {}),
        ...(query.maxPrice !== undefined ? { lte: BigInt(query.maxPrice) } : {}),
      };
    }

    if (query.minYear !== undefined || query.maxYear !== undefined) {
      where.manufacturingYear = {
        ...(query.minYear !== undefined ? { gte: query.minYear } : {}),
        ...(query.maxYear !== undefined ? { lte: query.maxYear } : {}),
      };
    }

    if (query.maxOdo !== undefined) {
      where.mileageOdo = { lte: query.maxOdo };
    }

    if (query.transmission?.length) {
      where.transmission = { in: query.transmission };
    }

    if (query.fuelType?.length) {
      where.fuelType = { in: query.fuelType };
    }

    const [total, listings] = await this.prisma.$transaction([
      this.prisma.carListing.count({ where }),
      this.prisma.carListing.findMany({
        where,
        include: LISTING_CARD_INCLUDE,
        orderBy: this.orderBy(query.sort),
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return paginate(
      listings.map((listing) => toListingCard(listing, this.storage)),
      total,
      query.page,
      query.limit,
    );
  }

  private orderBy(
    sort: PublicListingQueryDto['sort'],
  ): Prisma.CarListingOrderByWithRelationInput[] {
    switch (sort) {
      case 'price_asc':
        return [{ askingPrice: 'asc' }, { publishedAt: 'desc' }, { id: 'asc' }];
      case 'price_desc':
        return [{ askingPrice: 'desc' }, { publishedAt: 'desc' }, { id: 'asc' }];
      case 'odo_asc':
        return [{ mileageOdo: 'asc' }, { publishedAt: 'desc' }, { id: 'asc' }];
      case 'newest':
      default:
        return [{ publishedAt: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }];
    }
  }

  private assertRangeBounds(query: PublicListingQueryDto): void {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.maxPrice <= query.minPrice
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'maxPrice must be greater than minPrice.',
        details: [{ field: 'maxPrice', message: 'Use a value greater than minPrice.' }],
      });
    }

    const upper = currentYear();

    if (query.maxYear !== undefined && query.maxYear > upper) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: `maxYear cannot exceed ${upper}.`,
        details: [{ field: 'maxYear', message: `Use a year up to ${upper}.` }],
      });
    }

    if (
      query.minYear !== undefined &&
      query.maxYear !== undefined &&
      query.minYear > query.maxYear
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'maxYear must be greater than or equal to minYear.',
        details: [{ field: 'maxYear', message: 'Use a year greater than or equal to minYear.' }],
      });
    }
  }
}
