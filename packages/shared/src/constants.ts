/** Shared, locked domain constants. */

export const API_BASE_PATH = '/api/v1';

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 50,
} as const;

/** `BR-02`: manufacturing year bounds. The upper bound is the current year at runtime. */
export const LISTING_RULES = {
  MIN_MANUFACTURING_YEAR: 1990,
  MIN_IMAGES: 3,
  MAX_IMAGES: 15,
  MAX_IMAGE_BYTES: 5 * 1024 * 1024,
  ACCEPTED_IMAGE_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
} as const;

/** `BR-03`: Individual Seller quota of simultaneously `AVAILABLE` listings. */
export const INDIVIDUAL_SELLER_AVAILABLE_QUOTA = 3;

/** `BR-08`: reason recorded when a sale auto-cancels active appointments. */
export const SALE_CASCADE_CANCELLATION_REASON = 'Vehicle has been sold';

/** `BR-06`: fallback fee values used when a province has no fee schedule. */
export const FALLBACK_ON_ROAD_FEES = {
  transferTaxRate: 0.02,
  licensePlateFee: 1_000_000,
  roadMaintenanceFee: 1_560_000,
  inspectionFee: 340_000,
  civilInsuranceFee: 480_700,
} as const;

export const ON_ROAD_FALLBACK_DISCLAIMER =
  'Estimated with default Vietnam fees because no regional fee schedule is configured for this province.';

/** Mandatory legal disclaimer on every estimator response (`BR-06`). */
export const ON_ROAD_COST_DISCLAIMER =
  'Figures are reference estimates only. Final amounts depend on official tax and registration authorities.';

/** `BR-04`: only these fields may change without re-approval. */
export const NON_CRITICAL_LISTING_FIELDS = ['description', 'exteriorColor'] as const;

export const DAY_MS = 24 * 60 * 60 * 1000;

/** `BR-13`: comparison accepts 2–3 public listings only. */
export const COMPARISON_RULES = {
  MIN_VEHICLES: 2,
  MAX_VEHICLES: 3,
} as const;

/** `BR-14`/KPI G2: target report triage SLA. */
export const REPORT_SLA_HOURS = 24;

/** `BR-16`: one unread alert per approved price change; IDs are idempotency keys. */
export const PRICE_DROP_ALERT_RULES = {
  DEDUPE_SCOPE: 'UNREAD',
  MAX_LATENCY_MS: 60_000,
} as const;

/** v1.1 error codes appended to `docs/architecture/api-spec.md` §10.2. */
export const V1_1_ERROR_CODES = [
  'INVALID_COMPARISON_SIZE',
  'LISTING_NOT_PUBLIC',
  'DUPLICATE_OPEN_REPORT',
  'REPORT_ALREADY_RESOLVED',
  'REASON_REQUIRED',
  'ALERT_NOT_OWNED',
] as const;
export type V11ErrorCode = (typeof V1_1_ERROR_CODES)[number];

/** `BR-18`: deposit 5% clamped 1M–20M VNĐ, 48h hold (env-overridable in API config). */
export const DEPOSIT_RULES = {
  PERCENT: 5,
  MIN_VND: 1_000_000,
  MAX_VND: 20_000_000,
  HOLD_HOURS: 48,
} as const;

/** `BR-20`: inspection SLA from deposit hold (OBJ-11). */
export const INSPECTION_SLA_HOURS = 48;

/** `BR-21`: chat message bounds. */
export const CHAT_RULES = {
  MAX_BODY_LENGTH: 1000,
  PAGE_LIMIT: 50,
} as const;

/** v2.0 error codes appended to `docs/architecture/api-spec.md` §12.4. */
export const V2_ERROR_CODES = [
  'KYC_REQUIRED',
  'LISTING_ON_HOLD',
  'ESCROW_RELEASE_BLOCKED',
  'DEPOSIT_ALREADY_DECIDED',
  'INSPECTION_NOT_BOOKABLE',
  'FORBIDDEN_PARTICIPANT',
  'THREAD_CLOSED',
  'WEBHOOK_SIGNATURE_INVALID',
] as const;
export type V2ErrorCode = (typeof V2_ERROR_CODES)[number];
