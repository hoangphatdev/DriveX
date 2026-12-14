# Relational Database Schema & ERD: DriveX

## 1. Document Control & Conventions

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Database:** PostgreSQL `16.x`
- **ORM:** Prisma `6.x` (partial indexes/extensions via raw SQL migrations)
- **Architecture Version:** v2.0 (v1.0/v1.1 Accepted + five additive tables and KYC columns)
- **Document Status:** `LOCKED — Architect Signed-Off 2026-12-14`
- **Upstream:** `docs/planning/brd.md` (`BR-01`–`BR-22`, `NFR-01`–`NFR-14`), `docs/architecture/tech-stack.md`, `docs/architecture/system-architecture.md`

### 1.1. Conventions

| Concern | Convention |
| :--- | :--- |
| Primary keys | `uuid` with `gen_random_uuid()` (requires `pgcrypto`, enabled by default in PG 13+) |
| Timestamps | `timestamptz` (UTC storage); business dates evaluated in `Asia/Ho_Chi_Minh` |
| Money | `bigint` integer VND — **never** `float`/`numeric` for prices |
| Rates | `numeric(5,4)` (e.g., `0.0200` = 2%) |
| Naming | `snake_case` tables/columns; Prisma models `PascalCase` with `@@map`/`@map` |
| Enums | PostgreSQL native enums; API exposes the same uppercase values |
| Soft state | Master data uses `is_active`; no hard delete (`BR-10`) |
| Listing deletion | No delete in v1.0; `SOLD` is terminal, `DRAFT` remains until submitted |
| Search text | `car_listings.search_text` = unaccented lowercase concatenation of title/make/model/body/province |

### 1.2. Required Extensions

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS unaccent;   -- Vietnamese-insensitive search
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- trigram GIN index
```

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    PROVINCES ||--o{ USERS : "located_in"
    PROVINCES ||--|| REGIONAL_FEE_SCHEDULES : "has_fee_row"
    PROVINCES ||--o{ CAR_LISTINGS : "registered_in"

    MAKES ||--o{ MODELS : contains
    MAKES ||--o{ CAR_LISTINGS : classifies
    MODELS ||--o{ CAR_LISTINGS : specifies
    BODY_TYPES ||--o{ CAR_LISTINGS : categorizes

    USERS ||--o| SELLER_PROFILES : "has_seller_profile"
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ MEDIA_ASSETS : uploads
    USERS ||--o{ CAR_LISTINGS : sells
    USERS ||--o{ WISHLISTS : saves
    USERS ||--o{ TEST_DRIVE_APPOINTMENTS : books
    USERS ||--o{ TEST_DRIVE_APPOINTMENTS : "receives_as_seller"

    CAR_LISTINGS ||--o{ CAR_IMAGES : has
    MEDIA_ASSETS ||--o| CAR_IMAGES : "attached_as"
    CAR_LISTINGS ||--o{ WISHLISTS : "saved_in"
    CAR_LISTINGS ||--o{ TEST_DRIVE_APPOINTMENTS : receives

    USERS {
        uuid id PK
        varchar email UK
        varchar phone UK
        varchar password_hash
        varchar full_name
        enum role
        uuid province_id FK
        boolean is_active
        timestamptz created_at
    }

    SELLER_PROFILES {
        uuid user_id PK, FK
        enum seller_type
        varchar showroom_name
        varchar showroom_address
        varchar storefront_slug UK
        text bio
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        uuid replaced_by_id FK
    }

    PROVINCES {
        uuid id PK
        varchar code UK
        varchar name UK
        varchar slug UK
        boolean is_active
        smallint sort_order
    }

    MAKES {
        uuid id PK
        varchar name UK
        varchar slug UK
        boolean is_active
        smallint sort_order
    }

    MODELS {
        uuid id PK
        uuid make_id FK
        varchar name
        varchar slug
        boolean is_active
        smallint sort_order
    }

    BODY_TYPES {
        uuid id PK
        varchar name UK
        varchar slug UK
        boolean is_active
        smallint sort_order
    }

    REGIONAL_FEE_SCHEDULES {
        uuid id PK
        uuid province_id FK_UK
        numeric transfer_tax_rate
        bigint license_plate_fee
        bigint road_maintenance_fee
        bigint inspection_fee
        bigint civil_insurance_fee
        date effective_from
        uuid updated_by FK
    }

    CAR_LISTINGS {
        uuid id PK
        uuid seller_id FK
        uuid make_id FK
        uuid model_id FK
        uuid body_type_id FK
        uuid province_id FK
        varchar title
        smallint manufacturing_year
        int mileage_odo
        enum transmission
        enum fuel_type
        varchar exterior_color
        varchar origin
        bigint asking_price
        text legal_status
        enum status
        text rejection_reason
        text search_text
        timestamptz published_at
        timestamptz sold_at
        uuid approved_by FK
    }

    MEDIA_ASSETS {
        uuid id PK
        uuid owner_id FK
        varchar storage_key UK
        varchar mime_type
        int size_bytes
        int width
        int height
        enum status
    }

    CAR_IMAGES {
        uuid id PK
        uuid listing_id FK
        uuid media_id FK, UK
        smallint sort_order
        boolean is_primary
    }

    WISHLISTS {
        uuid buyer_id PK, FK
        uuid listing_id PK, FK
        timestamptz created_at
    }

    TEST_DRIVE_APPOINTMENTS {
        uuid id PK
        uuid listing_id FK
        uuid buyer_id FK
        uuid seller_id FK
        date scheduled_date
        enum time_slot
        varchar buyer_name
        varchar buyer_phone
        text note
        enum status
        text decline_reason
        text cancellation_reason
        enum cancelled_by
        timestamptz confirmed_at
        timestamptz completed_at
    }
```

---

## 3. Enum Definitions

| Enum | Values | Notes |
| :--- | :--- | :--- |
| `user_role` | `BUYER`, `INDIVIDUAL_SELLER`, `DEALER`, `ADMIN` | Guest is not persisted (`BR-09`) |
| `seller_type` | `INDIVIDUAL`, `DEALERSHIP` | `DEALERSHIP` ⇔ `user_role = DEALER` |
| `listing_status` | `DRAFT`, `PENDING_APPROVAL`, `REJECTED`, `AVAILABLE`, `RESERVED`, `SOLD` | Locked BRD §4.1 |
| `transmission` | `AT`, `MT` | |
| `fuel_type` | `GASOLINE`, `DIESEL`, `HYBRID`, `ELECTRIC` | |
| `media_status` | `PENDING`, `ATTACHED` | Orphan cleanup uses `PENDING` + age > 24h |
| `appointment_status` | `PENDING`, `CONFIRMED`, `DECLINED`, `COMPLETED`, `CANCELLED` | No `RESCHEDULED` in v1.0 |
| `appointment_slot` | `SLOT_09_00_10_30`, `SLOT_14_00_15_30`, `SLOT_16_00_17_30` | Matches prototype `TIME_SLOTS` |
| `cancelled_by` | `BUYER`, `SYSTEM` | Seller declines `PENDING`; never cancels `CONFIRMED` |

