# RESTful API Specification: DriveX

## 1. Document Control & Conventions

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **API Version:** `v1` — v1.0/v1.1 baselines **unchanged** + additive v2.0 surface (`#66`–`#83`; `#65` metrics now implemented)
- **Document Status:** `LOCKED — Architect Signed-Off 2026-12-14`
- **Base URL:** `/api/v1`
- **Upstream:** `docs/planning/brd.md` (`BR-01`–`BR-22`, `FR-01`–`FR-23`, `NFR-01`–`NFR-14`), `docs/design/screen-spec.md` (`SCR-01`–`SCR-14`), `docs/architecture/database-schema.md` §13, `docs/architecture/system-architecture.md` §17–§19
- **Business Rule Numbering:** Locked BRD numbering (`BR-06` = on-road cost, `BR-07` = booking guard, `BR-08` = sale cascade, `BR-13`–`BR-17` = v1.1 additive, `BR-18`–`BR-22` = v2.0 additive). Older draft numbering is superseded.
- **Endpoint Count:** **83 business endpoints** (`#1`–`#83`; `#65` metrics implemented in v2.0), plus 1 operational health probe and 1 WebSocket namespace (`/chat`) outside the REST count.

### 1.1. Transport & Format

| Concern | Standard |
| :--- | :--- |
| Content type | `application/json` (except `POST /media/images` → `multipart/form-data`) |
| Authentication | HTTP-only cookies: `access_token` (15m) and `refresh_token` (7d, path `/api/v1/auth`) |
| CSRF | Disabled for same-parent-domain deployment; when `CSRF_ENABLED=true`, require `X-XSRF-TOKEN` matching the `XSRF-TOKEN` cookie on all non-GET requests |
| CORS | Explicit origin allowlist, `credentials: true`; never wildcard |
| Dates | ISO `YYYY-MM-DD`; timestamps ISO-8601 UTC; business timezone `Asia/Ho_Chi_Minh` |
| Money | Integer VND (`number` in JSON, `bigint` in DB); no decimals, no strings |
| IDs | UUID v4 strings |
| Pagination | `?page=1&limit=20`; `limit` max `50`; response `meta` |
| Sorting | Explicit `sort` enum; never accept raw SQL/column names |
| Idempotency | `POST /wishlist` is idempotent; state-transition endpoints are guarded and return `409` on replay |

### 1.2. Response Envelopes

**Success**

```json
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
}
```

`meta` appears only on paginated responses.

**Error**

```json
{
  "success": false,
  "error": {
    "code": "DUPLICATE_ACTIVE_BOOKING",
    "message": "You already have an active appointment for this vehicle.",
    "details": [],
    "requestId": "req_01J..."
  }
}
```

**HTTP status contract**

| Status | Meaning |
| :--- | :--- |
| `200` | Success (read/update/state transition) |
| `201` | Resource created (register, listing, media, booking) |
| `204` | No content (reserved for future use; current API returns `200` with a body) |
| `400` | DTO validation failure (`VALIDATION_ERROR`) |
| `401` | Missing/expired access token, invalid credentials, invalid refresh token |
| `403` | Authenticated but wrong role or not the resource owner (`FORBIDDEN_ROLE`, `NOT_RESOURCE_OWNER`) |
| `404` | Resource ID does not exist |
| `409` | State/business conflict (quota, duplicate booking, invalid transition, locked listing) |
| `422` | Media validation failure (type/size/count) |
| `429` | Rate limit exceeded |

### 1.3. RBAC Summary

| Group | Guest | Buyer | Individual Seller | Dealer | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Auth & profile | register/login only | own | own | own | own |
| Public catalog / listings / storefront / estimator | ✅ | ✅ | ✅ | ✅ | ✅ |
| Media upload | ❌ | ❌ | ✅ | ✅ | ❌ |
| Seller inventory | ❌ | ❌ | own, cap 3 `AVAILABLE` | own, uncapped | ❌ |
| Wishlist | ❌ | ✅ | ❌ | ❌ | ❌ |
| Buyer appointments | ❌ | own | ❌ | ❌ | ❌ |
| Seller appointments | ❌ | ❌ | own cars | own cars | ❌ |
| Moderation | ❌ | ❌ | ❌ | ❌ | ✅ |
| Master data & fees | ❌ | ❌ | ❌ | ❌ | ✅ |

> `403` is returned for authenticated cross-role access; `401` for unauthenticated access to a protected endpoint. Ownership failures are `403 NOT_RESOURCE_OWNER`.

---

## 2. Endpoint Catalog

### 2.1. Module 1 — Authentication (`FR-01`, `BR-09`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/register` | Public | Register as `BUYER`, `INDIVIDUAL_SELLER`, or `DEALER`. Dealership requires `showroomName` + `showroomAddress`. Duplicate email/phone → `409`. Sets cookie pair. |
| 2 | `POST` | `/auth/login` | Public | Verify credentials, issue access + refresh cookies. Invalid credentials → `401 INVALID_CREDENTIALS`. Rate limit 10/min/IP. |
| 3 | `POST` | `/auth/refresh` | Refresh cookie | Rotate refresh token; revoke old; issue new pair. Reuse → `401 REFRESH_TOKEN_REUSED` and family revocation. |
| 4 | `POST` | `/auth/logout` | Any authenticated | Revoke current refresh token; clear cookies. Idempotent. |

### 2.2. Module 2 — Profile & Storefront (`FR-02`, `FR-03`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 5 | `GET` | `/me` | Any authenticated | Current user, role, province, seller profile if any. Never returns `password_hash`. |
| 6 | `PATCH` | `/me` | Any authenticated | Update `fullName`, `phone`, `provinceId`. Unique phone enforcement. Role is immutable. |
| 7 | `PATCH` | `/me/password` | Any authenticated | Requires `currentPassword` + `newPassword` (≥ 8). Wrong current → `401 INVALID_CURRENT_PASSWORD`. |
| 8 | `GET` | `/sellers/:sellerId` | Public | Storefront profile: display name, seller type, showroom name/address, province, phone, bio, active listing count. Inactive seller → `404`. |
| 9 | `GET` | `/sellers/:sellerId/listings` | Public | Storefront inventory: **only** `AVAILABLE` and `RESERVED` (`BR-01`), paginated. |

