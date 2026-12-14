/**
 * Canonical enums mirrored from `docs/architecture/database-schema.md` §3.
 * Do not add values that are not in the locked schema.
 */

export const USER_ROLES = ['BUYER', 'INDIVIDUAL_SELLER', 'DEALER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SELLER_TYPES = ['INDIVIDUAL', 'DEALERSHIP'] as const;
export type SellerType = (typeof SELLER_TYPES)[number];

export const LISTING_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'REJECTED',
  'AVAILABLE',
  'RESERVED',
  'SOLD',
] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

/** Statuses visible to guests and non-owner callers (`BR-01`). */
export const PUBLIC_LISTING_STATUSES = ['AVAILABLE', 'RESERVED'] as const;
export type PublicListingStatus = (typeof PUBLIC_LISTING_STATUSES)[number];

/** Public search sort options (`api-spec` §3.4). */
export const LISTING_SORT_OPTIONS = [
  'newest',
  'price_asc',
  'price_desc',
  'odo_asc',
] as const;
export type ListingSort = (typeof LISTING_SORT_OPTIONS)[number];

export const TRANSMISSIONS = ['AT', 'MT'] as const;
export type Transmission = (typeof TRANSMISSIONS)[number];

export const FUEL_TYPES = ['GASOLINE', 'DIESEL', 'HYBRID', 'ELECTRIC'] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export const MEDIA_STATUSES = ['PENDING', 'ATTACHED'] as const;
export type MediaStatus = (typeof MEDIA_STATUSES)[number];

/** No `RESCHEDULED` state exists in v1.0. */
export const APPOINTMENT_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'DECLINED',
  'COMPLETED',
  'CANCELLED',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const ACTIVE_APPOINTMENT_STATUSES = ['PENDING', 'CONFIRMED'] as const;
export type ActiveAppointmentStatus = (typeof ACTIVE_APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_SLOTS = [
  'SLOT_09_00_10_30',
  'SLOT_14_00_15_30',
  'SLOT_16_00_17_30',
] as const;
export type AppointmentSlot = (typeof APPOINTMENT_SLOTS)[number];

export const CANCELLED_BY = ['BUYER', 'SYSTEM'] as const;
export type CancelledBy = (typeof CANCELLED_BY)[number];

/** Human-readable slot labels used by the web client. */
export const APPOINTMENT_SLOT_LABELS: Record<AppointmentSlot, string> = {
  SLOT_09_00_10_30: '09:00 - 10:30',
  SLOT_14_00_15_30: '14:00 - 15:30',
  SLOT_16_00_17_30: '16:00 - 17:30',
};

// v1.1 additive enums — docs/architecture/database-schema.md §12.2.
export const REPORT_REASON_CATEGORIES = [
  'STALE_SOLD',
  'WRONG_SPECS',
  'SUSPECTED_FRAUD',
] as const;
export type ReportReasonCategory = (typeof REPORT_REASON_CATEGORIES)[number];

export const REPORT_STATUSES = ['OPEN', 'RESOLVED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_RESOLUTION_ACTIONS = ['DISMISS', 'REQUEUE', 'REJECT'] as const;
export type ReportResolutionAction = (typeof REPORT_RESOLUTION_ACTIONS)[number];

export const PRICE_ALERT_STATUSES = ['UNREAD', 'READ'] as const;
export type PriceAlertStatus = (typeof PRICE_ALERT_STATUSES)[number];

// v2.0 additive enums — docs/architecture/database-schema.md §13.2.
export const DEPOSIT_STATUSES = ['HELD', 'RELEASED', 'REFUNDED'] as const;
export type DepositStatus = (typeof DEPOSIT_STATUSES)[number];

export const LEDGER_EVENT_TYPES = ['HOLD', 'RELEASE', 'REFUND'] as const;
export type LedgerEventType = (typeof LEDGER_EVENT_TYPES)[number];

export const INSPECTION_STATUSES = ['SCHEDULED', 'COMPLETED', 'FAILED', 'EXPIRED'] as const;
export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];

export const INSPECTION_RESULTS = ['PASS', 'FAIL'] as const;
export type InspectionResult = (typeof INSPECTION_RESULTS)[number];

export const KYC_STATUSES = ['NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED'] as const;
export type KycStatus = (typeof KYC_STATUSES)[number];

export const CHAT_THREAD_STATUSES = ['ACTIVE', 'CLOSED'] as const;
export type ChatThreadStatus = (typeof CHAT_THREAD_STATUSES)[number];
