# Relational Database Schema & ERD: DriveX

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ CAR_LISTINGS : "owns (seller_id)"
    USERS ||--o{ TEST_DRIVE_APPOINTMENTS : "books (buyer_id)"
    USERS ||--o{ SAVED_VEHICLES : "bookmarks"
    CAR_MAKES ||--o{ CAR_MODELS : "contains"
    CAR_MAKES ||--o{ CAR_LISTINGS : "categorizes"
    CAR_MODELS ||--o{ CAR_LISTINGS : "specifies"
    CAR_LISTINGS ||--|{ CAR_IMAGES : "has (3..15)"
    CAR_LISTINGS ||--o{ TEST_DRIVE_APPOINTMENTS : "scheduled_for"
    CAR_LISTINGS ||--o{ SAVED_VEHICLES : "saved_in"

    USERS {
        uuid id PK
        varchar email UK
        varchar phone UK
        varchar password_hash
        varchar full_name
        enum role "Buyer | IndividualSeller | VerifiedDealer | Admin"
        varchar showroom_name
        varchar showroom_address
        varchar city
        timestamp created_at
    }

    CAR_MAKES {
        int id PK
        varchar name UK
        varchar slug UK
        boolean is_active
    }

    CAR_MODELS {
        int id PK
        int make_id FK
        varchar name
        varchar body_type
        boolean is_active
    }

    REGIONAL_FEE_SCHEDULES {
        int id PK
        varchar region_code UK
        varchar region_name
        decimal registration_tax_rate
        bigint plate_fee
        bigint inspection_fee
        bigint civil_insurance_fee
        timestamp updated_at
    }

    CAR_LISTINGS {
        uuid id PK
        uuid seller_id FK
        int make_id FK
        int model_id FK
        varchar title
        int manufacturing_year
        int mileage_odo
        enum transmission "AT | MT"
        enum fuel_type "Gasoline | Diesel | Hybrid | Electric"
        varchar exterior_color
        bigint asking_price
        varchar city
        varchar district
        text description
        enum status "Draft | PendingApproval | Available | Reserved | Sold | Rejected"
        text rejection_reason
        timestamp created_at
        timestamp updated_at
    }

    CAR_IMAGES {
        uuid id PK
        uuid listing_id FK
        varchar image_url
        int sort_order
        boolean is_primary
    }

    TEST_DRIVE_APPOINTMENTS {
        uuid id PK
        uuid listing_id FK
        uuid buyer_id FK
        uuid seller_id FK
        date scheduled_date
        varchar time_slot
        varchar buyer_phone
        text buyer_note
        enum status "Pending | Confirmed | Rescheduled | Cancelled | Completed"
        date proposed_date
        varchar proposed_time_slot
        varchar cancellation_reason
        timestamp created_at
    }

    SAVED_VEHICLES {
        uuid user_id PK,FK
        uuid listing_id PK,FK
        timestamp created_at
    }
```

---

## 2. Table Specifications & Constraints

### 2.1. `users`

- **Purpose:** Stores all platform accounts across `Buyer`, `IndividualSeller`, `VerifiedDealer`, and `Admin` (`FR-01`).
- **Constraints:**
  - `email` and `phone` MUST have `UNIQUE` constraints.
  - `role` ENUM: `'Buyer'`, `'IndividualSeller'`, `'VerifiedDealer'`, `'Admin'`.
  - `showroom_name` and `showroom_address` required when `role = 'VerifiedDealer'`.

### 2.2. `car_listings`

- **Purpose:** Core vehicle inventory table (`FR-02`, `FR-03`).
- **Check Constraints (`BR-02`):**
  - `CHECK (manufacturing_year >= 1990 AND manufacturing_year <= EXTRACT(YEAR FROM CURRENT_DATE))`
  - `CHECK (mileage_odo >= 0)`
  - `CHECK (asking_price > 0)`
- **Application-Level Invariants (`BR-02`, `BR-07`):**
  - Transitioning from `Draft` to `PendingApproval` requires `COUNT(car_images) BETWEEN 3 AND 15`.
  - If `role = 'IndividualSeller'`, total listings with `status = 'Available'` MUST NOT exceed `3`.
  - `status = 'Rejected'` requires `rejection_reason IS NOT NULL AND LENGTH(TRIM(rejection_reason)) > 0`.

### 2.3. `test_drive_appointments`

- **Purpose:** Tracks buyer viewing and test-drive requests (`FR-06`).
- **Unique Partial Index (`BR-05` Duplicate Guard):**
  - `CREATE UNIQUE INDEX uq_active_buyer_car_booking ON test_drive_appointments (buyer_id, listing_id) WHERE status IN ('Pending', 'Confirmed', 'Rescheduled');`
  - Guarantees at the database level that a Buyer cannot hold two active appointments for the same vehicle simultaneously.

### 2.4. `regional_fee_schedules`

- **Purpose:** Master lookup table for Vietnam used-car on-road price calculation (`BR-04`, `FR-08`).
- **Initial Seed Data:**
  - `HN_HCMC` (_Hà Nội / TP. Hồ Chí Minh_): `registration_tax_rate = 0.02`, `plate_fee = 20000000` (or applicable transfer/re-issuance fee configured by Admin), `inspection_fee = 340000`, `civil_insurance_fee = 480700`.
  - `PROVINCES` (_Tỉnh / Thành phố khác_): `registration_tax_rate = 0.02`, `plate_fee = 1000000`, `inspection_fee = 340000`, `civil_insurance_fee = 480700`.

---

## 3. Performance Indexing Strategy (`NFR-01`)

- `idx_listings_public_search`: Composite index on `car_listings (status, make_id, model_id, asking_price, manufacturing_year)` to serve marketplace search queries in `< 500ms`.
- `idx_listings_city_status`: Composite index on `car_listings (status, city, created_at DESC)` for regional browsing and newest-first sorting.
- `idx_listings_seller`: Index on `car_listings (seller_id, status)` for Seller Inventory Dashboard (`SCR-05`).
- `idx_appointments_buyer` & `idx_appointments_seller`: Indexes on `(buyer_id, status)` and `(seller_id, scheduled_date)` for dashboard appointment lookups.