### 2.3. Module 3 — Catalog (Public Read) (`FR-04`, `FR-06`, `FR-12`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 10 | `GET` | `/catalog/bootstrap` | Public | Single request returning active `makes` (with nested `models`), `bodyTypes`, `provinces`. Used by `SCR-01`, `SCR-07`, estimator. |
| 11 | `GET` | `/makes` | Public | Active makes only by default; `?activeOnly=false` is **not** public. |
| 12 | `GET` | `/makes/:makeId/models` | Public | Active models for a make. Unknown/inactive make → `404`. |
| 13 | `GET` | `/body-types` | Public | Active body types. |
| 14 | `GET` | `/provinces` | Public | Active provinces. |

### 2.4. Module 4 — Public Listings & On-Road Cost (`FR-06`, `FR-07`, `BR-01`, `BR-06`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 15 | `GET` | `/listings` | Public | Search/filter/sort. **Always** `status IN ('AVAILABLE','RESERVED')` (`BR-01`). Supports keyword, make, model, body, province, price range, year range, max ODO, transmission[], fuel[], sort, pagination. |
| 16 | `GET` | `/listings/:id` | Public / Owner / Admin | Detail. `AVAILABLE`/`RESERVED`/`SOLD` public (Sold returns `isSold: true`, booking disabled). `DRAFT`/`PENDING_APPROVAL`/`REJECTED` → owner or Admin only; guest `401`, other roles `403`. |
| 17 | `GET` | `/listings/:id/on-road-cost` | Public | `provinceId` required. Server computes itemized VND from `regional_fee_schedules`; returns `fallbackApplied` + disclaimer. Price is read from the listing, never from the client. |

### 2.5. Module 5 — Media (`FR-04`, `NFR-05`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 18 | `POST` | `/media/images` | Seller / Dealer | `multipart/form-data`, 1–15 files. Validate magic-byte MIME (`jpeg/png/webp`), ≤ 5 MB each. Returns `mediaId` + URL + dimensions. |
| 19 | `DELETE` | `/media/images/:id` | Owner | Delete an unattached `PENDING` asset. `409 MEDIA_ALREADY_ATTACHED` if attached. |

### 2.6. Module 6 — Seller Inventory (`FR-04`, `FR-05`, `BR-02`, `BR-03`, `BR-04`, `BR-08`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 20 | `GET` | `/seller/listings` | Seller / Dealer | Own listings, all statuses; filter `status`, pagination; includes `rejectionReason`. |
| 21 | `GET` | `/seller/summary` | Seller / Dealer | KPI counts: total, available, reserved, pendingApproval, sold, pendingAppointments. |
| 22 | `POST` | `/listings` | Seller / Dealer | Create with `mode: DRAFT \| SUBMIT`. `SUBMIT` validates `BR-02` (3–15 photos, year 1990–current, ODO ≥ 0, price > 0, active master data) and `BR-03` quota. |
| 23 | `PATCH` | `/listings/:id` | Owner | Partial update. `SOLD` → `409 LISTING_LOCKED`; `PENDING_APPROVAL` → `409 LISTING_UNDER_REVIEW`. Critical change on `AVAILABLE`/`RESERVED` resets to `PENDING_APPROVAL` (`BR-04`). |
| 24 | `POST` | `/listings/:id/submit` | Owner | `DRAFT`/`REJECTED` → `PENDING_APPROVAL`. Full validation + quota pre-check. |
| 25 | `POST` | `/listings/:id/reserve` | Owner | `AVAILABLE` → `RESERVED`. |
| 26 | `POST` | `/listings/:id/unreserve` | Owner | `RESERVED` → `AVAILABLE`. Quota check for Individual Seller. |
| 27 | `POST` | `/listings/:id/sold` | Owner | `AVAILABLE`/`RESERVED` → `SOLD` with `{ confirm: true }`. Atomic cascade cancels all `PENDING`/`CONFIRMED` appointments (`BR-08`). |

### 2.7. Module 7 — Wishlist (`FR-08`, `BR-11`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 28 | `GET` | `/wishlist` | Buyer | Saved listings with current `status` (including `SOLD`), paginated. |
| 29 | `POST` | `/wishlist` | Buyer | Body `{ listingId }`. Only `AVAILABLE`/`RESERVED` may be added; duplicate returns `200` (idempotent). |
| 30 | `DELETE` | `/wishlist/:listingId` | Buyer | Remove own saved item; idempotent. |

### 2.8. Module 8 — Buyer Appointments (`FR-09`, `BR-07`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 31 | `POST` | `/listings/:id/appointments` | Buyer | Book only if listing is `AVAILABLE`; date/slot strictly future (Asia/Ho_Chi_Minh); valid VN phone; no existing `PENDING`/`CONFIRMED` for same buyer+listing (`409`). |
| 32 | `GET` | `/appointments` | Buyer | Own appointments with vehicle summary, seller, slot, status, reason fields. Filter `status`. |
| 33 | `POST` | `/appointments/:id/cancel` | Buyer owner | `PENDING`/`CONFIRMED` → `CANCELLED`; reason fixed `"Cancelled by Buyer"`, `cancelledBy = BUYER`. |

### 2.9. Module 9 — Seller Appointments (`FR-10`, `BR-05`, `BR-08`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 34 | `GET` | `/seller/appointments` | Seller / Dealer | Appointments for own cars only; filter `status`, `date`. |
| 35 | `POST` | `/appointments/:id/confirm` | Seller owner | `PENDING` → `CONFIRMED`; car must not be `SOLD`. |
| 36 | `POST` | `/appointments/:id/decline` | Seller owner | `PENDING` → `DECLINED`; non-empty `reason` required (`BR-05`). |
| 37 | `POST` | `/appointments/:id/complete` | Seller owner | `CONFIRMED` → `COMPLETED`. |

### 2.10. Module 10 — Admin Moderation (`FR-11`, `BR-03`, `BR-04`, `BR-05`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 38 | `GET` | `/admin/listings` | Admin | All statuses; default `PENDING_APPROVAL`; filter status/seller, pagination. |
| 39 | `GET` | `/admin/listings/:id` | Admin | Full inspection payload: all specs, all images, seller type/name, moderation metadata. |
| 40 | `POST` | `/admin/listings/:id/approve` | Admin | `PENDING_APPROVAL` → `AVAILABLE`; quota check for Individual Seller inside transaction (`BR-03`). |
| 41 | `POST` | `/admin/listings/:id/reject` | Admin | `PENDING_APPROVAL` → `REJECTED`; non-empty `reason` required (`BR-05`). |
| 42 | `GET` | `/admin/summary` | Admin | `pendingApprovalCount` for navbar badge, plus counts by status. |

