import { Module } from '@nestjs/common';
import {
  SellerInventoryController,
  SellerListingsActionsController,
} from './listings.controller';
import { ListingsService } from './listings.service';

@Module({
  controllers: [SellerInventoryController, SellerListingsActionsController],
  providers: [ListingsService],
  exports: [ListingsService],
})
export class ListingsModule {}
