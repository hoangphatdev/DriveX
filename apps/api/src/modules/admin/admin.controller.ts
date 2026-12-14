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
  AdminBodyTypeDto,
  AdminFeeScheduleDetailDto,
  AdminListingModerationActionDto,
  AdminMakeDto,
  AdminModelDto,
  AdminProvinceDto,
  AdminSummaryDto,
  KycStatusDto,
  ListingDetailDto,
} from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/http/paginated';
import type { AuthenticatedUser } from '../../common/types/request';
import { ListingsService } from '../listings/listings.service';
import {
  AdminKycQueryDto,
  AdminListingsQueryDto,
  AdminModelsQueryDto,
  KycDecisionDto,
  CreateMasterItemDto,
  CreateModelDto,
  CreateProvinceDto,
  RejectListingDto,
  UpdateFeeScheduleDto,
  UpdateMasterItemDto,
  UpdateProvinceDto,
} from './admin.dto';
import { AdminService } from './admin.service';

@Controller('admin')
@Roles('ADMIN')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly listings: ListingsService,
  ) {}

  /** `GET /admin/kyc` — #80. */
  @Get('kyc')
  listKyc(@Query() query: AdminKycQueryDto): Promise<PaginatedResult<KycStatusDto>> {
    return this.admin.listKyc(query.status, query.page, query.limit);
  }

  /** `POST /admin/kyc/:sellerId/decision` — #81. */
  @Post('kyc/:sellerId/decision')
  @HttpCode(HttpStatus.OK)
  decideKyc(
    @Param('sellerId', new ParseUUIDPipe()) sellerId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: KycDecisionDto,
  ): Promise<KycStatusDto> {
    return this.admin.decideKyc(user.sub, sellerId, dto);
  }

  @Get('summary')
  summary(): Promise<AdminSummaryDto> {
    return this.admin.getSummary();
  }

  @Get('listings')
  listListings(@Query() query: AdminListingsQueryDto): Promise<PaginatedResult<ListingDetailDto>> {
    return this.admin.listListings(query);
  }

  @Get('listings/:id')
  getListing(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ListingDetailDto> {
    return this.listings.getPublicDetail(listingId, user);
  }

  @Post('listings/:id/approve')
  @HttpCode(HttpStatus.OK)
  approve(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AdminListingModerationActionDto> {
    return this.admin.approveListing(user.sub, listingId);
  }

  @Post('listings/:id/reject')
  @HttpCode(HttpStatus.OK)
  reject(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @Body() dto: RejectListingDto,
  ): Promise<AdminListingModerationActionDto> {
    return this.admin.rejectListing(listingId, dto.reason);
  }

  @Get('makes')
  listMakes(): Promise<AdminMakeDto[]> {
    return this.admin.listMakes();
  }

  @Post('makes')
  createMake(@Body() dto: CreateMasterItemDto): Promise<AdminMakeDto> {
    return this.admin.createMake(dto);
  }

  @Patch('makes/:id')
  updateMake(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMasterItemDto,
  ): Promise<AdminMakeDto> {
    return this.admin.updateMake(id, dto);
  }

  @Get('models')
  listModels(@Query() query: AdminModelsQueryDto): Promise<AdminModelDto[]> {
    return this.admin.listModels(query.makeId);
  }

  @Post('models')
  createModel(@Body() dto: CreateModelDto): Promise<AdminModelDto> {
    return this.admin.createModel(dto);
  }

  @Patch('models/:id')
  updateModel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMasterItemDto,
  ): Promise<AdminModelDto> {
    return this.admin.updateModel(id, dto);
  }

  @Get('body-types')
  listBodyTypes(): Promise<AdminBodyTypeDto[]> {
    return this.admin.listBodyTypes();
  }

  @Post('body-types')
  createBodyType(@Body() dto: CreateMasterItemDto): Promise<AdminBodyTypeDto> {
    return this.admin.createBodyType(dto);
  }

  @Patch('body-types/:id')
  updateBodyType(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMasterItemDto,
  ): Promise<AdminBodyTypeDto> {
    return this.admin.updateBodyType(id, dto);
  }

  @Get('provinces')
  listProvinces(): Promise<AdminProvinceDto[]> {
    return this.admin.listProvinces();
  }

  @Post('provinces')
  createProvince(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProvinceDto,
  ): Promise<AdminProvinceDto> {
    return this.admin.createProvince(user.sub, dto);
  }

  @Patch('provinces/:id')
  updateProvince(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateProvinceDto,
  ): Promise<AdminProvinceDto> {
    return this.admin.updateProvince(id, dto);
  }

  @Get('provinces/:provinceId/fee-schedule')
  getFeeSchedule(
    @Param('provinceId', new ParseUUIDPipe()) provinceId: string,
  ): Promise<AdminFeeScheduleDetailDto> {
    return this.admin.getFeeSchedule(provinceId);
  }

  @Patch('provinces/:provinceId/fee-schedule')
  updateFeeSchedule(
    @Param('provinceId', new ParseUUIDPipe()) provinceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateFeeScheduleDto,
  ): Promise<AdminFeeScheduleDetailDto> {
    return this.admin.updateFeeSchedule(user.sub, provinceId, dto);
  }
}