### 2.11. Module 11 — Admin Master Data (`FR-12`, `BR-06`, `BR-10`)

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 43 | `GET` | `/admin/makes` | Admin | Includes inactive records. |
| 44 | `POST` | `/admin/makes` | Admin | Create make; duplicate name/slug → `409`. |
| 45 | `PATCH` | `/admin/makes/:id` | Admin | `name`, `slug`, `isActive`, `sortOrder`. No `DELETE`. |
| 46 | `GET` | `/admin/models` | Admin | Filter by `makeId`; includes inactive. |
| 47 | `POST` | `/admin/models` | Admin | `makeId`, `name`, `slug`, `sortOrder`. |
| 48 | `PATCH` | `/admin/models/:id` | Admin | Update/toggle active. |
| 49 | `GET` | `/admin/body-types` | Admin | Includes inactive. |
| 50 | `POST` | `/admin/body-types` | Admin | Create. |
| 51 | `PATCH` | `/admin/body-types/:id` | Admin | Update/toggle active. |
| 52 | `GET` | `/admin/provinces` | Admin | Includes fee summary per province. |
| 53 | `POST` | `/admin/provinces` | Admin | Create province **and** its default fee row in one transaction. |
| 54 | `PATCH` | `/admin/provinces/:id` | Admin | Update name/code/slug/active/sort. |
| 55 | `GET` | `/admin/provinces/:provinceId/fee-schedule` | Admin | Current fee row + `updatedBy`/`updatedAt`. |
| 56 | `PATCH` | `/admin/provinces/:provinceId/fee-schedule` | Admin | Update transfer tax rate, plate fee, road maintenance, inspection, insurance; sets `updatedBy`. |

> **No `DELETE` endpoint exists for master data or listings** (`BR-10`, scope guard). `DELETE` is used only for unattached media and wishlist items.

---

## 3. Detailed Contracts

### 3.1. `POST /auth/register`

**Request**

```json
{
  "fullName": "Minh Tuan Nguyen",
  "email": "tuan.nguyen@drivex.vn",
  "phone": "0908456789",
  "password": "StrongPass123",
  "role": "BUYER",
  "provinceId": "8f2c1e40-...",
  "seller": null
}
```

Dealership request adds:

```json
{
  "role": "DEALER",
  "seller": {
    "sellerType": "DEALERSHIP",
    "showroomName": "Hoang Nam Auto Hanoi",
    "showroomAddress": "123 Nguyen Trai, Thanh Xuan, Hanoi",
    "bio": "Trusted used-car showroom..."
  }
}
```

**Validation:** `fullName` 2–120 chars; valid email; VN phone; password ≥ 8; `role` in `BUYER|INDIVIDUAL_SELLER|DEALER` (never `ADMIN`); dealership fields required for `DEALER`.

**Response `201`**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid", "fullName": "Minh Tuan Nguyen",
      "email": "tuan.nguyen@drivex.vn", "phone": "0908456789",
      "role": "BUYER", "provinceId": "uuid"
    }
  }
}
```

`Set-Cookie: access_token=...; HttpOnly; SameSite=Lax; Path=/` and `refresh_token=...; HttpOnly; SameSite=Lax; Path=/api/v1/auth`.

**Errors:** `409 EMAIL_ALREADY_EXISTS`, `409 PHONE_ALREADY_EXISTS`, `400 VALIDATION_ERROR`.

### 3.2. `POST /auth/login`

**Request:** `{ "email": "...", "password": "..." }`
**Response `200`:** same `user` shape as register.
**Errors:** `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`, `429 RATE_LIMITED`.

### 3.3. `GET /me`

```json
{
  "success": true,
  "data": {
    "id": "uuid", "fullName": "...", "email": "...", "phone": "...",
    "role": "DEALER", "province": { "id": "uuid", "name": "Hanoi" },
    "sellerProfile": {
      "sellerType": "DEALERSHIP",
      "showroomName": "Hoang Nam Auto Hanoi",
      "showroomAddress": "...",
      "storefrontSlug": "hoang-nam-auto-hanoi",
      "bio": "..."
    }
  }
}
```

### 3.4. `GET /listings` — Search

**Query parameters**

| Param | Type | Rules |
| :--- | :--- | :--- |
| `keyword` | string | ≤ 100 chars; matches unaccented title/make/model/body/province |
| `makeId`, `modelId`, `bodyTypeId`, `provinceId` | uuid | Must exist; inactive values are accepted only for historical direct filters (not exposed in public UI) |
| `minPrice`, `maxPrice` | integer VND | `minPrice ≥ 0`, `maxPrice > minPrice` |
| `minYear`, `maxYear` | integer | `1990 ≤ minYear ≤ maxYear ≤ currentYear` |
| `maxOdo` | integer | `≥ 0` |
| `transmission` | `AT,MT` (repeatable) | |
| `fuelType` | `GASOLINE,DIESEL,HYBRID,ELECTRIC` (repeatable) | |
| `sort` | enum | `newest` (default), `price_asc`, `price_desc`, `odo_asc` |
| `page`, `limit` | integer | `page ≥ 1`, `1 ≤ limit ≤ 50`, default `1/20` |

**Response `200`**

```json
{
  "success": true,
  "data": [{
    "id": "uuid",
    "title": "2021 Mazda CX-5 2.0 Premium",
    "status": "AVAILABLE",
    "askingPrice": 685000000,
    "manufacturingYear": 2021,
    "mileageOdo": 34500,
    "transmission": "AT",
    "fuelType": "GASOLINE",
    "make": { "id": "uuid", "name": "Mazda" },
    "model": { "id": "uuid", "name": "CX-5" },
    "bodyType": { "id": "uuid", "name": "SUV / Crossover" },
    "province": { "id": "uuid", "name": "Ho Chi Minh City" },
    "primaryImageUrl": "/uploads/listings/abc.webp",
    "photoCount": 6,
    "seller": { "id": "uuid", "name": "Saigon Premium Auto", "sellerType": "DEALERSHIP" },
    "publishedAt": "2026-12-01T08:00:00.000Z"
  }],
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
}
```

Empty result → `200` with `data: []` (UI shows reset-filters empty state).

### 3.5. `GET /listings/:id`

Adds to the card shape:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "SOLD",
    "isSold": true,
    "canBook": false,
    "description": "...",
    "exteriorColor": "Machine Gray",
    "origin": "CKD Vietnam",
    "legalStatus": "Private ownership, clean title, inspection valid until 11/2027",
    "images": [
      { "id": "uuid", "url": "/uploads/listings/1.webp", "sortOrder": 0, "isPrimary": true }
    ],
    "seller": {
      "id": "uuid", "name": "Saigon Premium Auto", "sellerType": "DEALERSHIP",
      "showroomName": "Saigon Premium Auto", "showroomAddress": "...",
      "province": "Ho Chi Minh City", "phone": "0908456789", "bio": "..."
    },
    "isWishlisted": false,
    "moderation": null
  }
}
```

