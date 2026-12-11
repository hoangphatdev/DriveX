import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import type { ListingCardDto, StorefrontDto } from '@drivex/shared';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { Public } from '../../common/decorators/public.decorator';
import type { PaginatedResult } from '../../common/http/paginated';
import { SellersService } from './sellers.service';

@Public()
@Controller('sellers')
export class SellersController {
  constructor(private readonly sellers: SellersService) {}

  @Get(':sellerId')
  getStorefront(
    @Param('sellerId', new ParseUUIDPipe()) sellerId: string,
  ): Promise<StorefrontDto> {
    return this.sellers.getStorefront(sellerId);
  }

  @Get(':sellerId/listings')
  getListings(
    @Param('sellerId', new ParseUUIDPipe()) sellerId: string,
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedResult<ListingCardDto>> {
    return this.sellers.getPublicListings(sellerId, query.page, query.limit);
  }
}
