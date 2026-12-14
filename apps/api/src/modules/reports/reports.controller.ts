import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import type {
  ReportDetailDto,
  ReportSummaryDto,
  ResolveReportResponseDto,
} from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/http/paginated';
import type { AuthenticatedUser } from '../../common/types/request';
import { CreateReportDto, ReportsQueryDto, ResolveReportDto } from './reports.dto';
import { ReportsService } from './reports.service';

@Controller()
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  /** `POST /listings/:id/reports` — #58 (`BR-14`). */
  @Post('listings/:id/reports')
  @Roles('BUYER')
  submit(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReportDto,
  ): Promise<ReportSummaryDto> {
    return this.reports.submit(user.sub, listingId, dto);
  }

  /** `GET /reports` — #59. */
  @Get('reports')
  @Roles('ADMIN')
  list(@Query() query: ReportsQueryDto): Promise<PaginatedResult<ReportSummaryDto>> {
    return this.reports.list(query.status, query.page, query.limit);
  }

  /** `GET /reports/:id` — #60. */
  @Get('reports/:id')
  @Roles('ADMIN')
  getById(@Param('id', new ParseUUIDPipe()) id: string): Promise<ReportDetailDto> {
    return this.reports.getById(id);
  }

  /** `POST /reports/:id/resolve` — #61 (`BR-15`). */
  @Post('reports/:id/resolve')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  resolve(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ResolveReportDto,
  ): Promise<ResolveReportResponseDto> {
    return this.reports.resolve(id, user.sub, dto);
  }
}