- `canBook` is `true` only when `status = AVAILABLE` (`BR-07`). `RESERVED` → `false` (resolved design conflict).
- `moderation.rejectionReason` is included only for the owner/Admin.
- Non-public listing for unauthorized caller → `403`; non-existent → `404`.

### 3.6. `GET /listings/:id/on-road-cost?provinceId=...`

```json
{
  "success": true,
  "data": {
    "listingId": "uuid",
    "province": { "id": "uuid", "name": "Hanoi" },
    "effectiveFrom": "2026-01-01",
    "askingPrice": 685000000,
    "transferTaxRate": 0.02,
    "transferTaxAmount": 13700000,
    "licensePlateFee": 20000000,
    "roadMaintenanceFee": 1560000,
    "inspectionFee": 340000,
    "civilInsuranceFee": 480700,
    "totalOnRoadCost": 720850700,
    "fallbackApplied": false,
    "disclaimer": "Figures are reference estimates only. Final amounts depend on official tax and registration authorities."
  }
}
```

**Errors:** `400 VALIDATION_ERROR` (missing/invalid province), `404 LISTING_NOT_FOUND`.

### 3.7. `POST /media/images`

**Request:** `multipart/form-data` with `files` (1–15).
**Response `201`**

```json
{
  "success": true,
  "data": [{
    "mediaId": "uuid",
    "url": "/uploads/listings/2026/12/uuid.webp",
    "mimeType": "image/webp",
    "sizeBytes": 348210,
    "width": 1600,
    "height": 900
  }]
}
```

**Errors:** `422 UNSUPPORTED_MEDIA_TYPE`, `422 FILE_TOO_LARGE`, `422 TOO_MANY_FILES`.

### 3.8. `POST /listings`

**Request**

```json
{
  "mode": "SUBMIT",
  "title": "2021 Mazda CX-5 2.0 Premium",
  "makeId": "uuid",
  "modelId": "uuid",
  "bodyTypeId": "uuid",
  "provinceId": "uuid",
  "manufacturingYear": 2021,
  "mileageOdo": 34500,
  "transmission": "AT",
  "fuelType": "GASOLINE",
  "exteriorColor": "Machine Gray",
  "origin": "CKD Vietnam",
  "askingPrice": 685000000,
  "legalStatus": "Private ownership, clean title, inspection valid until 11/2027",
  "description": "One owner, full service history.",
  "images": [
    { "mediaId": "uuid", "sortOrder": 0, "isPrimary": true },
    { "mediaId": "uuid", "sortOrder": 1, "isPrimary": false },
    { "mediaId": "uuid", "sortOrder": 2, "isPrimary": false }
  ]
}
```

- `mode: DRAFT` allows incomplete fields and fewer than 3 images.
- `mode: SUBMIT` requires all `BR-02` fields, exactly one primary image, `3–15` images, active master data, and quota headroom.
- `modelId` must belong to `makeId`.
- All `mediaId` values must be owned by the caller and `PENDING`.

**Response `201`**

```json
{ "success": true, "data": { "id": "uuid", "status": "PENDING_APPROVAL", "submittedAt": "2026-12-04T09:00:00.000Z" } }
```

**Errors:** `400 VALIDATION_ERROR`, `409 SELLER_QUOTA_EXCEEDED`, `422 IMAGE_COUNT_INVALID`, `403 NOT_RESOURCE_OWNER` (media), `409 INVALID_MODEL_FOR_MAKE`.

### 3.9. `PATCH /listings/:id`

- Partial update; omitted fields unchanged.
- If `images` is provided, it **replaces** the ordered image set (media ownership + 3–15 rules apply when the listing remains/becomes public).
- Critical fields (`BR-04`, `ADR-11`): every mutable field **except** `description` and `exteriorColor`. Image set/order/primary changes are critical.
- `AVAILABLE`/`RESERVED` + critical change → `200 { status: "PENDING_APPROVAL", requiresReview: true }`.
- Non-critical only → `200` with unchanged status.
- `SOLD` → `409 LISTING_LOCKED`; `PENDING_APPROVAL` → `409 LISTING_UNDER_REVIEW`.

**Response `200`**

```json
{ "success": true, "data": { "id": "uuid", "status": "PENDING_APPROVAL", "requiresReview": true } }
```

### 3.10. `POST /listings/:id/sold`

**Request:** `{ "confirm": true }`
**Response `200`**

```json
{ "success": true, "data": { "id": "uuid", "status": "SOLD", "soldAt": "2026-12-04T10:00:00.000Z", "cancelledAppointmentsCount": 2 } }
```

**Errors:** `400 CONFIRMATION_REQUIRED`, `403 NOT_RESOURCE_OWNER`, `409 INVALID_LISTING_STATE`.

### 3.11. `POST /listings/:id/appointments`

**Request**

```json
{
  "scheduledDate": "2026-12-12",
  "timeSlot": "SLOT_14_00_15_30",
  "buyerName": "Minh Tuan Nguyen",
  "buyerPhone": "0908456789",
  "note": "I would like to inspect the service history."
}
```

**Response `201`**

```json
{
  "success": true,
  "data": {
    "id": "uuid", "listingId": "uuid", "status": "PENDING",
    "scheduledDate": "2026-12-12", "timeSlot": "SLOT_14_00_15_30",
    "seller": { "id": "uuid", "name": "Saigon Premium Auto" },
    "createdAt": "2026-12-04T09:30:00.000Z"
  }
}
```

**Errors:** `403 FORBIDDEN_ROLE` (non-Buyer), `409 CAR_NOT_AVAILABLE`, `409 DUPLICATE_ACTIVE_BOOKING`, `400 PAST_DATE_NOT_ALLOWED`, `400 INVALID_PHONE`.

### 3.12. Appointment Transitions