---

## 4. Table Specifications

### 4.1. `provinces`

- **Purpose:** Vietnamese administrative catalog for listings, user location, filters, and fee mapping (`FR-12`, `BR-06`).
- **Columns:** `id uuid PK` · `code varchar(10) UNIQUE NOT NULL` · `name varchar(120) UNIQUE NOT NULL` · `slug varchar(140) UNIQUE NOT NULL` · `is_active boolean NOT NULL DEFAULT true` · `sort_order smallint NOT NULL DEFAULT 0` · `created_at` · `updated_at`.
- **Rules:** Never hard-deleted (`BR-10`). Inactive provinces remain resolvable for historical listings but are hidden from new forms/filters.

### 4.2. `makes` / `body_types`

- **Purpose:** Standardized vehicle brand and body style catalogs (`FR-04`, `FR-12`).
- **Columns:** `id uuid PK` · `name varchar(120) UNIQUE NOT NULL` · `slug varchar(140) UNIQUE NOT NULL` · `is_active boolean NOT NULL DEFAULT true` · `sort_order smallint NOT NULL DEFAULT 0` · timestamps.
- **Rules:** Soft-deactivate only. Renaming refreshes `search_text` of referenced listings in the same transaction.

### 4.3. `models`

- **Purpose:** Dependent model catalog filtered by Make (`FR-04`).
- **Columns:** `id uuid PK` · `make_id uuid NOT NULL FK → makes(id) ON DELETE RESTRICT` · `name varchar(120) NOT NULL` · `slug varchar(140) NOT NULL` · `is_active` · `sort_order` · timestamps.
- **Constraints:** `UNIQUE (make_id, slug)`; `UNIQUE (make_id, name)`.
- **Rules:** A listing's `model_id` must belong to its `make_id` (service invariant + validation).

### 4.4. `users`

- **Purpose:** All platform accounts (`FR-01`, `FR-02`, `BR-09`).
- **Columns:** `id uuid PK` · `email varchar(255) UNIQUE NOT NULL` · `phone varchar(20) UNIQUE NOT NULL` · `password_hash varchar(255) NOT NULL` · `full_name varchar(120) NOT NULL` · `role user_role NOT NULL` · `province_id uuid NULL FK → provinces(id) ON DELETE RESTRICT` · `is_active boolean NOT NULL DEFAULT true` · `last_login_at timestamptz NULL` · timestamps.
- **Constraints:**
  - `CHECK (email = lower(email))`
  - `CHECK (phone ~ '^(\+84|0)[0-9]{9,10}$')`
  - `role` is immutable after creation (no update endpoint).
- **Indexes:** `UNIQUE(email)`, `UNIQUE(phone)`, `idx_users_role_active (role, is_active)`.

### 4.5. `seller_profiles`

- **Purpose:** Seller/dealership public identity and storefront (`FR-03`).
- **Columns:** `user_id uuid PK FK → users(id) ON DELETE CASCADE` · `seller_type seller_type NOT NULL` · `showroom_name varchar(160) NULL` · `showroom_address text NULL` · `storefront_slug varchar(180) UNIQUE NOT NULL` · `bio text NULL` · timestamps.
- **Constraints:**
  - `CHECK (seller_type <> 'DEALERSHIP' OR (showroom_name IS NOT NULL AND length(trim(showroom_name)) > 0))`
  - `CHECK (seller_type <> 'DEALERSHIP' OR (showroom_address IS NOT NULL AND length(trim(showroom_address)) > 0))`
- **Rules:** One profile per seller account; buyers/admins have none.

### 4.6. `refresh_tokens`

- **Purpose:** Refresh-token rotation and revocation (`NFR-03`).
- **Columns:** `id uuid PK` · `user_id uuid FK → users(id) ON DELETE CASCADE` · `token_hash char(64) UNIQUE NOT NULL` (SHA-256 hex) · `expires_at timestamptz NOT NULL` · `revoked_at timestamptz NULL` · `replaced_by_id uuid NULL FK → refresh_tokens(id) ON DELETE SET NULL` · `user_agent varchar(300) NULL` · `ip inet NULL` · `created_at`.
- **Indexes:** `idx_refresh_user_active (user_id, revoked_at)`, `idx_refresh_expires (expires_at)`.
- **Rules:** Rotation revokes the old row and links `replaced_by_id`; reuse of a revoked token revokes all active tokens for that user.

### 4.7. `regional_fee_schedules`

- **Purpose:** Vietnam on-road cost parameters per province (`BR-06`, `FR-12`).
- **Columns:** `id uuid PK` · `province_id uuid UNIQUE NOT NULL FK → provinces(id) ON DELETE RESTRICT` · `transfer_tax_rate numeric(5,4) NOT NULL DEFAULT 0.0200` · `license_plate_fee bigint NOT NULL` · `road_maintenance_fee bigint NOT NULL` · `inspection_fee bigint NOT NULL` · `civil_insurance_fee bigint NOT NULL` · `effective_from date NOT NULL DEFAULT CURRENT_DATE` · `updated_by uuid NULL FK → users(id) ON DELETE SET NULL` · timestamps.
- **Constraints:**
  - `CHECK (transfer_tax_rate >= 0 AND transfer_tax_rate <= 1)`
  - `CHECK (license_plate_fee >= 0 AND road_maintenance_fee >= 0 AND inspection_fee >= 0 AND civil_insurance_fee >= 0)`
- **Formula (implemented in `on-road-cost.service.ts`):**
  `total = asking_price + ROUND(asking_price * transfer_tax_rate) + license_plate_fee + road_maintenance_fee + inspection_fee + civil_insurance_fee`
- **Fallback:** missing row → defaults `0.02 / 20,000,000 (HN,HCMC) or 1,000,000 / 1,560,000 / 340,000 / 480,700` with `fallbackApplied = true`.

### 4.8. `car_listings`

- **Purpose:** Core inventory, moderation state, and search (`FR-04`–`FR-07`).
- **Columns:** `id uuid PK` · `seller_id uuid NOT NULL FK → users(id) ON DELETE RESTRICT` · `make_id uuid NOT NULL FK → makes(id) ON DELETE RESTRICT` · `model_id uuid NOT NULL FK → models(id) ON DELETE RESTRICT` · `body_type_id uuid NOT NULL FK → body_types(id) ON DELETE RESTRICT` · `province_id uuid NOT NULL FK → provinces(id) ON DELETE RESTRICT` · `title varchar(200) NOT NULL` · `description text NULL` · `manufacturing_year smallint NOT NULL` · `mileage_odo integer NOT NULL` · `transmission transmission NOT NULL` · `fuel_type fuel_type NOT NULL` · `exterior_color varchar(50) NULL` · `origin varchar(100) NULL` · `asking_price bigint NOT NULL` · `legal_status text NOT NULL` · `status listing_status NOT NULL DEFAULT 'DRAFT'` · `rejection_reason text NULL` · `search_text text NOT NULL DEFAULT ''` · `submitted_at timestamptz NULL` · `approved_at timestamptz NULL` · `published_at timestamptz NULL` · `sold_at timestamptz NULL` · `approved_by uuid NULL FK → users(id) ON DELETE SET NULL` · timestamps.
- **Check constraints:**
  - `CHECK (manufacturing_year >= 1990)` — upper bound (`<= current year`) is enforced in the service layer so the constraint stays immutable across backup/restore and year rollover
  - `CHECK (mileage_odo >= 0)`
  - `CHECK (asking_price > 0)`
  - `CHECK (length(trim(title)) > 0)`
  - `CHECK (length(trim(legal_status)) > 0)`
  - `CHECK (status <> 'REJECTED' OR (rejection_reason IS NOT NULL AND length(trim(rejection_reason)) > 0))`
