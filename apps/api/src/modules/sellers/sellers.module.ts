import { Module } from '@nestjs/common';
import { SellerKycController, SellersController } from './sellers.controller';
import { SellersService } from './sellers.service';

@Module({
  controllers: [SellersController, SellerKycController],
  providers: [SellersService],
})
export class SellersModule {}
