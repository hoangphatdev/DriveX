import { Module } from '@nestjs/common';
import {
  PublicListingsController,
  SellerInventoryController,
  SellerListingsActionsController,
} from './listings.controller';
import { ListingSearchService } from './listing-search.service';
import { ListingsService } from './listings.service';
import { OnRoadCostService } from './on-road-cost.service';

@Module({
  controllers: [
    PublicListingsController,
    SellerInventoryController,
    SellerListingsActionsController,
  ],
  providers: [ListingsService, ListingSearchService, OnRoadCostService],
  exports: [ListingsService, ListingSearchService, OnRoadCostService],
})
export class ListingsModule {}
