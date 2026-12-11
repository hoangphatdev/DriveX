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
import type { AppointmentDto, AppointmentTransitionDto } from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/http/paginated';
import type { AuthenticatedUser } from '../../common/types/request';
import {
  BuyerAppointmentsQueryDto,
  CreateAppointmentDto,
  DeclineAppointmentDto,
  SellerAppointmentsQueryDto,
} from './bookings.dto';
import { BookingsService } from './bookings.service';

@Controller()
@Roles('BUYER')
export class BuyerAppointmentsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post('listings/:id/appointments')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @Body() dto: CreateAppointmentDto,
  ): Promise<AppointmentDto> {
    return this.bookings.create(user.sub, listingId, dto);
  }

  @Get('appointments')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: BuyerAppointmentsQueryDto,
  ): Promise<PaginatedResult<AppointmentDto>> {
    return this.bookings.listBuyerAppointments(user.sub, query);
  }

  @Post('appointments/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) appointmentId: string,
  ): Promise<AppointmentTransitionDto> {
    return this.bookings.cancelByBuyer(user.sub, appointmentId);
  }
}

@Controller()
@Roles('INDIVIDUAL_SELLER', 'DEALER')
export class SellerAppointmentsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('seller/appointments')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SellerAppointmentsQueryDto,
  ): Promise<PaginatedResult<AppointmentDto>> {
    return this.bookings.listSellerAppointments(user.sub, query);
  }

  @Post('appointments/:id/confirm')
  @HttpCode(HttpStatus.OK)
  confirm(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) appointmentId: string,
  ): Promise<AppointmentTransitionDto> {
    return this.bookings.confirm(user.sub, appointmentId);
  }

  @Post('appointments/:id/decline')
  @HttpCode(HttpStatus.OK)
  decline(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) appointmentId: string,
    @Body() dto: DeclineAppointmentDto,
  ): Promise<AppointmentTransitionDto> {
    return this.bookings.decline(user.sub, appointmentId, dto.reason);
  }

  @Post('appointments/:id/complete')
  @HttpCode(HttpStatus.OK)
  complete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) appointmentId: string,
  ): Promise<AppointmentTransitionDto> {
    return this.bookings.complete(user.sub, appointmentId);
  }
}
