/** Seller inventory & listing contracts (`FR-04`, `FR-05`, `BR-02`–`BR-04`, `BR-08`). */

import type { FuelType, ListingStatus, Transmission } from '../enums';
import type { ListingCardDto } from './auth';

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

/* -------------------------------------------------------------------------- */
/* Public discovery (`FR-06`, `FR-07`, `BR-01`, `BR-06`, `BR-12`)              */
/* -------------------------------------------------------------------------- */

export interface ListingDetailSellerDto {
  id: string;
  name: string;
  sellerType: 'INDIVIDUAL' | 'DEALERSHIP';
  showroomName: string | null;
  showroomAddress: string | null;
  province: string | null;
  phone: string;
  bio: string | null;
}

export interface ListingModerationDto {
  rejectionReason: string | null;
}

/**
 * `GET /listings/:id` payload. Extends the public card shape with detail
 * fields, full gallery, seller contact card, viewer wishlist state and
 * moderation metadata (owner/Admin only).
 */
export interface ListingDetailDto {
  id: string;
  title: string;
  status: ListingStatus;
  askingPrice: number;
  manufacturingYear: number;
  mileageOdo: number;
  transmission: Transmission;
  fuelType: FuelType;
  make: ListingRefDto;
  model: ListingRefDto;
  bodyType: ListingRefDto;
  province: ListingRefDto;
  primaryImageUrl: string | null;
  photoCount: number;
  description: string | null;
  exteriorColor: string | null;
  origin: string | null;
  legalStatus: string;
  images: ListingImageDto[];
  seller: ListingDetailSellerDto;
  publishedAt: string | null;
  isSold: boolean;
  canBook: boolean;
  isWishlisted: boolean;
  moderation: ListingModerationDto | null;
}

/** `GET /listings/:id/on-road-cost` payload (`BR-06`). */
export interface OnRoadCostDto {
  listingId: string;
  province: { id: string; name: string };
  effectiveFrom: string;
  askingPrice: number;
  transferTaxRate: number;
  transferTaxAmount: number;
  licensePlateFee: number;
  roadMaintenanceFee: number;
  inspectionFee: number;
  civilInsuranceFee: number;
  totalOnRoadCost: number;
  fallbackApplied: boolean;
  disclaimer: string;
}

/* -------------------------------------------------------------------------- */
/* Wishlist (`FR-08`, `BR-11`)                                                */
/* -------------------------------------------------------------------------- */

/** Saved listing keeps its current status (including `SOLD`) per `BR-11`. */
export type WishlistItemDto = Omit<ListingCardDto, 'status'> & {
  status: ListingStatus;
  savedAt: string;
};

export interface WishlistToggleDto {
  listingId: string;
  isWishlisted: boolean;
}
