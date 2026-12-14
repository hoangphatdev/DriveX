import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import type { KycStatusDto, ListingCardDto, ListingFunnelMetricsDto, StorefrontDto } from '@drivex/shared';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { PaginatedResult } from '../../common/http/paginated';
import type { AuthenticatedUser } from '../../common/types/request';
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

/** Own-KYC endpoints (#78–#79). Separate controller: no `@Public()` class metadata. */
@Controller('seller')
export class SellerKycController {
  constructor(private readonly sellers: SellersService) {}

  @Get('kyc')
  @Roles('DEALER')
  getOwnKyc(@CurrentUser() user: AuthenticatedUser): Promise<KycStatusDto> {
    return this.sellers.getOwnKyc(user.sub);
  }

  @Post('kyc/submit')
  @Roles('DEALER')
  @HttpCode(HttpStatus.OK)
  submitKyc(@CurrentUser() user: AuthenticatedUser): Promise<KycStatusDto> {
    return this.sellers.submitKyc(user.sub);
  }

  /** `GET /seller/listings/:id/metrics` — #65 funnel analytics. */
  @Get('listings/:id/metrics')
  @Roles('INDIVIDUAL_SELLER', 'DEALER')
  getListingMetrics(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ListingFunnelMetricsDto> {
    return this.sellers.getListingMetrics(user.sub, id);
  }
}