| Endpoint | Request | Success |
| :--- | :--- | :--- |
| `POST /appointments/:id/confirm` | — | `200 { status: "CONFIRMED", confirmedAt }` |
| `POST /appointments/:id/decline` | `{ "reason": "Vehicle already reserved for another buyer" }` | `200 { status: "DECLINED", declineReason }` |
| `POST /appointments/:id/complete` | — | `200 { status: "COMPLETED", completedAt }` |
| `POST /appointments/:id/cancel` | — | `200 { status: "CANCELLED", cancellationReason: "Cancelled by Buyer", cancelledBy: "BUYER" }` |

**Errors:** `403 NOT_RESOURCE_OWNER`, `409 INVALID_APPOINTMENT_STATE`, `400 REASON_REQUIRED`.

### 3.13. Admin Approve / Reject

**`POST /admin/listings/:id/approve`** → `200`

```json
{ "success": true, "data": { "id": "uuid", "status": "AVAILABLE", "approvedAt": "2026-12-04T11:00:00.000Z" } }
```

**`POST /admin/listings/:id/reject`** request `{ "reason": "Photo 2 is a stock image; ODO photo missing." }` → `200`

```json
{ "success": true, "data": { "id": "uuid", "status": "REJECTED", "rejectionReason": "Photo 2 is a stock image; ODO photo missing." } }
```

**Errors:** `400 REASON_REQUIRED`, `409 INVALID_LISTING_STATE`, `409 SELLER_QUOTA_EXCEEDED` (approve only).

### 3.14. Master Data PATCH

`PATCH /admin/makes/:id` (same shape for models/body-types/provinces):

```json
{ "name": "Mazda", "slug": "mazda", "isActive": false, "sortOrder": 10 }
```

`PATCH /admin/provinces/:provinceId/fee-schedule`:

```json
{
  "transferTaxRate": 0.02,
  "licensePlateFee": 20000000,
  "roadMaintenanceFee": 1560000,
  "inspectionFee": 340000,
  "civilInsuranceFee": 480700,
  "effectiveFrom": "2026-01-01"
}
```

**Rules:** all optional on PATCH; at least one field required; values non-negative; rate `0–1`; `updatedBy` set from JWT. No `DELETE`.

---

## 4. Validation Rules

| Field | Rule | Rule ref |
| :--- | :--- | :--- |
| `email` | RFC-ish email, ≤ 255, lowercase, unique | `BR-09` |
| `phone` / `buyerPhone` | `^(\+84|0)[0-9]{9,10}$`, unique for accounts | `BR-07`, `BR-09` |
| `password` | ≥ 8 chars | `BR-09` |
| `role` | `BUYER`, `INDIVIDUAL_SELLER`, `DEALER` only at registration | `BR-09` |
| `showroomName` / `showroomAddress` | Required when `role = DEALER`; non-blank | `BR-09` |
| `manufacturingYear` | `1990 ≤ year ≤ currentYear` | `BR-02` |
| `mileageOdo` | Integer `≥ 0` | `BR-02` |
| `askingPrice` | Integer `> 0` VND | `BR-02` |
| `legalStatus` | Non-blank text | `BR-02` |
| `images` | `3–15` on submit/approval; exactly 1 primary; unique `sortOrder 0–14`; unique media | `BR-02` |
| image file | JPG/PNG/WEBP magic bytes; `≤ 5 MB` | `BR-02`, `NFR-05` |
| `title` | 1–200 chars, non-blank | `BR-02` |
| `scheduledDate` + `timeSlot` | Combined datetime strictly after server now (`Asia/Ho_Chi_Minh`) | `BR-07` |
| `reason` | `trim(length) > 0` | `BR-05` |
| `confirm` (sold) | Must be `true` | `BR-08` |
| `sort` | One of `newest`, `price_asc`, `price_desc`, `odo_asc` | `NFR-01` |
| `page` / `limit` | `page ≥ 1`, `1 ≤ limit ≤ 50` | — |
| Fee values | `transferTaxRate ∈ [0,1]`; all fees `≥ 0` | `BR-06` |

---

## 5. Error Code Catalog

| Code | HTTP | When |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | 400 | DTO/field validation failure; `details[]` lists fields |
| `CONFIRMATION_REQUIRED` | 400 | `POST /listings/:id/sold` without `confirm: true` |
| `REASON_REQUIRED` | 400 | Reject/decline with blank reason (`BR-05`) |
| `PAST_DATE_NOT_ALLOWED` | 400 | Appointment date/slot not in the future (`BR-07`) |
| `INVALID_PHONE` | 400 | Phone fails VN format |
| `UNAUTHENTICATED` | 401 | Missing/invalid/expired access token |
| `INVALID_CREDENTIALS` | 401 | Wrong email/password |
| `INVALID_CURRENT_PASSWORD` | 401 | Password change with wrong current password |
| `REFRESH_TOKEN_REUSED` | 401 | Rotated token replay; family revoked |
| `FORBIDDEN_ROLE` | 403 | Authenticated role not allowed for endpoint (`NFR-03`) |
| `NOT_RESOURCE_OWNER` | 403 | Resource exists but belongs to another user |
| `ACCOUNT_DISABLED` | 403 | `is_active = false` |
| `LISTING_NOT_FOUND` | 404 | Unknown listing id |
| `APPOINTMENT_NOT_FOUND` | 404 | Unknown appointment id |
| `MASTER_DATA_NOT_FOUND` | 404 | Unknown make/model/body/province/fee row |
| `EMAIL_ALREADY_EXISTS` | 409 | Duplicate email |
| `PHONE_ALREADY_EXISTS` | 409 | Duplicate phone |
| `SELLER_QUOTA_EXCEEDED` | 409 | Individual Seller already has 3 `AVAILABLE` (`BR-03`) |
| `DUPLICATE_ACTIVE_BOOKING` | 409 | Active appointment exists for buyer+listing (`BR-07`) |
| `CAR_NOT_AVAILABLE` | 409 | Booking attempted on non-`AVAILABLE` car (`BR-07`) |
| `INVALID_LISTING_STATE` | 409 | Transition not allowed from current status |
| `LISTING_LOCKED` | 409 | Edit attempted on `SOLD` (`BR-04`) |
| `LISTING_UNDER_REVIEW` | 409 | Edit attempted on `PENDING_APPROVAL` |
| `INVALID_APPOINTMENT_STATE` | 409 | Transition not allowed from current status |
| `INVALID_MODEL_FOR_MAKE` | 409 | `modelId` does not belong to `makeId` |
| `MEDIA_ALREADY_ATTACHED` | 409 | Delete attached media |
| `DUPLICATE_MASTER_DATA` | 409 | Duplicate make/model/body/province name/slug |
| `UNSUPPORTED_MEDIA_TYPE` | 422 | MIME not JPG/PNG/WEBP |
| `FILE_TOO_LARGE` | 422 | > 5 MB |
| `IMAGE_COUNT_INVALID` | 422 | Fewer than 3 or more than 15 on submit |
| `TOO_MANY_FILES` | 422 | Upload batch > 15 |
| `RATE_LIMITED` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Unhandled server error (no stack trace in response) |