- **Application invariants:**
  - `model_id` belongs to `make_id`.
  - Master data referenced must be active **at submission** (historical/inactive remains readable).
  - `3 ≤ photo_count ≤ 15` at `SUBMIT` and at Admin approval; drafts may have fewer.
  - Individual Seller: `COUNT(status='AVAILABLE') ≤ 3` at submit/unreserve/approve (`BR-03`).
  - `SOLD` is immutable for specs/price (`BR-04`).
  - `PENDING_APPROVAL` is read-only to sellers (no edit endpoint allowed).
- **Indexes:** see §5.

### 4.9. `media_assets`

- **Purpose:** Uploaded image metadata; decouples upload from listing creation (`FR-04`, `NFR-05`).
- **Columns:** `id uuid PK` · `owner_id uuid NOT NULL FK → users(id) ON DELETE CASCADE` · `storage_key varchar(300) UNIQUE NOT NULL` · `mime_type varchar(50) NOT NULL` · `size_bytes integer NOT NULL` · `width integer NULL` · `height integer NULL` · `status media_status NOT NULL DEFAULT 'PENDING'` · `created_at`.
- **Constraints:** `CHECK (mime_type IN ('image/jpeg','image/png','image/webp'))`; `CHECK (size_bytes > 0 AND size_bytes <= 5242880)`.
- **Rules:** Owner-only attach; `PENDING` older than 24h is cleaned by an infrastructure job.

### 4.10. `car_images`

- **Purpose:** Ordered gallery per listing; enforces one primary image (`FR-04`, `BR-02`).
- **Columns:** `id uuid PK` · `listing_id uuid NOT NULL FK → car_listings(id) ON DELETE CASCADE` · `media_id uuid NOT NULL UNIQUE FK → media_assets(id) ON DELETE RESTRICT` · `sort_order smallint NOT NULL` · `is_primary boolean NOT NULL DEFAULT false` · `created_at`.
- **Constraints:**
  - `UNIQUE (listing_id, sort_order)`
  - `CHECK (sort_order BETWEEN 0 AND 14)`
  - Partial unique: `UNIQUE (listing_id) WHERE is_primary`
  - `media_id` unique → one asset cannot be attached to two listings.

### 4.11. `wishlists`

- **Purpose:** Buyer saved vehicles (`FR-08`, `BR-11`).
- **Columns:** `buyer_id uuid NOT NULL FK → users(id) ON DELETE CASCADE` · `listing_id uuid NOT NULL FK → car_listings(id) ON DELETE CASCADE` · `created_at`.
- **PK:** `(buyer_id, listing_id)`.
- **Rules:** Only `BUYER` role; `POST` is idempotent (`ON CONFLICT DO NOTHING`); listing may later become `SOLD` and must remain visible in the wishlist.

### 4.12. `test_drive_appointments`

- **Purpose:** Buyer viewing/test-drive requests and seller lead management (`FR-09`, `FR-10`, `BR-07`, `BR-08`).
- **Columns:** `id uuid PK` · `listing_id uuid NOT NULL FK → car_listings(id) ON DELETE RESTRICT` · `buyer_id uuid NOT NULL FK → users(id) ON DELETE RESTRICT` · `seller_id uuid NOT NULL FK → users(id) ON DELETE RESTRICT` · `scheduled_date date NOT NULL` · `time_slot appointment_slot NOT NULL` · `buyer_name varchar(120) NOT NULL` · `buyer_phone varchar(20) NOT NULL` · `note text NULL` · `status appointment_status NOT NULL DEFAULT 'PENDING'` · `decline_reason text NULL` · `cancellation_reason text NULL` · `cancelled_by cancelled_by NULL` · `confirmed_at timestamptz NULL` · `completed_at timestamptz NULL` · timestamps.
- **Constraints:**
  - `CHECK (buyer_id <> seller_id)`
  - `CHECK (buyer_phone ~ '^(\+84|0)[0-9]{9,10}$')`
  - `CHECK (status <> 'DECLINED' OR (decline_reason IS NOT NULL AND length(trim(decline_reason)) > 0))`
  - `CHECK (status <> 'CANCELLED' OR (cancellation_reason IS NOT NULL AND cancelled_by IS NOT NULL))`
- **Partial unique index (`BR-07`):**
  ```sql
  CREATE UNIQUE INDEX uq_appt_active_per_buyer_car
    ON test_drive_appointments (buyer_id, listing_id)
    WHERE status IN ('PENDING','CONFIRMED');
  ```
- **Rules:** `seller_id` is copied from the listing at creation for efficient seller queries; listing seller is immutable, so it cannot drift. No slot-level exclusivity across different buyers (documented decision O-2).

---

## 5. Index Strategy & DDL

### 5.1. Public Search Indexes (`BR-01`, `NFR-01`)

```sql
-- 7 partial B-tree indexes scoped to the only two publicly visible states
CREATE INDEX idx_listings_public_newest
  ON car_listings (published_at DESC)
  WHERE status IN ('AVAILABLE','RESERVED');

CREATE INDEX idx_listings_public_price
  ON car_listings (asking_price)
  WHERE status IN ('AVAILABLE','RESERVED');

CREATE INDEX idx_listings_public_odo
  ON car_listings (mileage_odo)
  WHERE status IN ('AVAILABLE','RESERVED');

CREATE INDEX idx_listings_make_model
  ON car_listings (make_id, model_id)
  WHERE status IN ('AVAILABLE','RESERVED');

CREATE INDEX idx_listings_province
  ON car_listings (province_id)
  WHERE status IN ('AVAILABLE','RESERVED');

CREATE INDEX idx_listings_body_type
  ON car_listings (body_type_id)
  WHERE status IN ('AVAILABLE','RESERVED');

CREATE INDEX idx_listings_year
  ON car_listings (manufacturing_year)
  WHERE status IN ('AVAILABLE','RESERVED');

-- Keyword search (unaccented title + make + model + body + province)
CREATE INDEX idx_listings_search_trgm
  ON car_listings USING GIN (search_text gin_trgm_ops);
```

### 5.2. Operational Indexes

