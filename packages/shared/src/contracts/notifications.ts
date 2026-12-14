/** v1.1 in-app price-drop alert contracts — `docs/architecture/api-spec.md` §10. */
import type { PriceAlertStatus } from '../enums';

export interface PriceDropAlertDto {
  id: string;
  listingId: string;
  title: string;
  oldPrice: number;
  newPrice: number;
  status: PriceAlertStatus;
  createdAt: string;
  readAt: string | null;
}

export interface PriceDropAlertListDto {
  items: PriceDropAlertDto[];
  unreadCount: number;
}

export interface UnreadAlertCountDto {
  count: number;
}

export interface MarkAlertReadResponseDto {
  id: string;
  status: PriceAlertStatus;
  readAt: string;
}
