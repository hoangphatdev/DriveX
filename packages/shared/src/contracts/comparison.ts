/** v1.1 read-only comparison contracts — `docs/architecture/api-spec.md` §10. */
import type { FuelType, ListingStatus, Transmission } from '../enums';
import type { PaginationMeta } from './common';

export interface CompareVehiclesQueryDto {
  listingIds: string[];
  provinceId: string;
}

export interface OnRoadEstimateDto {
  total: number;
  fallbackApplied: boolean;
}

export interface ComparedVehicleDto {
  listingId: string;
  title: string;
  askingPrice: number;
  status: ListingStatus;
  specs: {
    year: number;
    odoKm: number;
    transmission: Transmission;
    fuelType: FuelType;
  };
  onRoadEstimate: OnRoadEstimateDto;
}

export interface ComparisonResultDto {
  provinceId: string;
  vehicles: ComparedVehicleDto[];
  disclaimer: string;
}

/** Pagination metadata is not used by the comparison endpoint. */
export type ComparisonMeta = PaginationMeta;