```sql
CREATE INDEX idx_listings_seller_status
  ON car_listings (seller_id, status, updated_at DESC);

CREATE INDEX idx_listings_status_submitted
  ON car_listings (status, submitted_at ASC);

CREATE INDEX idx_listings_approved_by
  ON car_listings (approved_by)
  WHERE approved_by IS NOT NULL;

CREATE INDEX idx_appt_seller
  ON test_drive_appointments (seller_id, status, scheduled_date);

CREATE INDEX idx_appt_buyer
  ON test_drive_appointments (buyer_id, scheduled_date DESC);

CREATE INDEX idx_appt_listing
  ON test_drive_appointments (listing_id, status);

CREATE INDEX idx_wishlist_buyer
  ON wishlists (buyer_id, created_at DESC);

CREATE INDEX idx_media_owner_status
  ON media_assets (owner_id, status);

CREATE INDEX idx_car_images_listing_order
  ON car_images (listing_id, sort_order);

CREATE INDEX idx_models_make_active
  ON models (make_id, is_active, sort_order);

CREATE INDEX idx_makes_active ON makes (is_active, sort_order);
CREATE INDEX idx_body_types_active ON body_types (is_active, sort_order);
CREATE INDEX idx_provinces_active ON provinces (is_active, sort_order);
```

### 5.3. Booking Guard (`BR-07`)

```sql
CREATE UNIQUE INDEX uq_appt_active_per_buyer_car
  ON test_drive_appointments (buyer_id, listing_id)
  WHERE status IN ('PENDING','CONFIRMED');
```

### 5.4. Image Constraints

```sql
-- UNIQUE (listing_id, sort_order) is declared inline on the table
CREATE UNIQUE INDEX uq_car_images_primary
  ON car_images (listing_id)
  WHERE is_primary = true;
```

### 5.5. Search Text Maintenance

`search_text` is written by `listings.service` on create/update:

```ts
searchText = normalize(
  [title, makeName, modelName, bodyTypeName, provinceName].join(' ')
); // normalize = unaccent(lower(...)), collapse whitespace
```

When Admin renames a referenced Make/Model/Body Type/Province, the same transaction runs:

```sql
UPDATE car_listings l
   SET search_text = drivex_build_search_text(l.id)
 WHERE l.make_id = $1;  -- or model/body/province scope
```

> A SQL helper `drivex_build_search_text(uuid)` is created in a raw migration to keep the logic identical between service and bulk refresh.

---

## 6. Full DDL (Reference)

```sql
-- ============ ENUMS ============
CREATE TYPE user_role AS ENUM ('BUYER','INDIVIDUAL_SELLER','DEALER','ADMIN');
CREATE TYPE seller_type AS ENUM ('INDIVIDUAL','DEALERSHIP');
CREATE TYPE listing_status AS ENUM ('DRAFT','PENDING_APPROVAL','REJECTED','AVAILABLE','RESERVED','SOLD');
CREATE TYPE transmission AS ENUM ('AT','MT');
CREATE TYPE fuel_type AS ENUM ('GASOLINE','DIESEL','HYBRID','ELECTRIC');
CREATE TYPE media_status AS ENUM ('PENDING','ATTACHED');
CREATE TYPE appointment_status AS ENUM ('PENDING','CONFIRMED','DECLINED','COMPLETED','CANCELLED');
CREATE TYPE appointment_slot AS ENUM ('SLOT_09_00_10_30','SLOT_14_00_15_30','SLOT_16_00_17_30');
CREATE TYPE cancelled_by AS ENUM ('BUYER','SYSTEM');

-- ============ MASTER DATA ============
CREATE TABLE provinces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(10) NOT NULL UNIQUE,
  name varchar(120) NOT NULL UNIQUE,
  slug varchar(140) NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE makes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL UNIQUE,
  slug varchar(140) NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE body_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL UNIQUE,
  slug varchar(140) NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  make_id uuid NOT NULL REFERENCES makes(id) ON DELETE RESTRICT,
  name varchar(120) NOT NULL,
  slug varchar(140) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (make_id, slug),
  UNIQUE (make_id, name)
);

-- ============ ACCOUNTS ============
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL UNIQUE,
  phone varchar(20) NOT NULL UNIQUE,
  password_hash varchar(255) NOT NULL,
  full_name varchar(120) NOT NULL,
  role user_role NOT NULL,
  province_id uuid REFERENCES provinces(id) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (email = lower(email)),
  CHECK (phone ~ '^(\+84|0)[0-9]{9,10}$')
);

CREATE TABLE seller_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  seller_type seller_type NOT NULL,
  showroom_name varchar(160),
  showroom_address text,
  storefront_slug varchar(180) NOT NULL UNIQUE,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (seller_type <> 'DEALERSHIP' OR (showroom_name IS NOT NULL AND length(trim(showroom_name)) > 0)),
  CHECK (seller_type <> 'DEALERSHIP' OR (showroom_address IS NOT NULL AND length(trim(showroom_address)) > 0))
);

CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  replaced_by_id uuid REFERENCES refresh_tokens(id) ON DELETE SET NULL,
  user_agent varchar(300),
  ip inet,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE regional_fee_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  province_id uuid NOT NULL UNIQUE REFERENCES provinces(id) ON DELETE RESTRICT,
  transfer_tax_rate numeric(5,4) NOT NULL DEFAULT 0.0200,
  license_plate_fee bigint NOT NULL,
  road_maintenance_fee bigint NOT NULL,
  inspection_fee bigint NOT NULL,
  civil_insurance_fee bigint NOT NULL,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (transfer_tax_rate >= 0 AND transfer_tax_rate <= 1),
  CHECK (license_plate_fee >= 0 AND road_maintenance_fee >= 0
         AND inspection_fee >= 0 AND civil_insurance_fee >= 0)
);

-- ============ INVENTORY ============
CREATE TABLE car_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  make_id uuid NOT NULL REFERENCES makes(id) ON DELETE RESTRICT,
  model_id uuid NOT NULL REFERENCES models(id) ON DELETE RESTRICT,
  body_type_id uuid NOT NULL REFERENCES body_types(id) ON DELETE RESTRICT,
  province_id uuid NOT NULL REFERENCES provinces(id) ON DELETE RESTRICT,
  title varchar(200) NOT NULL,
  description text,
  manufacturing_year smallint NOT NULL,
  mileage_odo integer NOT NULL,
  transmission transmission NOT NULL,
  fuel_type fuel_type NOT NULL,
  exterior_color varchar(50),
  origin varchar(100),
  asking_price bigint NOT NULL,
  legal_status text NOT NULL,
  status listing_status NOT NULL DEFAULT 'DRAFT',
  rejection_reason text,
  search_text text NOT NULL DEFAULT '',
  submitted_at timestamptz,
  approved_at timestamptz,
  published_at timestamptz,
  sold_at timestamptz,
  approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (manufacturing_year >= 1990), -- upper bound enforced in service (BR-02)
  CHECK (mileage_odo >= 0),
  CHECK (asking_price > 0),
  CHECK (length(trim(title)) > 0),
  CHECK (length(trim(legal_status)) > 0),
  CHECK (status <> 'REJECTED' OR (rejection_reason IS NOT NULL AND length(trim(rejection_reason)) > 0))
);

CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  storage_key varchar(300) NOT NULL UNIQUE,
  mime_type varchar(50) NOT NULL,
  size_bytes integer NOT NULL,
  width integer,
  height integer,
  status media_status NOT NULL DEFAULT 'PENDING',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (mime_type IN ('image/jpeg','image/png','image/webp')),
  CHECK (size_bytes > 0 AND size_bytes <= 5242880)
);

CREATE TABLE car_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE CASCADE,
  media_id uuid NOT NULL UNIQUE REFERENCES media_assets(id) ON DELETE RESTRICT,
  sort_order smallint NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, sort_order),
  CHECK (sort_order BETWEEN 0 AND 14)
);

-- ============ ENGAGEMENT ============
CREATE TABLE wishlists (
  buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (buyer_id, listing_id)
);

CREATE TABLE test_drive_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  seller_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  scheduled_date date NOT NULL,
  time_slot appointment_slot NOT NULL,
  buyer_name varchar(120) NOT NULL,
  buyer_phone varchar(20) NOT NULL,
  note text,
  status appointment_status NOT NULL DEFAULT 'PENDING',
  decline_reason text,
  cancellation_reason text,
  cancelled_by cancelled_by,
  confirmed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (buyer_id <> seller_id),
  CHECK (buyer_phone ~ '^(\+84|0)[0-9]{9,10}$'),
  CHECK (status <> 'DECLINED' OR (decline_reason IS NOT NULL AND length(trim(decline_reason)) > 0)),
  CHECK (status <> 'CANCELLED' OR (cancellation_reason IS NOT NULL AND cancelled_by IS NOT NULL))
);
```

