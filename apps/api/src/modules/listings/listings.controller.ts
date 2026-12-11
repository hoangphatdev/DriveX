import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type {
  ListingCardDto,
  ListingDetailDto,
  OnRoadCostDto,
  SellerListingDto,
  SellerSummaryDto,
} from '@drivex/shared';
import { PaginatedResult } from '../../common/http/paginated';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { OptionalAuth } from '../../common/decorators/optional-auth.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/request';
import {
  CreateListingDto,
  MarkSoldDto,
  SellerListingQueryDto,
  UpdateListingDto,
} from './dto/listing.dto';
import { OnRoadCostQueryDto, PublicListingQueryDto } from './dto/public-listing-query.dto';
import { ListingSearchService } from './listing-search.service';
import { ListingsService } from './listings.service';
import { OnRoadCostService } from './on-road-cost.service';

@Controller('listings')
export class PublicListingsController {
  constructor(
    private readonly searchService: ListingSearchService,
    private readonly listings: ListingsService,
    private readonly onRoadCost: OnRoadCostService,
  ) {}

  @Public()
  @Get()
  search(@Query() query: PublicListingQueryDto): Promise<PaginatedResult<ListingCardDto>> {
    return this.searchService.search(query);
  }

  @OptionalAuth()
  @Get(':id')
  detail(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<ListingDetailDto> {
    return this.listings.getPublicDetail(listingId, user ?? null);
  }

  @OptionalAuth()
  @Get(':id/on-road-cost')
  estimateOnRoadCost(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @Query() query: OnRoadCostQueryDto,
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<OnRoadCostDto> {
    return this.onRoadCost.estimate(listingId, query.provinceId, user ?? null);
  }
}

@Controller('seller')
@Roles('INDIVIDUAL_SELLER', 'DEALER')
export class SellerInventoryController {
  constructor(private readonly listings: ListingsService) {}

  @Get('listings')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SellerListingQueryDto,
  ): Promise<PaginatedResult<SellerListingDto>> {
    return this.listings.listSellerListings(user.sub, query.status, query.page, query.limit);
  }

  @Get('summary')
  summary(@CurrentUser() user: AuthenticatedUser): Promise<SellerSummaryDto> {
    return this.listings.getSummary(user.sub);
  }
}

@Controller('listings')
@Roles('INDIVIDUAL_SELLER', 'DEALER')
export class SellerListingsActionsController {
  constructor(private readonly listings: ListingsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateListingDto,
  ): Promise<SellerListingDto> {
    return this.listings.create(user.sub, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @Body() dto: UpdateListingDto,
  ): Promise<SellerListingDto> {
    return this.listings.update(user.sub, listingId, dto);
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) listingId: string,
  ): Promise<SellerListingDto> {
    return this.listings.submit(user.sub, listingId);
  }

  @Post(':id/reserve')
  @HttpCode(HttpStatus.OK)
  reserve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) listingId: string,
  ): Promise<SellerListingDto> {
    return this.listings.reserve(user.sub, listingId);
  }

  @Post(':id/unreserve')
  @HttpCode(HttpStatus.OK)
  unreserve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) listingId: string,
  ): Promise<SellerListingDto> {
    return this.listings.unreserve(user.sub, listingId);
  }

  @Post(':id/sold')
  @HttpCode(HttpStatus.OK)
  markSold(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @Body() dto: MarkSoldDto,
  ): Promise<SellerListingDto> {
    return this.listings.markSold(user.sub, listingId, dto.confirm);
  }
}
