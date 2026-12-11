import { Module } from '@nestjs/common';
import {
  BuyerAppointmentsController,
  SellerAppointmentsController,
} from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  controllers: [BuyerAppointmentsController, SellerAppointmentsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