---

## 7. Prisma Modeling Notes

```prisma
model CarListing {
  id               String        @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  sellerId         String        @map("seller_id") @db.Uuid
  makeId           String        @map("make_id") @db.Uuid
  modelId          String        @map("model_id") @db.Uuid
  bodyTypeId       String        @map("body_type_id") @db.Uuid
  provinceId       String        @map("province_id") @db.Uuid
  title            String        @db.VarChar(200)
  description      String?
  manufacturingYear Int          @map("manufacturing_year") @db.SmallInt
  mileageOdo       Int           @map("mileage_odo")
  transmission     Transmission
  fuelType         FuelType      @map("fuel_type")
  exteriorColor    String?       @map("exterior_color") @db.VarChar(50)
  origin           String?       @db.VarChar(100)
  askingPrice      BigInt        @map("asking_price")
  legalStatus      String        @map("legal_status")
  status           ListingStatus @default(DRAFT)
  rejectionReason  String?       @map("rejection_reason")
  searchText       String        @default("") @map("search_text")
  submittedAt      DateTime?     @map("submitted_at") @db.Timestamptz(6)
  approvedAt       DateTime?     @map("approved_at") @db.Timestamptz(6)
  publishedAt      DateTime?     @map("published_at") @db.Timestamptz(6)
  soldAt           DateTime?     @map("sold_at") @db.Timestamptz(6)
  approvedBy       String?       @map("approved_by") @db.Uuid
  createdAt        DateTime      @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime      @updatedAt @map("updated_at") @db.Timestamptz(6)

  seller           User          @relation("SellerListings", fields: [sellerId], references: [id])
  make             Make          @relation(fields: [makeId], references: [id])
  model            Model         @relation(fields: [modelId], references: [id])
  bodyType         BodyType      @relation(fields: [bodyTypeId], references: [id])
  province         Province      @relation(fields: [provinceId], references: [id])
  images           CarImage[]
  appointments     TestDriveAppointment[]
  wishlists        Wishlist[]

  @@map("car_listings")
  // Performance indexes (including the 7 partial search indexes) are declared in
  // the raw SQL migration so predicates and partial scopes stay together.
}
```

- **BigInt serialization:** `asking_price` is `BigInt` in Prisma. A response interceptor converts `BigInt` to `Number` (safe: VND values < 2^53). Never return raw `BigInt` from controllers.
- **Partial indexes** (`uq_appt_active_per_buyer_car`, `uq_car_images_primary`, 7 public search indexes) are **not** representable in `schema.prisma`; they live in `prisma/migrations/*_raw_constraints/migration.sql`.
- **Enums** are generated by Prisma with uppercase values matching the DB enums; do not use `@map` that changes casing.
- **Timestamps:** use `@db.Timestamptz(6)` consistently.

---

## 8. Master Data Seed Specification

### 8.1. Provinces & Fees

- Seed all **63** Vietnamese provinces/cities; `is_active = true`; `sort_order` by region then name.
- One `regional_fee_schedules` row per province:
  - `transfer_tax_rate = 0.0200`
  - `license_plate_fee = 20000000` for `Hà Nội` and `TP. Hồ Chí Minh`; `1000000` for all others
  - `road_maintenance_fee = 1560000`
  - `inspection_fee = 340000`
  - `civil_insurance_fee = 480700`
  - `effective_from = 2026-01-01`
- Values match `apps/prototype/src/data/mockData.js` so the prototype and production API produce identical estimates.

### 8.2. Vehicle Catalog (prototype parity)

| Make | Models |
| :--- | :--- |
| Toyota | Camry, Corolla Cross, Vios |
| Mazda | CX-5, Mazda3 |
| Hyundai | Accent, Tucson |
| Honda | CR-V, City |
| VinFast | VF8, Lux A2.0 |
| Ford | Everest, Ranger |
| Kia | Seltos |
| Mitsubishi | Xpander |

**Body Types:** `Sedan`, `SUV / Crossover`, `Hatchback`, `MPV`, `Pickup`.

### 8.3. Accounts