---

## 6. Screen → Endpoint Traceability

| Screen / Modal | Primary endpoints |
| :--- | :--- |
| `SCR-01` Marketplace (`FR-06`, `FR-08`) | `GET /listings`, `GET /catalog/bootstrap`, `GET /wishlist`, `POST /wishlist`, `DELETE /wishlist/:listingId` |
| `SCR-02` Vehicle Detail (`FR-07`, `FR-08`, `FR-09`) | `GET /listings/:id`, `GET /listings/:id/on-road-cost`, `POST /wishlist`, `POST /listings/:id/appointments` |
| `SCR-03` Seller Storefront (`FR-03`) | `GET /sellers/:sellerId`, `GET /sellers/:sellerId/listings` |
| `SCR-04` Auth & Profile (`FR-01`, `FR-02`) | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /me`, `PATCH /me`, `PATCH /me/password` |
| `SCR-05` Buyer Dashboard (`FR-08`, `FR-09`) | `GET /wishlist`, `DELETE /wishlist/:listingId`, `GET /appointments`, `POST /appointments/:id/cancel` |
| `SCR-06` Seller Dashboard (`FR-04`, `FR-05`, `FR-10`) | `GET /seller/listings`, `GET /seller/summary`, `GET /seller/appointments`, `POST /appointments/:id/{confirm,decline,complete}`, `POST /listings/:id/{reserve,unreserve,sold}` |
| `SCR-07` Listing Form (`FR-04`) | `GET /catalog/bootstrap`, `POST /media/images`, `POST /listings`, `PATCH /listings/:id`, `POST /listings/:id/submit` |
| `SCR-08` Admin Moderation (`FR-11`) | `GET /admin/listings`, `GET /admin/listings/:id`, `POST /admin/listings/:id/{approve,reject}`, `GET /admin/summary` |
| `SCR-09` Master Data & Fees (`FR-12`) | `/admin/makes`, `/admin/models`, `/admin/body-types`, `/admin/provinces`, `/admin/provinces/:id/fee-schedule` |
| `MODAL-01` Test Drive (`FR-09`) | `POST /listings/:id/appointments` |
| `MODAL-02` Reason (`FR-10`, `FR-11`) | `POST /appointments/:id/decline`, `POST /admin/listings/:id/reject` |
| `MODAL-03` Sold Confirm (`FR-05`) | `POST /listings/:id/sold` |

---

## 7. Functional Requirement → Endpoint Traceability

| FR | Endpoints |
| :--- | :--- |
| `FR-01` | 1, 2, 3, 4, 5 |
| `FR-02` | 5, 6, 7 |
| `FR-03` | 8, 9 |
| `FR-04` | 10, 11, 12, 18, 19, 22, 23, 24 |
| `FR-05` | 20, 21, 25, 26, 27 |
| `FR-06` | 10–15 |
| `FR-07` | 16, 17 |
| `FR-08` | 28, 29, 30 |
| `FR-09` | 31, 32, 33 |
| `FR-10` | 34, 35, 36, 37 |
| `FR-11` | 38, 39, 40, 41, 42 |
| `FR-12` | 43–56 |

---

## 8. Scope Guard — Endpoints That Must NOT Exist

The following were explicitly excluded and must be rejected in review:

- `POST /payments` for full purchase payment, `/invoices`, real-card capture endpoints (`DEC-16`) — sandbox deposit webhook (`#71`) is the only payment callback in v2.0.
- `POST /listings/:id/reserve-with-deposit` as a one-call alias — deposits go through `#66` so idempotency/KYC/ledger stay singular.
- Generic `/conversations` marketplace chat — only listing-scoped threads (`#75`–`#77` + WS `/chat`) exist in v2.0 (`DEC-18`).
- ~~`/comparisons`, `/reports`~~ — **in scope since v1.1** (`DEC-06`, `#57`–`#61`). `/price-alerts` as email/push remains forbidden (`DEC-08`); in-app alerts are `/notifications/price-drops` (`#62`–`#64`).
- ~~`/inspections`~~ — **in scope for v2.0** (`DEC-14`, `#72`–`#74`); inspector dispatch UI is admin-mediated, inspectors hold no user role.
- `/new-cars`, `/auctions`, `/valuations`, `/financing`, `/emi` (`DEC-15`, v2.1).
- `DELETE /admin/makes/:id`, `/admin/models/:id`, `/admin/body-types/:id`, `/admin/provinces/:id` (`BR-10`).
- Any `PATCH /appointments/:id/reschedule` (no `RESCHEDULED` state in v1.0).
- Any `PATCH /users/:id/role` or admin role-escalation endpoint (`BR-09`).

---

## 9. Notes for the Developer Stage

1. Implement the response envelope and error codes exactly; the frontend depends on stable `code` values.
2. Enforce `BR-07` with both the service check and the partial unique index; never rely on a pre-check alone.
3. Enforce `BR-08` in one Prisma interactive transaction with `FOR UPDATE`; do not perform file I/O inside it.
4. `PENDING_APPROVAL` and `SOLD` listings are not editable by sellers; return `409` with the documented codes.
5. `RESERVED` must **not** expose an enabled booking CTA (`BRD` wins over the prototype copy).
6. Keep `askingPrice` as integer VND end-to-end; serialize Prisma `BigInt` to `Number` in the response interceptor.
7. Do not add endpoints outside this catalog without an approved architecture change.

---

## 12. v2.0 Additive Endpoints (`#66`–`#83`) & WebSocket Contract

All v1.0/v1.1 contracts (`#1`–`#65`) remain unchanged and backward compatible. Numbering note: dealer metrics keeps its already-contracted number **`#65`** (planned in v1.1, implemented in v2.0) — see §12.3 — so new v2.0 endpoints run `#66`–`#83` and the distinct business total is **83**.

