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