- Platform Admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`; role `ADMIN`; no seller profile.
- Optional demo data (buyer, individual seller, dealership) **only** when `SEED_DEMO=true`; never in production.
- No API endpoint can create an `ADMIN` account.

---

## 9. Query Patterns & Performance Validation

| Query | Access path |
| :--- | :--- |
| Public search | `idx_listings_public_*` partial indexes + GIN trigram; `LIMIT/OFFSET` |
| Listing detail | PK lookup + `car_images` by `idx_car_images_listing_order` |
| Seller dashboard | `idx_listings_seller_status` |
| Seller KPI counts | `GROUP BY status` on `(seller_id, status)` index |
| Moderation queue | `idx_listings_status_submitted` (`PENDING_APPROVAL` ASC) |
| Buyer appointments | `idx_appt_buyer` |
| Seller appointments | `idx_appt_seller` |
| Wishlist | `idx_wishlist_buyer` + PK join |
| On-road cost | `regional_fee_schedules.province_id` unique |
| Duplicate booking check | `uq_appt_active_per_buyer_car` (index-only) |

**Benchmark protocol (`NFR-01`):**

1. Seed 10,000 `AVAILABLE` listings across 63 provinces, 8 makes, 15 models.
2. Run each filter combination (single filter, 3-filter, keyword + 3 filters, each sort) 100×.
3. Record p50/p95; target **p95 < 500 ms**.
4. `EXPLAIN (ANALYZE, BUFFERS)` must show index scans on `idx_listings_public_*` / `idx_listings_search_trgm`, no sequential scan on `car_listings`.

---

## 10. Data Lifecycle & Retention

| Data | Policy |
| :--- | :--- |
| `car_listings` | Never hard-deleted in v1.0; `SOLD` terminal; `DRAFT` retained until submitted |
| `car_images` | Deleted only when the listing is deleted (not exposed) or an image is replaced during edit |
| `media_assets` | `PENDING` > 24h → delete file + row (cleanup job); `ATTACHED` retained |
| `wishlists` | Removed by buyer; cascades if listing is deleted (not exposed) |
| `test_drive_appointments` | Retained permanently for history; terminal states only |
| `refresh_tokens` | Delete expired/revoked rows older than 30 days |
| Master data | Never hard-deleted; `is_active = false` (`BR-10`) |
| Users | No delete endpoint; `is_active` reserved for ops suspension |

---

## 11. Traceability: Rules → Schema

| Rule / NFR | Schema enforcement |
| :--- | :--- |
| `BR-01` Public visibility | Partial indexes on `status IN ('AVAILABLE','RESERVED')`; status enum; service visibility rules for detail |
| `BR-02` Specs & media | CHECKs (`year`, `odo`, `price`, non-empty title/legal), `car_images` 3–15 at submit, `media_assets` MIME/size CHECKs |
| `BR-03` Seller quota | Service count under `users` row lock; no DB cap (dynamic by role) |
| `BR-04` Re-approval | `listing_status` + service field diff; `PENDING_APPROVAL`/`SOLD` edit guards |
| `BR-05` Mandatory reasons | CHECK on `rejection_reason` for `REJECTED`; CHECK on `decline_reason` for `DECLINED` |
| `BR-06` On-road cost | `regional_fee_schedules` (one row/province, rate/fee CHECKs) |
| `BR-07` Booking guard | Partial unique index `uq_appt_active_per_buyer_car` + service status check |
| `BR-08` Atomic cascade | FK integrity + transaction in service; `cancelled_by='SYSTEM'` |
| `BR-09` RBAC | `user_role` enum; unique email/phone; immutable role; seller profile CHECKs |
| `BR-10` Soft deactivate | `is_active` on master data; FK `ON DELETE RESTRICT`; no DELETE endpoint |
| `BR-11` Wishlist | PK `(buyer_id, listing_id)`; listing status joined for `SOLD` badge |
| `BR-12` VND formatting | `bigint` integer VND; no decimals |
| `NFR-01` Search < 500ms | 7 partial B-tree + GIN trigram + operational indexes |
| `NFR-04` Zero orphaned bookings | Transaction + row lock; verified by integration test |
| `NFR-05` Media hygiene | `media_assets` MIME/size CHECKs + server-side magic-byte validation |

---

## 12. v1.1 Additive Schema (Two New Tables)

`listing_status` and `appointment_status` remain exactly as defined in §3; report and alert states are new, independent enums. **`CH-07`** adds one nullable column to `car_listings`: `previous_asking_price BIGINT` (migration `20261214113107_previous_asking_price`), set when a Seller critically edits `asking_price` on an `AVAILABLE`/`RESERVED` listing and cleared on Admin approval. No v1.0 enum, constraint, or endpoint is altered.

### 12.1 ERD delta

```mermaid
erDiagram
    USERS ||--o{ LISTING_REPORTS : "submits (reporter_id)"
    USERS ||--o{ LISTING_REPORTS : "resolves (resolved_by)"
    CAR_LISTINGS ||--o{ LISTING_REPORTS : "reported listing"
    USERS ||--o{ PRICE_DROP_ALERTS : "notified buyer"
    CAR_LISTINGS ||--o{ PRICE_DROP_ALERTS : "price change"

    LISTING_REPORTS {
        uuid id PK
        uuid reporter_id FK
        uuid listing_id FK
        enum reason_category "STALE_SOLD | WRONG_SPECS | SUSPECTED_FRAUD"
        text note
        enum status "OPEN | RESOLVED"
        enum resolution_action "DISMISS | REQUEUE | REJECT"
        text resolution_reason
        uuid resolved_by FK
        timestamptz resolved_at
        timestamptz created_at
    }
    PRICE_DROP_ALERTS {
        uuid id PK
        uuid buyer_id FK
        uuid listing_id FK
        bigint old_price
        bigint new_price
        uuid approval_event_id "idempotency key"
        enum status "UNREAD | READ"
        timestamptz created_at
        timestamptz read_at
    }
```

### 12.2 New enums

| Enum | Values | Notes |
| :--- | :--- | :--- |
| `report_reason_category` | `STALE_SOLD`, `WRONG_SPECS`, `SUSPECTED_FRAUD` | Mandatory category (`BR-14`) |
| `report_status` | `OPEN`, `RESOLVED` | No delete; history preserved (`BR-10`) |
| `report_resolution_action` | `DISMISS`, `REQUEUE`, `REJECT` | `REQUEUE` → listing `PENDING_APPROVAL`; `REJECT` → `REJECTED` with reason |
| `price_alert_status` | `UNREAD`, `READ` | Dedupe while unread (`BR-16`) |

### 12.3 Table specs & constraints

**`listing_reports`**
- FK `reporter_id → users(id)`, `resolved_by → users(id)`, `listing_id → car_listings(id)`, all `ON DELETE RESTRICT` (`BR-10`).
- `CHECK (new report requires non-null reason_category)` enforced by `NOT NULL`.
- `CHECK (status = 'OPEN' OR (status = 'RESOLVED' AND resolution_action IS NOT NULL AND resolved_at IS NOT NULL))`.
- `CHECK (resolution_action <> 'REJECT' OR (resolution_reason IS NOT NULL AND LENGTH(TRIM(resolution_reason)) > 0))` (`BR-05`).
- Partial unique: `uq_report_open_per_buyer_listing ON listing_reports (reporter_id, listing_id) WHERE status = 'OPEN'` (`BR-14`).
- Queue index: `idx_reports_status_created ON listing_reports (status, created_at)` for the 24h SLA queue.

**`price_drop_alerts`**
- FK `buyer_id → users(id)`, `listing_id → car_listings(id)`, `ON DELETE RESTRICT`.
- `CHECK (new_price < old_price)` (`BR-16`).
- Prices are `bigint` integer VND (`BR-12`).
- Partial unique: `uq_alert_unread_per_event ON price_drop_alerts (buyer_id, listing_id, approval_event_id) WHERE status = 'UNREAD'` (dedupe).
- Read index: `idx_alerts_buyer_status ON price_drop_alerts (buyer_id, status, created_at DESC)`.

### 12.4 Reference DDL (additive migration)

```sql
CREATE TYPE report_reason_category AS ENUM ('STALE_SOLD','WRONG_SPECS','SUSPECTED_FRAUD');
CREATE TYPE report_status AS ENUM ('OPEN','RESOLVED');
CREATE TYPE report_resolution_action AS ENUM ('DISMISS','REQUEUE','REJECT');
CREATE TYPE price_alert_status AS ENUM ('UNREAD','READ');

CREATE TABLE listing_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE RESTRICT,
  reason_category report_reason_category NOT NULL,
  note text,
  status report_status NOT NULL DEFAULT 'OPEN',
  resolution_action report_resolution_action,
  resolution_reason text,
  resolved_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_report_resolution CHECK (
    status = 'OPEN' OR (resolution_action IS NOT NULL AND resolved_at IS NOT NULL)
  ),
  CONSTRAINT ck_report_reject_reason CHECK (
    resolution_action <> 'REJECT' OR (resolution_reason IS NOT NULL AND length(btrim(resolution_reason)) > 0)
  )
);
CREATE UNIQUE INDEX uq_report_open_per_buyer_listing
  ON listing_reports (reporter_id, listing_id) WHERE status = 'OPEN';
CREATE INDEX idx_reports_status_created ON listing_reports (status, created_at);

CREATE TABLE price_drop_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE RESTRICT,
  old_price bigint NOT NULL CHECK (old_price > 0),
  new_price bigint NOT NULL CHECK (new_price > 0),
  approval_event_id uuid NOT NULL,
  status price_alert_status NOT NULL DEFAULT 'UNREAD',
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  CONSTRAINT ck_alert_price_drop CHECK (new_price < old_price)
);
CREATE UNIQUE INDEX uq_alert_unread_per_event
  ON price_drop_alerts (buyer_id, listing_id, approval_event_id) WHERE status = 'UNREAD';
CREATE INDEX idx_alerts_buyer_status ON price_drop_alerts (buyer_id, status, created_at DESC);
```

### 12.5 Traceability delta

| Rule / NFR | Schema mechanism |
| :--- | :--- |
| `BR-13` comparison | No new table; reuses §5 public indexes + `regional_fee_schedules` |
| `BR-14` report guard | `uq_report_open_per_buyer_listing`, `reason_category NOT NULL` |
| `BR-15` triage/audit | `resolution_action/reason/resolved_by/resolved_at`, no DELETE |
| `BR-16` alert dedupe | `uq_alert_unread_per_event`, `approval_event_id`, `ck_alert_price_drop` |
| `NFR-08` latency | Insert in the same approval transaction (`ADR-17`) |
| `BR-16` old price source | `car_listings.previous_asking_price` (`CH-07`), cleared on approval |

---

## 13. v2.0 Additive Schema (Five Tables + KYC Columns)

No v1.0/v1.1 table or enum is altered except the additive `seller_profiles.kyc_*` columns. `listing_status` and `appointment_status` remain exactly as defined in §3; deposit/inspection/KYC/chat states are new, independent enums.

### 13.1 ERD delta

```mermaid
erDiagram
    USERS ||--o{ ESCROW_DEPOSITS : "buyer pays"
    USERS ||--o{ ESCROW_DEPOSITS : "dealer receives"
    CAR_LISTINGS ||--o{ ESCROW_DEPOSITS : "reserved vehicle"
    ESCROW_DEPOSITS ||--|{ ESCROW_LEDGER_ENTRIES : "ledger"
    ESCROW_DEPOSITS ||--o{ INSPECTIONS : "inspected after hold"
    CAR_LISTINGS ||--o{ CHAT_THREADS : "listing thread"
    CHAT_THREADS ||--|{ CHAT_MESSAGES : "messages"

    ESCROW_DEPOSITS {
        uuid id PK
        uuid buyer_id FK
        uuid seller_id FK
        uuid listing_id FK
        uuid inspection_id FK
        bigint asking_price_snapshot
        bigint deposit_amount
        enum status "HELD | RELEASED | REFUNDED"
        timestamptz expires_at
        varchar payment_token_hash
        varchar gateway_ref
        uuid idempotency_key UK
        text decision_reason
        uuid decided_by FK
        timestamptz decided_at
    }
    ESCROW_LEDGER_ENTRIES {
        uuid id PK
        uuid deposit_id FK
        enum event_type "HOLD | RELEASE | REFUND"
        bigint amount
        uuid actor_id FK
        text reason
        varchar gateway_event_id UK
        timestamptz created_at
    }
    INSPECTIONS {
        uuid id PK
        uuid deposit_id FK
        uuid listing_id FK
        uuid buyer_id FK
        uuid seller_id FK
        varchar external_ref
        timestamptz scheduled_at
        enum status "SCHEDULED | COMPLETED | FAILED | EXPIRED"
        enum overall_result "PASS | FAIL"
        boolean accident_found
        boolean flood_found
        boolean odo_verified
        text findings
    }
    CHAT_THREADS {
        uuid id PK
        uuid listing_id FK
        uuid buyer_id FK
        uuid seller_id FK
        enum status "ACTIVE | CLOSED"
        timestamptz last_message_at
    }
    CHAT_MESSAGES {
        uuid id PK
        uuid thread_id FK
        uuid sender_id FK
        varchar body
        timestamptz read_at
        timestamptz created_at
    }
```

### 13.2 New enums

| Enum | Values | Notes |
| :--- | :--- | :--- |
| `deposit_status` | `HELD`, `RELEASED`, `REFUNDED` | Expiry transitions `HELD → REFUNDED` with system reason (`BR-18`) |
| `ledger_event_type` | `HOLD`, `RELEASE`, `REFUND` | Append-only (`BR-19`) |
| `inspection_status` | `SCHEDULED`, `COMPLETED`, `FAILED`, `EXPIRED` | `COMPLETED/FAILED` carry a structured result (`BR-20`) |
| `inspection_result` | `PASS`, `FAIL` | Only set with a terminal inspection |
| `kyc_status` | `NOT_SUBMITTED`, `PENDING`, `VERIFIED`, `REJECTED` | Lives on `seller_profiles` (`BR-22`) |
| `chat_thread_status` | `ACTIVE`, `CLOSED` | `CLOSED` (read-only) when listing is `Sold` (`BR-21`) |

### 13.3 Table specs & constraints

**`escrow_deposits`**
- FK `buyer_id/seller_id → users(id)`, `listing_id → car_listings(id)`, `decided_by → users(id)`, all `ON DELETE RESTRICT`; `inspection_id → inspections(id)` nullable, set/reused by the inspection flow.
- `CHECK (deposit_amount > 0 AND asking_price_snapshot > 0)`; amounts `bigint` VND (`BR-12`).
- `idempotency_key UNIQUE` (retry returns the existing hold, `BR-18`).
- Partial unique: `uq_deposit_held_per_buyer_listing ON escrow_deposits (buyer_id, listing_id) WHERE status = 'HELD'`.
- `CHECK (status = 'HELD' OR decided_at IS NOT NULL)`; refund requires `decision_reason` non-blank (app + CHECK for `REFUNDED`).
- Indexes: `(seller_id, status)`, `(status, expires_at)` for expiry sweep, `(buyer_id, created_at DESC)`.

**`escrow_ledger_entries`**
- FK `deposit_id → escrow_deposits(id) ON DELETE RESTRICT`; `CHECK (amount > 0)`.
- `gateway_event_id UNIQUE` (nullable for actor-initiated events; webhook events always set it) — exactly-once processing (`NFR-11`).
- No UPDATE/DELETE endpoint or repository method (`NFR-14`); index `(deposit_id, created_at)`.

**`inspections`**
- FK `deposit_id → escrow_deposits(id)`, `listing_id/buyer_id/seller_id` participants, all `ON DELETE RESTRICT`.
- Partial unique: one active (`SCHEDULED`) inspection per deposit.
- `CHECK (status NOT IN ('COMPLETED','FAILED') OR overall_result IS NOT NULL)`; index `(status, scheduled_at)` for SLA sweeps.
- Photos reuse `media_assets` (inspection evidence), validated exactly like listing media (`NFR-05`).

**`chat_threads` / `chat_messages`**
- `chat_threads`: `UNIQUE (buyer_id, seller_id, listing_id)`; index `(seller_id, last_message_at DESC)`, `(buyer_id, last_message_at DESC)`.
- `chat_messages`: `CHECK (length(body) BETWEEN 1 AND 1000)`; index `(thread_id, created_at)`; sender must be a thread participant (service check, `BR-21`).

**`seller_profiles` KYC columns (additive)**
- `kyc_status kyc_status NOT NULL DEFAULT 'NOT_SUBMITTED'`, `kyc_submitted_at`, `kyc_decided_by → users(id)`, `kyc_decided_at`, `kyc_decision_reason` (required when `REJECTED`, CHECK).
- Existing dealer rows migrate to `NOT_SUBMITTED`; seed marks demo dealers `VERIFIED` (`DEC-21`).

### 13.4 Reference DDL (additive migration)

```sql
CREATE TYPE deposit_status AS ENUM ('HELD','RELEASED','REFUNDED');
CREATE TYPE ledger_event_type AS ENUM ('HOLD','RELEASE','REFUND');
CREATE TYPE inspection_status AS ENUM ('SCHEDULED','COMPLETED','FAILED','EXPIRED');
CREATE TYPE inspection_result AS ENUM ('PASS','FAIL');
CREATE TYPE kyc_status AS ENUM ('NOT_SUBMITTED','PENDING','VERIFIED','REJECTED');
CREATE TYPE chat_thread_status AS ENUM ('ACTIVE','CLOSED');

ALTER TABLE seller_profiles
  ADD COLUMN kyc_status kyc_status NOT NULL DEFAULT 'NOT_SUBMITTED',
  ADD COLUMN kyc_submitted_at timestamptz,
  ADD COLUMN kyc_decided_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  ADD COLUMN kyc_decided_at timestamptz,
  ADD COLUMN kyc_decision_reason text;

CREATE TABLE escrow_deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  seller_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE RESTRICT,
  inspection_id uuid,
  asking_price_snapshot bigint NOT NULL CHECK (asking_price_snapshot > 0),
  deposit_amount bigint NOT NULL CHECK (deposit_amount > 0),
  status deposit_status NOT NULL DEFAULT 'HELD',
  expires_at timestamptz NOT NULL,
  payment_token_hash varchar NOT NULL,
  gateway_ref varchar,
  idempotency_key uuid NOT NULL UNIQUE,
  decision_reason text,
  decided_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_deposit_terminal CHECK (
    status = 'HELD' OR decided_at IS NOT NULL
  ),
  CONSTRAINT ck_deposit_refund_reason CHECK (
    status <> 'REFUNDED' OR (decision_reason IS NOT NULL AND length(btrim(decision_reason)) > 0)
  )
);
CREATE UNIQUE INDEX uq_deposit_held_per_buyer_listing
  ON escrow_deposits (buyer_id, listing_id) WHERE status = 'HELD';
CREATE INDEX idx_deposits_seller_status ON escrow_deposits (seller_id, status);
CREATE INDEX idx_deposits_expiry ON escrow_deposits (status, expires_at);

CREATE TABLE escrow_ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deposit_id uuid NOT NULL REFERENCES escrow_deposits(id) ON DELETE RESTRICT,
  event_type ledger_event_type NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  actor_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  reason text,
  gateway_event_id varchar UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ledger_deposit_created ON escrow_ledger_entries (deposit_id, created_at);

CREATE TABLE inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deposit_id uuid NOT NULL REFERENCES escrow_deposits(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  seller_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  external_ref varchar,
  scheduled_at timestamptz NOT NULL,
  status inspection_status NOT NULL DEFAULT 'SCHEDULED',
  overall_result inspection_result,
  accident_found boolean,
  flood_found boolean,
  odo_verified boolean,
  findings text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_inspection_result CHECK (
    status NOT IN ('COMPLETED','FAILED') OR overall_result IS NOT NULL
  )
);
CREATE UNIQUE INDEX uq_inspection_scheduled_per_deposit
  ON inspections (deposit_id) WHERE status = 'SCHEDULED';
CREATE INDEX idx_inspections_status_scheduled ON inspections (status, scheduled_at);

CREATE TABLE chat_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES car_listings(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  seller_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status chat_thread_status NOT NULL DEFAULT 'ACTIVE',
  last_message_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_chat_thread_participants UNIQUE (buyer_id, seller_id, listing_id)
);

CREATE TABLE chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES chat_threads(id) ON DELETE RESTRICT,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  body varchar(1000) NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_messages_thread_created ON chat_messages (thread_id, created_at);

ALTER TABLE escrow_deposits
  ADD CONSTRAINT escrow_deposits_inspection_id_fkey
  FOREIGN KEY (inspection_id) REFERENCES inspections(id) ON DELETE RESTRICT;
```

### 13.5 Traceability delta

| Rule / NFR | Schema mechanism |
| :--- | :--- |
| `BR-18` hold & cap | `uq_deposit_held_per_buyer_listing`, `idempotency_key UNIQUE`, amount CHECKs, `expires_at` index |
| `BR-19` escrow/ledger | `ck_deposit_terminal`, `ck_deposit_refund_reason`, `gateway_event_id UNIQUE`, append-only convention |
| `BR-20` inspection guard | `uq_inspection_scheduled_per_deposit`, `ck_inspection_result`, SLA index |
| `BR-21` chat scope | `uq_chat_thread_participants`, body length CHECK, thread index |
| `BR-22` KYC gate | `seller_profiles.kyc_status` + decision CHECKs; service checks `VERIFIED` |
| `NFR-11`/`NFR-13` | Unique webhook id + row-locked terminal transitions |
| `NFR-14` audit/no-PAN | No card columns exist anywhere; ledger/KYC history append-only |
