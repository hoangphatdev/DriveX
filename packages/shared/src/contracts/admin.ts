import type { ListingStatus, SellerType } from '../enums';

export interface AdminSummaryDto {
  pendingApprovalCount: number;
  availableCount: number;
  reservedCount: number;
  soldCount: number;
  rejectedCount: number;
  draftCount: number;
}

export interface AdminListingModerationActionDto {
  id: string;
  status: ListingStatus;
  approvedAt?: string | null;
  rejectionReason?: string | null;
}

export interface AdminMakeDto {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminModelDto {
  id: string;
  makeId: string;
  makeName: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminBodyTypeDto {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminProvinceFeeSummaryDto {
  transferTaxRate: number;
  licensePlateFee: number;
  roadMaintenanceFee: number;
  inspectionFee: number;
  civilInsuranceFee: number;
  effectiveFrom: string;
}

export interface AdminProvinceDto {
  id: string;
  name: string;
  code: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
  feeSchedule: AdminProvinceFeeSummaryDto | null;
}

export interface AdminFeeScheduleDetailDto extends AdminProvinceFeeSummaryDto {
  provinceId: string;
  provinceName: string;
  updatedBy: string | null;
  updatedAt: string;
}

export interface AdminListingSellerDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  sellerType: SellerType;
}
