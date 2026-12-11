-- DriveX raw constraints, partial indexes, and search helper.
-- These cannot be expressed in schema.prisma; see database-schema.md §5.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- ============ CHECK CONSTRAINTS ============
ALTER TABLE users
  ADD CONSTRAINT users_email_lower_chk CHECK (email = lower(email)),
  ADD CONSTRAINT users_phone_chk CHECK (phone ~ '^(\+84|0)[0-9]{9,10}$');

ALTER TABLE seller_profiles
  ADD CONSTRAINT seller_profiles_dealership_name_chk CHECK (
    seller_type <> 'DEALERSHIP'
    OR (showroom_name IS NOT NULL AND length(trim(showroom_name)) > 0)
  ),
  ADD CONSTRAINT seller_profiles_dealership_address_chk CHECK (
    seller_type <> 'DEALERSHIP'
    OR (showroom_address IS NOT NULL AND length(trim(showroom_address)) > 0)
  );

ALTER TABLE regional_fee_schedules
  ADD CONSTRAINT regional_fee_schedules_transfer_tax_rate_chk CHECK (
    transfer_tax_rate >= 0 AND transfer_tax_rate <= 1
  ),
  ADD CONSTRAINT regional_fee_schedules_non_negative_chk CHECK (
    license_plate_fee >= 0
    AND road_maintenance_fee >= 0
    AND inspection_fee >= 0
    AND civil_insurance_fee >= 0
  );

ALTER TABLE car_listings
  ADD CONSTRAINT car_listings_year_chk CHECK (manufacturing_year >= 1990),
  ADD CONSTRAINT car_listings_mileage_chk CHECK (mileage_odo >= 0),
  ADD CONSTRAINT car_listings_price_chk CHECK (asking_price > 0),
  ADD CONSTRAINT car_listings_title_chk CHECK (length(trim(title)) > 0),
  ADD CONSTRAINT car_listings_legal_status_chk CHECK (length(trim(legal_status)) > 0),
  ADD CONSTRAINT car_listings_rejected_reason_chk CHECK (
    status <> 'REJECTED'
    OR (rejection_reason IS NOT NULL AND length(trim(rejection_reason)) > 0)
  );

ALTER TABLE media_assets
  ADD CONSTRAINT media_assets_mime_chk CHECK (
    mime_type IN ('image/jpeg', 'image/png', 'image/webp')
  ),
  ADD CONSTRAINT media_assets_size_chk CHECK (
    size_bytes > 0 AND size_bytes <= 5242880
  );

ALTER TABLE car_images
  ADD CONSTRAINT car_images_sort_order_chk CHECK (sort_order BETWEEN 0 AND 14);

ALTER TABLE test_drive_appointments
  ADD CONSTRAINT appt_buyer_seller_chk CHECK (buyer_id <> seller_id),
  ADD CONSTRAINT appt_phone_chk CHECK (buyer_phone ~ '^(\+84|0)[0-9]{9,10}$'),
  ADD CONSTRAINT appt_decline_reason_chk CHECK (
    status <> 'DECLINED'
    OR (decline_reason IS NOT NULL AND length(trim(decline_reason)) > 0)
  ),
  ADD CONSTRAINT appt_cancel_reason_chk CHECK (
    status <> 'CANCELLED'
    OR (cancellation_reason IS NOT NULL AND cancelled_by IS NOT NULL)
  );

-- ============ PUBLIC SEARCH INDEXES (BR-01, NFR-01) ============
CREATE INDEX idx_listings_public_newest
  ON car_listings (published_at DESC)
  WHERE status IN ('AVAILABLE', 'RESERVED');

CREATE INDEX idx_listings_public_price
  ON car_listings (asking_price)
  WHERE status IN ('AVAILABLE', 'RESERVED');

CREATE INDEX idx_listings_public_odo
  ON car_listings (mileage_odo)
  WHERE status IN ('AVAILABLE', 'RESERVED');

CREATE INDEX idx_listings_make_model
  ON car_listings (make_id, model_id)
  WHERE status IN ('AVAILABLE', 'RESERVED');

CREATE INDEX idx_listings_province
  ON car_listings (province_id)
  WHERE status IN ('AVAILABLE', 'RESERVED');

CREATE INDEX idx_listings_body_type
  ON car_listings (body_type_id)
  WHERE status IN ('AVAILABLE', 'RESERVED');

CREATE INDEX idx_listings_year
  ON car_listings (manufacturing_year)
  WHERE status IN ('AVAILABLE', 'RESERVED');

CREATE INDEX idx_listings_search_trgm
  ON car_listings USING GIN (search_text gin_trgm_ops);

-- ============ BR-07 BOOKING GUARD ============
CREATE UNIQUE INDEX uq_appt_active_per_buyer_car
  ON test_drive_appointments (buyer_id, listing_id)
  WHERE status IN ('PENDING', 'CONFIRMED');

-- ============ ONE PRIMARY IMAGE PER LISTING ============
CREATE UNIQUE INDEX uq_car_images_primary
  ON car_images (listing_id)
  WHERE is_primary = true;

-- ============ SEARCH TEXT HELPER ============
CREATE OR REPLACE FUNCTION drivex_build_search_text(p_listing_id uuid)
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT lower(
    unaccent(
      concat_ws(
        ' ',
        l.title,
        mk.name,
        md.name,
        bt.name,
        p.name
      )
    )
  )
  FROM car_listings l
  JOIN makes mk ON mk.id = l.make_id
  JOIN models md ON md.id = l.model_id
  JOIN body_types bt ON bt.id = l.body_type_id
  JOIN provinces p ON p.id = l.province_id
  WHERE l.id = p_listing_id;
$$;