### 12.1 Endpoint catalog

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 66 | `POST` | `/listings/:id/deposits` | Buyer | `{ paymentToken, idempotencyKey }`; listing `AVAILABLE`/`RESERVED`, dealer `VERIFIED`; amount = 5% clamped 1M–20M; one `HELD`/buyer+listing; returns existing hold on retry (`BR-18`) |
| 67 | `GET` | `/deposits` | Buyer | Own deposits, filter `status`, paginated |
| 68 | `GET` | `/deposits/:id` | Buyer/Seller owner, Admin | Detail with inspection state + ledger summary (`COMP-17`) |
| 69 | `POST` | `/deposits/:id/release` | Admin | Only when inspection `COMPLETED`; else `409 ESCROW_RELEASE_BLOCKED` (`BR-19`) |
| 70 | `POST` | `/deposits/:id/refund` | Admin | `{ reason }` mandatory; terminal `REFUNDED` + ledger |
| 71 | `POST` | `/payments/webhook` | Sandbox signature | `{ gatewayEventId, type, depositRef }`; exactly-once per event id; duplicate → `200` no-op |
| 72 | `POST` | `/listings/:id/inspections` | Buyer/Seller/Dealer/Admin | `{ depositId, scheduledAt }`; requires deposit `HELD`, future slot (`BR-20`) |
| 73 | `GET` | `/inspections/:id` | Participants, Admin | Booking + structured result + badge state |
| 74 | `POST` | `/inspections/:id/result` | Inspector token / Admin | `{ overallResult, accidentFound, floodFound, odoVerified, findings, mediaIds? }` → `COMPLETED`/`FAILED` |
| 75 | `POST` | `/chat/threads` | Buyer | `{ listingId }`; idempotent create/open (seller = listing owner) |
| 76 | `GET` | `/chat/threads` | Buyer/Seller | Own threads + unread counts |
| 77 | `GET` | `/chat/threads/:id/messages` | Participants, Admin | Paginated history ascending |
| 78 | `GET` | `/seller/kyc` | Dealer | Own KYC status + decision history |
| 79 | `POST` | `/seller/kyc/submit` | Dealer | `(Re)submit` documents from `NOT_SUBMITTED`/`REJECTED` → `PENDING` |
| 80 | `GET` | `/admin/kyc?status=` | Admin | KYC review queue |
| 81 | `POST` | `/admin/kyc/:sellerId/decision` | Admin | `{ decision: 'VERIFIED'|'REJECTED', reason? }`; reason required on reject |
| 82 | `GET` | `/admin/escrow?status=` | Admin | Escrow/dispute queue with inspection + age indicators |
| 83 | `GET` | `/admin/escrow/ledger?depositId=` | Admin | Append-only ledger (read-only) |

### 12.2 Sample contracts

**`POST /api/v1/listings/:id/deposits` — `201 Created`**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "listingId": "uuid",
    "askingPriceSnapshot": 685000000,
    "depositAmount": 20000000,
    "status": "HELD",
    "expiresAt": "2026-12-16T09:00:00.000Z",
    "gatewayRef": "sandbox_…"
  }
}
```
- `403 KYC_REQUIRED` (dealer unverified / individual seller), `404 LISTING_NOT_PUBLIC`, `409 DEPOSIT_ALREADY_HELD` is **not** returned for the same buyer (existing hold is returned); a different buyer hitting the hold gets `409 LISTING_ON_HOLD`.

**`POST /api/v1/deposits/:id/release` — `200 OK`**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "RELEASED",
    "decidedBy": "uuid",
    "decidedAt": "2026-12-15T08:30:00.000Z",
    "ledgerEntryId": "uuid"
  }
}
```
- `409 ESCROW_RELEASE_BLOCKED` (inspection not `COMPLETED`), `409 DEPOSIT_ALREADY_DECIDED` on replay.

**`POST /api/v1/inspections/:id/result` — `200 OK`**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "COMPLETED",
    "overallResult": "PASS",
    "accidentFound": false,
    "floodFound": false,
    "odoVerified": true
  }
}
```

### 12.3 WebSocket contract (`/chat` namespace)

| Direction | Event | Payload | Rules |
| :--- | :--- | :--- | :--- |
| C→S | `chat:send` | `{ threadId, body }` | ≤1000 chars, rate-limited; persisted before broadcast |
| S→C | `chat:message` | `{ id, threadId, senderId, body, createdAt }` | Sent to both participants |
| C→S | `chat:read` | `{ threadId }` | Marks partner messages read |
| S→C | `chat:error` | `{ code, message }` | e.g. `THREAD_CLOSED`, `RATE_LIMITED`, `FORBIDDEN_PARTICIPANT` |
| C→S | `chat:kyc`-n/a | — | No other namespaces in v2.0 |

- Auth: same `access_token` cookie validated during handshake; unauthenticated socket → rejected. REST `#75`–`#77` remain the reconnect/recovery path (`NFR-12`).
- `#65 GET /seller/listings/:id/metrics` (contracted in §10) is **implemented in v2.0** as the dealer funnel endpoint (view → booking → deposit); it keeps number `#65`.

### 12.4 New error codes (append to §5 catalog)

| Code | HTTP | Meaning |
| :--- | :--- | :--- |
| `KYC_REQUIRED` | `403` | Dealer is not `VERIFIED` (deposit gate). |
| `LISTING_ON_HOLD` | `409` | Listing already has another buyer's `HELD` deposit. |
| `ESCROW_RELEASE_BLOCKED` | `409` | Release attempted before inspection `COMPLETED`. |
| `DEPOSIT_ALREADY_DECIDED` | `409` | Deposit already `RELEASED`/`REFUNDED`. |
| `INSPECTION_NOT_BOOKABLE` | `409` | Deposit is not `HELD` (or slot invalid). |
| `FORBIDDEN_PARTICIPANT` | `403` | User is not a participant of the chat thread. |
| `THREAD_CLOSED` | `409` | Message attempted on a `CLOSED` thread. |
| `WEBHOOK_SIGNATURE_INVALID` | `401` | Sandbox webhook signature mismatch. |

### 12.5 Screen → endpoint traceability (v2.0 delta)

| Screen / Component | Endpoints |
| :--- | :--- |
| `SCR-11` / `COMP-16`, `COMP-17` Deposit & Escrow | `#66`, `#67`, `#68`, `#71` |
| `SCR-12` / `COMP-18` Inspection | `#72`, `#73`, `#74` |
| `SCR-13` / `COMP-19` Chat | `#75`, `#76`, `#77` + WS `/chat` |
| `SCR-14` / `COMP-20`, `COMP-21` KYC & Escrow console | `#69`, `#70`, `#78`–`#83` |
| `SCR-06` funnel / `COMP-22` | `#65` |

