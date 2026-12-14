import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import type { InspectionDto } from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/request';
import { CreateInspectionDto, SubmitInspectionResultDto } from './inspections.dto';
import { InspectionsService } from './inspections.service';

@Controller()
export class InspectionsController {
  constructor(private readonly inspections: InspectionsService) {}

  /** `POST /listings/:id/inspections` — #72. */
  @Post('listings/:id/inspections')
  @Roles('BUYER', 'INDIVIDUAL_SELLER', 'DEALER', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  book(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateInspectionDto,
  ): Promise<InspectionDto> {
    return this.inspections.book(user, listingId, dto);
  }

  /** `GET /inspections/:id` — #73. */
  @Get('inspections/:id')
  @Roles('BUYER', 'INDIVIDUAL_SELLER', 'DEALER', 'ADMIN')
  getById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InspectionDto> {
    return this.inspections.getById(user, id);
  }

  /** `POST /inspections/:id/result` — #74 (Admin-mediated inspector result). */
  @Post('inspections/:id/result')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  submitResult(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SubmitInspectionResultDto,
  ): Promise<InspectionDto> {
    return this.inspections.submitResult(id, dto);
  }
}
