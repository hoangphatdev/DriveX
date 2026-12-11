/** Seller inventory & listing contracts (`FR-04`, `FR-05`, `BR-02`–`BR-04`, `BR-08`). */

import type { FuelType, ListingStatus, Transmission } from '../enums';

export type ListingCreateMode = 'DRAFT' | 'SUBMIT';

export interface ListingImageInputDto {
  mediaId: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ListingImageDto {
  id: string;
  mediaId: string;
  url: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ListingRefDto {
  id: string;
  name: string;
}

/** Full seller-owned listing payload used by `SCR-06` and `SCR-07`. */
export interface SellerListingDto {
  id: string;
  title: string;
  description: string | null;
  status: ListingStatus;
  rejectionReason: string | null;
  askingPrice: number;
  manufacturingYear: number;
  mileageOdo: number;
  transmission: Transmission;
  fuelType: FuelType;
  exteriorColor: string | null;
  origin: string | null;
  legalStatus: string;
  make: ListingRefDto;
  model: ListingRefDto;
  bodyType: ListingRefDto;
  province: ListingRefDto;
  images: ListingImageDto[];
  submittedAt: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  soldAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SellerListingPageDto {
  data: SellerListingDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/** Counts for the `SCR-06` KPI strip (`GET /seller/summary`). */
export interface SellerSummaryDto {
  total: number;
  available: number;
  reserved: number;
  pendingApproval: number;
  sold: number;
  pendingAppointments: number;
}

export interface CreateListingInput {
  title: string;
  description?: string | null;
  makeId: string;
  modelId: string;
  bodyTypeId: string;
  provinceId: string;
  manufacturingYear: number;
  mileageOdo: number;
  transmission: Transmission;
  fuelType: FuelType;
  exteriorColor?: string | null;
  origin?: string | null;
  askingPrice: number;
  legalStatus: string;
  images?: ListingImageInputDto[];
  mode: ListingCreateMode;
}

export type UpdateListingInput = Partial<Omit<CreateListingInput, 'mode'>>;