## 13. Architect Sign-off v2.0 (2026-12-14)

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| System Architect | Senior Architect Skill | v2.0 additive blueprint self-checked | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — v2.0 API/DB contract locked for Developer Skill** | 2026-12-14 |

---

## 10. v1.1 Additive Endpoints (`#57`–`#65`)

All v1.0 contracts (`#1`–`#56`) remain unchanged and backward compatible. New endpoints follow the same response envelope, `bigint`→`Number` serialization, and error catalog. No new rate-limit class beyond the existing auth guard.

| # | Method | Endpoint | Roles | Description & Rules |
| :--- | :--- | :--- | :--- | :--- |
| 57 | `GET` | `/comparisons?listingIds=&provinceId=` | Public | 2–3 `AVAILABLE`/`RESERVED` listings; aligned spec/price rows; on-road cost computed server-side with one shared province (`BR-13`, `BR-06`, `NFR-07`). No DB write. |
| 58 | `POST` | `/listings/:id/reports` | Buyer | `{ reasonCategory, note? }`; mandatory category (`BR-14`); listing must be public; one `OPEN` report per buyer+listing → `409 DUPLICATE_OPEN_REPORT`. |
| 59 | `GET` | `/reports?status=&page=&limit=` | Admin | Report queue (`OPEN`/`RESOLVED`), created timestamp + SLA indicator (`BR-15`). |
| 60 | `GET` | `/reports/:id` | Admin | Detail: category, note, target listing preview, reporter, resolution/audit fields. |
| 61 | `POST` | `/reports/:id/resolve` | Admin | `{ action: 'DISMISS'|'REQUEUE'|'REJECT', reason? }`; reason required for `REJECT` (`BR-05`); `REQUEUE` → listing `PENDING_APPROVAL`, `REJECT` → `REJECTED`; persists actor/time/action/reason (`BR-15`). |
| 62 | `GET` | `/notifications/price-drops` | Buyer | Alerts `UNREAD`/`READ` with `oldPrice`, `newPrice`, listing summary, deep link (`BR-16`). |
| 63 | `POST` | `/notifications/price-drops/:id/read` | Buyer owner | `UNREAD → READ`; idempotent (`200` if already read). |
| 64 | `GET` | `/notifications/unread-count` | Buyer | Count for `COMP-01`/`COMP-12` badge. |
| 65 | `GET` | `/seller/listings/:id/metrics` | Seller/Dealer owner | Stretch `FT-16`/`BR-17`: aggregated view count + booking-conversion, no viewer PII. |

### 10.1 Sample contracts

**`GET /api/v1/comparisons?listingIds=<id1>&listingIds=<id2>&provinceId=<uuid>` — `200 OK`**
```json
{
  "success": true,
  "data": {
    "provinceId": "uuid",
    "vehicles": [
      {
        "listingId": "uuid",
        "title": "2021 Mazda CX-5",
        "askingPrice": 685000000,
        "status": "AVAILABLE",
        "specs": { "year": 2021, "odoKm": 34000, "transmission": "AT", "fuelType": "GASOLINE" },
        "onRoadEstimate": { "total": 701480700, "fallbackApplied": false }
      }
    ],
    "disclaimer": "Reference estimate only; final fees are determined by local authorities."
  }
}
```
- `400 INVALID_COMPARISON_SIZE` when fewer than 2 or more than 3 ids; `404 LISTING_NOT_PUBLIC` for a non-`AVAILABLE`/`RESERVED` listing.

**`POST /api/v1/listings/:id/reports` — `201 Created`**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "listingId": "uuid",
    "reasonCategory": "STALE_SOLD",
    "note": "Already sold elsewhere",
    "status": "OPEN",
    "createdAt": "2026-12-14T09:00:00Z"
  }
}
```
- `409 DUPLICATE_OPEN_REPORT` via the partial unique index (`BR-14`); `403` for non-Buyer roles; `404` for non-public listing.

**`POST /api/v1/reports/:id/resolve` — `200 OK`**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "RESOLVED",
    "resolutionAction": "REQUEUE",
    "resolvedBy": "uuid",
    "resolvedAt": "2026-12-14T10:12:00Z",
    "listingStatus": "PENDING_APPROVAL"
  }
}
```
- `409 REPORT_ALREADY_RESOLVED` when the row is no longer `OPEN`; `400 REASON_REQUIRED` for `REJECT` with blank reason.

**`GET /api/v1/notifications/price-drops` — `200 OK`**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "listingId": "uuid",
        "title": "2019 Toyota Camry 2.0",
        "oldPrice": 720000000,
        "newPrice": 685000000,
        "status": "UNREAD",
        "createdAt": "2026-12-14T10:12:00Z"
      }
    ],
    "unreadCount": 1
  }
}
```

### 10.2 New error codes (append to §5 catalog)

| Code | HTTP | Meaning |
| :--- | :--- | :--- |
| `INVALID_COMPARISON_SIZE` | `400` | Comparison selection is not 2–3 vehicles. |
| `LISTING_NOT_PUBLIC` | `404` | Listing is not `AVAILABLE`/`RESERVED` for comparison or reporting. |
| `DUPLICATE_OPEN_REPORT` | `409` | Buyer already has an `OPEN` report on this listing. |
| `REPORT_ALREADY_RESOLVED` | `409` | Resolution attempted on a non-`OPEN` report. |
| `REASON_REQUIRED` | `400` | `REJECT` resolution without a non-blank reason. |
| `ALERT_NOT_OWNED` | `403` | Buyer tried to read another buyer's alert. |

### 10.3 Screen → endpoint traceability (v1.1 delta)

| Screen / Component | Endpoints |
| :--- | :--- |
| `SCR-10` / `COMP-11` Comparison | `#57` |
| `SCR-02` → `MODAL-04` / `COMP-13` Report | `#58` |
| `SCR-08` Reports tab / `COMP-14` | `#59`, `#60`, `#61` |
| `SCR-05` / `COMP-12` price-drop badge | `#62`, `#63`, `#64` |
| Dealer metrics (stretch) / `COMP-15` outcome banner | `#65`, `#60` |

## 11. Architect Sign-off (2026-12-14)

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| System Architect | Senior Architect Skill | v1.1 additive API catalog self-checked | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — API contract locked for Developer Skill** | 2026-12-14 |
