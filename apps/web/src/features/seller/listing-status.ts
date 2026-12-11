import type { ListingStatus } from '@drivex/shared';

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  DRAFT: 'Nháp',
  PENDING_APPROVAL: 'Chờ duyệt',
  REJECTED: 'Bị từ chối',
  AVAILABLE: 'Đang bán',
  RESERVED: 'Đã giữ chỗ',
  SOLD: 'Đã bán',
};

export const LISTING_STATUS_TONES: Record<
  ListingStatus,
  'available' | 'reserved' | 'sold' | 'neutral'
> = {
  DRAFT: 'neutral',
  PENDING_APPROVAL: 'neutral',
  REJECTED: 'neutral',
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  SOLD: 'sold',
};

export const SELLER_STATUS_FILTERS: Array<{ value: ListingStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'DRAFT', label: 'Nháp' },
  { value: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { value: 'REJECTED', label: 'Bị từ chối' },
  { value: 'AVAILABLE', label: 'Đang bán' },
  { value: 'RESERVED', label: 'Đã giữ chỗ' },
  { value: 'SOLD', label: 'Đã bán' },
];
