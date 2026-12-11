import type { AppointmentSlot, AppointmentStatus, SellerType } from '../enums';

export interface CreateAppointmentRequest {
  scheduledDate: string;
  timeSlot: AppointmentSlot;
  buyerName: string;
  buyerPhone: string;
  note?: string;
}

export interface AppointmentSellerSummaryDto {
  id: string;
  name: string;
  sellerType: SellerType;
  phone: string | null;
  showroomAddress: string | null;
}

export interface AppointmentListingSummaryDto {
  id: string;
  title: string;
  status: string;
  askingPrice: number;
  manufacturingYear: number;
  primaryImageUrl: string | null;
  provinceName: string;
}

export interface AppointmentDto {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  status: AppointmentStatus;
  scheduledDate: string;
  timeSlot: AppointmentSlot;
  buyerName: string;
  buyerPhone: string;
  note: string | null;
  declineReason: string | null;
  cancellationReason: string | null;
  cancelledBy: string | null;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  listing: AppointmentListingSummaryDto;
  seller: AppointmentSellerSummaryDto;
}

export interface AppointmentTransitionDto {
  id: string;
  status: AppointmentStatus;
  confirmedAt?: string | null;
  declineReason?: string | null;
  completedAt?: string | null;
  cancellationReason?: string | null;
  cancelledBy?: string | null;
}
