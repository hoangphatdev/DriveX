# System Architecture Blueprint: DriveX

## 1. Document Control & Scope

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform (Vietnam, used cars)
- **Architecture Version:** v2.0 (v1.0/v1.1 Accepted + additive Deposit/Escrow, Inspection, Chat, KYC)
- **Document Status:** `LOCKED — Architect Signed-Off 2026-12-14`
- **Upstream:** `docs/planning/brd.md` (`BR-01`–`BR-22`), `docs/planning/traceability-matrix.md`, `docs/design/screen-spec.md` (`SCR-01`–`SCR-14`), `docs/design/user-flow.md`, `docs/product/decision-log.md` (`DEC-01`–`DEC-22`)
- **Scope:** v1.0/v1.1 baselines unchanged; v2.0 adds deposit/escrow (`FT-17`), inspection (`FT-18`), KYC/dispute console (`FT-19`), real-time chat (`FT-12`) and dealer funnel (`FT-16`) via additive modules/tables/endpoints (§17–§19). Forbidden in v2.0: full purchase payment / real card storage (`DEC-16`), native app, New Car, EMI (`DEC-15`), email/push providers, AI valuation, auctions, CSV import, reminders, `Rescheduled`.
- **Business Rule Numbering:** Locked BRD numbering `BR-01`–`BR-22` (`BR-06` = on-road cost, `BR-07` = booking guard, `BR-08` = sale cascade, `BR-13`–`BR-17` = v1.1 additive, `BR-18`–`BR-22` = v2.0 additive).

### 1.1. Resolved Document Conflicts

| Conflict | Resolution applied in this blueprint |
| :--- | :--- |
| `SCR-02`/`COMP-07` imply `Reserved` cars are bookable; `BRD §2.3`, `BR-07`, `§4.2` restrict booking to `Available` | **BRD wins.** Booking API and UI must disable *Book Test Drive* for `Reserved`. Design copy on `SCR-02`/`COMP-07` is treated as drift to be corrected by the Dev stage. |
| `SCR-07` says manufacturing year `1980+`; `BR-02` says `1990+` | **BRD wins: `1990`–current year.** |
| Appointment state `Rescheduled` appears in older templates/prototype assumptions | **Removed from v1.0.** Valid states are `Pending`, `Confirmed`, `Declined`, `Completed`, `Cancelled`. A time change = decline + new booking. |
| Role labels `Verified Dealer` vs registration `Dealership / Showroom` | Persisted role is `DEALER`; the public label "Verified Dealer" is a presentation constant. **No KYC workflow** is introduced (v2.0 scope). |

---

## 2. Architectural Principles

1. **Server is the only authority.** Client route guards are UX; every protected operation is re-checked by JWT + role + ownership on the API (`NFR-03`).
2. **Database enforces invariants that concurrency can break.** Booking uniqueness (`BR-07`), quota serialization (`BR-03`), and sale cascade (`BR-08`) rely on DB constraints/locks, not best-effort application checks.
3. **One transaction per business decision.** `Mark Sold` and appointment cancellation commit together (`NFR-04`).
4. **Moderation is a gate, not a flag.** Any critical change to a public listing returns it to `Pending Approval` (`BR-04`).
5. **Master data is append/soft-deactivate only.** No hard deletes for referenced records (`BR-10`).
6. **Money is integer VND.** No floating point in storage or API (`BR-06`, `BR-12`).
7. **Storage is an adapter.** Listing code never talks to disk/S3 directly; it calls `StorageService`.
8. **No out-of-scope surface area.** No speculative tables/endpoints for deferred features.

---

## 3. High-Level Container Architecture

```mermaid
flowchart TB
    subgraph Client["Client Layer — Responsive Web (1440px / 375px)"]
        WebApp["React 19 SPA<br/>Vite · TypeScript · Tailwind · React Router · Lucide<br/>SCR-01 … SCR-09 · MODAL-01 … MODAL-03"]
    end

    subgraph Backend["Backend Layer — NestJS Modular Monolith (/api/v1)"]
        Edge["Edge Pipeline<br/>Helmet · CORS · RateLimit · CookieParser"]
        Guard["AuthN/AuthZ<br/>JwtAuthGuard → RolesGuard → Ownership"]
        Pipe["ValidationPipe<br/>DTO whitelist + transform"]
        Filter["Global Exception Filter<br/>error envelope + requestId"]

        AuthMod["auth"]
        UserMod["users / sellers"]
        CatMod["catalog"]
        ListMod["listings"]
        MediaMod["media"]
        BookMod["bookings"]
        WishMod["wishlist"]
        AdminMod["admin"]
        Common["common<br/>PrismaService · StorageService · pagination · logger"]
    end

    subgraph Data["Persistence & Storage"]
        PG[("PostgreSQL 16<br/>13 tables · partial indexes · trigram")]
        FS[/"Local /uploads<br/>LocalDiskStorage"/]
        Obj[("Cloudinary / S3 / R2<br/>future adapter")]
    end

    WebApp -- "HTTPS · JSON · HTTP-only cookies" --> Edge
    WebApp -- "multipart (images)" --> Edge
    Edge --> Guard --> Pipe --> AuthMod & UserMod & CatMod & ListMod & MediaMod & BookMod & WishMod & AdminMod
    AuthMod & UserMod & CatMod & ListMod & MediaMod & BookMod & WishMod & AdminMod --> Common
    Common --> PG
    MediaMod --> FS
    FS -. "provider swap, no API change" .-> Obj
    AuthMod & UserMod & CatMod & ListMod & MediaMod & BookMod & WishMod & AdminMod --> Filter
```

---

## 4. Backend Modules

### 4.1. Module Responsibilities

| Module | Responsibilities | Owned tables | Key FR |
| :--- | :--- | :--- | :--- |
| `auth` | Register (Buyer / Individual Seller / Dealership), login, refresh rotation, logout, password hashing, cookie issuance | `users`, `refresh_tokens` | `FR-01` |
| `users` | `GET/PATCH /me`, change password, seller profile creation, public storefront profile | `users`, `seller_profiles`, `provinces` (read) | `FR-02`, `FR-03` |
| `catalog` | Public active master data; Admin CRUD + soft deactivate; fee schedule read/update | `makes`, `models`, `body_types`, `provinces`, `regional_fee_schedules` | `FR-06`, `FR-12` |
| `listings` | Create/edit/submit, critical-field diff, lifecycle actions, public search, detail, on-road estimator | `car_listings`, `car_images` | `FR-04`, `FR-05`, `FR-06`, `FR-07` |
| `media` | Multipart upload, MIME/size validation, orphan cleanup, static serving | `media_assets` | `FR-04`, `NFR-05` |
| `bookings` | Create/cancel/confirm/decline/complete appointments, booking guards | `test_drive_appointments` | `FR-09`, `FR-10` |
| `wishlist` | Save/remove/list buyer wishlist, retain `Sold` items | `wishlists` | `FR-08` |
| `admin` | Moderation queue, inspect, approve/reject, dashboard summary | `car_listings` (write), master data (write) | `FR-11`, `FR-12` |
| `common` | Prisma, guards, decorators, filters, interceptors, pagination, storage, clock | — | `NFR-03` |

### 4.2. Dependency Rules

- Controllers are thin: auth decorators, DTO validation, call one service method, return DTO.
- Services own business rules and transactions. Cross-module reads go through the other module's **service**, never its Prisma repository.
- `listings` may call `catalog` (master data validation) and `media` (asset ownership check).
- `bookings` may read `listings` via a narrow `ListingAccessService` (status/owner lookup) but never mutate listings.
- `admin` orchestrates `listings` + `catalog` services; it does not duplicate their rules.
- `common` has no dependency on domain modules.

### 4.3. Folder Structure

```text
apps/api/src/
  main.ts
  app.module.ts
  common/
    guards/{jwt-auth.guard.ts, roles.guard.ts}
    decorators/{public.decorator.ts, roles.decorator.ts, current-user.decorator.ts}
    filters/http-exception.filter.ts
    interceptors/{response.interceptor.ts, request-id.interceptor.ts}
    prisma/prisma.service.ts
    storage/{storage.interface.ts, local-disk.storage.ts, storage.module.ts}
    dto/{pagination.dto.ts, error.dto.ts}
  modules/
    auth/{auth.controller.ts, auth.service.ts, token.service.ts, dto/}
    users/{users.controller.ts, users.service.ts, seller-profile.service.ts, dto/}
    catalog/{catalog.controller.ts, catalog.service.ts, admin-catalog.controller.ts, dto/}
    listings/{listings.controller.ts, seller-listings.controller.ts, listings.service.ts,
              listing-lifecycle.service.ts, listing-search.service.ts,
              on-road-cost.service.ts, listing-access.service.ts, dto/}
    media/{media.controller.ts, media.service.ts, image-validation.ts}
    bookings/{bookings.controller.ts, seller-bookings.controller.ts, bookings.service.ts, dto/}
    wishlist/{wishlist.controller.ts, wishlist.service.ts}
    admin/{admin-moderation.controller.ts, admin-summary.controller.ts, admin.service.ts, dto/}
  prisma/{schema.prisma, migrations/, seed.ts}
apps/web/src/
  app/{router.tsx, providers.tsx}
  features/{auth,catalog,listings,bookings,wishlist,admin,seller}/
  components/{ui,layout,domain}/
  lib/{api-client.ts, formatters.ts, guards.tsx}
packages/shared/src/
  enums.ts
  constants.ts
  contracts/{auth,listing,booking,admin,master-data}.ts
  validation/{phone.ts, image.ts, listing.ts}
```

---

## 5. Request Pipeline

```mermaid
flowchart LR
    A["HTTP request"] --> B["Helmet · CORS · Rate limit · Cookie parser"]
    B --> C{"@Public()?"}
    C -- "Yes" --> G["ValidationPipe"]
    C -- "No" --> D["JwtAuthGuard<br/>verify access token"]
    D -->|"missing/expired"| E["401 UNAUTHENTICATED"]
    D --> F["RolesGuard<br/>@Roles(...)"]
    F -->|"wrong role"| H["403 FORBIDDEN_ROLE"]
    F --> G
    G -->|"invalid DTO"| I["400 VALIDATION_ERROR"]
    G --> J["Controller"]
    J --> K["Service<br/>ownership check + business rules + transaction"]
    K -->|"domain conflict"| L["409 / 422 error code"]
    K --> M["Prisma / StorageService"]
    M --> N["Response interceptor<br/>{ success, data, meta? }"]
    N --> O["HTTP 2xx"]
```

- `JwtAuthGuard` is registered globally; `@Public()` opts out (`/auth/*`, public catalog, public listing search/detail).
- Optional-auth endpoints (e.g., `GET /listings/:id` to allow owners/Admin to see non-public states) use `@OptionalAuth()`; absence of a token is allowed, but a non-public listing still requires an authorized identity.
- Ownership is **never** expressed only by role: seller endpoints verify `car_listings.seller_id = actor.id`; buyer endpoints verify `buyer_id = actor.id`.
- All errors use one envelope with a stable machine code (see `api-spec.md` §5).

---

## 6. Domain State Machines

### 6.1. Listing Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Save as Draft
    [*] --> PENDING_APPROVAL : Create & Submit (BR-02, BR-03)
    DRAFT --> PENDING_APPROVAL : Submit for Review
    PENDING_APPROVAL --> AVAILABLE : Admin Approves (BR-03 quota)
    PENDING_APPROVAL --> REJECTED : Admin Rejects (BR-05 reason)
    REJECTED --> PENDING_APPROVAL : Seller fixes & resubmits
    AVAILABLE --> PENDING_APPROVAL : Critical edit (BR-04)
    RESERVED --> PENDING_APPROVAL : Critical edit (BR-04)
    AVAILABLE --> RESERVED : Mark Reserved
    RESERVED --> AVAILABLE : Revert (BR-03 quota)
    AVAILABLE --> SOLD : Mark Sold (BR-08)
    RESERVED --> SOLD : Mark Sold (BR-08)
    SOLD --> [*] : Terminal — specs & price locked
```

**Guards**

| Transition | Actor | Guard | Side effects |
| :--- | :--- | :--- | :--- |
| `DRAFT/REJECTED → PENDING_APPROVAL` | Owner seller | Full validation (`BR-02`), 3–15 photos, active master data, quota pre-check (`BR-03`) | `submitted_at = now()`, clears previous rejection banner |
| `PENDING_APPROVAL → AVAILABLE` | Admin | Individual Seller `Available` count < 3, locked seller row | `approved_by`, `approved_at`, `published_at = now()` |
| `PENDING_APPROVAL → REJECTED` | Admin | Non-empty `reason` (`BR-05`) | `rejection_reason` saved and surfaced on `SCR-06` |
| `AVAILABLE/RESERVED → PENDING_APPROVAL` | Owner seller | At least one critical field changed (`ADR-11`) | `published_at = null`; hidden from public search |
| `AVAILABLE → RESERVED` | Owner seller | Owns listing | Badge on `SCR-01`/`SCR-02`; booking still allowed (status is `RESERVED` but `BR-07` allows only `AVAILABLE` → booking disabled) |
| `RESERVED → AVAILABLE` | Owner seller | Quota check for Individual Seller | Re-enables booking |
| `AVAILABLE/RESERVED → SOLD` | Owner seller | Ownership + confirmation flag | Atomic cascade (`BR-08`), specs/price locked, hidden from search |
| Any edit on `SOLD` | — | Forbidden | `409 LISTING_LOCKED` |
| Any edit on `PENDING_APPROVAL` | — | Forbidden | `409 LISTING_UNDER_REVIEW` |

> Note: because `BR-07` allows booking only on `AVAILABLE`, marking a car `RESERVED` automatically disables new bookings. Existing `PENDING`/`CONFIRMED` appointments remain until the seller marks the car `SOLD` (cascade) or handles them individually. This is consistent with the locked BRD.

### 6.2. Appointment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING : Buyer books on AVAILABLE car (BR-07)
    PENDING --> CONFIRMED : Seller confirms
    PENDING --> DECLINED : Seller declines (BR-05 reason)
    PENDING --> CANCELLED : Buyer cancels OR car marked SOLD (BR-08)
    CONFIRMED --> COMPLETED : Seller marks completed
    CONFIRMED --> CANCELLED : Buyer cancels OR car marked SOLD (BR-08)
    DECLINED --> [*]
    COMPLETED --> [*]
    CANCELLED --> [*]
```

- No `Rescheduled` state in v1.0.
- Seller cannot cancel a `CONFIRMED` appointment; only Buyer cancel or system cascade.
- Buyer cancel reason is fixed: `"Cancelled by Buyer"`; system cascade reason is fixed: `"Vehicle has been sold"`.

---

## 7. Critical Sequence Flows

### 7.1. Register / Login / Refresh Rotation

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant API as auth.service
    participant DB as PostgreSQL
    U->>API: POST /auth/register
    API->>DB: check email/phone uniqueness
    API->>API: hash password (argon2id)
    API->>DB: INSERT users (+ seller_profiles if seller) in one tx
    API->>DB: INSERT refresh_tokens (sha256 hash)
    API-->>U: 201 + Set-Cookie access_token, refresh_token

    U->>API: POST /auth/refresh (refresh cookie)
    API->>DB: find token by hash, check not revoked/expired
    alt token reuse detected
        API->>DB: revoke all active refresh tokens for this user
        API-->>U: 401 REFRESH_TOKEN_REUSED
    else valid
        API->>DB: revoke old token, insert rotated token
        API-->>U: 200 + new cookie pair
    end
```

### 7.2. Atomic Vehicle Sale & Appointment Auto-Cancellation (`BR-08`, `NFR-04`)

```mermaid
sequenceDiagram
    autonumber
    actor S as Seller
    participant API as listing-lifecycle.service
    participant DB as PostgreSQL

    S->>API: POST /listings/:id/sold { confirm: true }
    API->>API: JWT + role SELLER/DEALER + ownership check
    API->>DB: BEGIN
    API->>DB: SELECT id, seller_id, status FROM car_listings WHERE id = :id FOR UPDATE
    alt not owner or status not AVAILABLE/RESERVED
        API->>DB: ROLLBACK
        API-->>S: 403 / 409 INVALID_LISTING_STATE
    else valid
        API->>DB: UPDATE car_listings SET status='SOLD', sold_at=now()
        API->>DB: UPDATE test_drive_appointments<br/>SET status='CANCELLED', cancelled_by='SYSTEM',<br/>cancellation_reason='Vehicle has been sold'<br/>WHERE listing_id=:id AND status IN ('PENDING','CONFIRMED')
        API->>DB: COMMIT
        API-->>S: 200 { status:'SOLD', cancelledAppointmentsCount:n }
    end
```

```sql
BEGIN;
SELECT id, seller_id, status
  FROM car_listings
 WHERE id = $listingId
   FOR UPDATE;

-- Guard: seller_id = $actorId AND status IN ('AVAILABLE','RESERVED')

UPDATE car_listings
   SET status = 'SOLD', sold_at = now(), updated_at = now()
 WHERE id = $listingId;

UPDATE test_drive_appointments
   SET status = 'CANCELLED',
       cancelled_by = 'SYSTEM',
       cancellation_reason = 'Vehicle has been sold',
       updated_at = now()
 WHERE listing_id = $listingId
   AND status IN ('PENDING','CONFIRMED');

COMMIT;
```

**Why the lock matters:** the booking transaction also takes `FOR UPDATE` on the same listing row. Therefore either the booking commits first and the cascade cancels it, or the sale commits first and the booking sees `SOLD` and is rejected with `409 CAR_NOT_AVAILABLE`. No interleaving can leave an active appointment on a sold car.

### 7.3. Create Booking with Duplicate Guard (`BR-07`)

```mermaid
sequenceDiagram
    autonumber
    actor B as Buyer
    participant API as bookings.service
    participant DB as PostgreSQL

    B->>API: POST /listings/:id/appointments
    API->>API: role must be BUYER; validate VN phone, future date/slot (Asia/Ho_Chi_Minh)
    API->>DB: BEGIN
    API->>DB: SELECT status FROM car_listings WHERE id=:id FOR UPDATE
    alt status != 'AVAILABLE'
        API->>DB: ROLLBACK
        API-->>B: 409 CAR_NOT_AVAILABLE
    else AVAILABLE
        API->>DB: INSERT test_drive_appointments (PENDING)
        Note over DB: partial unique index<br/>uq_appt_active_per_buyer_car
        alt unique violation (23505)
            API->>DB: ROLLBACK
            API-->>B: 409 DUPLICATE_ACTIVE_BOOKING
        else inserted
            API->>DB: COMMIT
            API-->>B: 201 { status:'PENDING' }
        end
    end
```

### 7.4. Admin Approve with Individual Seller Quota (`BR-03`)

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin
    participant API as admin.service
    participant DB as PostgreSQL

    A->>API: POST /admin/listings/:id/approve
    API->>DB: BEGIN
    API->>DB: SELECT * FROM car_listings WHERE id=:id FOR UPDATE
    alt status != PENDING_APPROVAL
        API-->>A: 409 INVALID_LISTING_STATE
    else pending
        API->>DB: SELECT id, role FROM users WHERE id=:sellerId FOR UPDATE
        API->>DB: SELECT count(*) FROM car_listings<br/>WHERE seller_id=:sellerId AND status='AVAILABLE'
        alt role=INDIVIDUAL_SELLER and count >= 3
            API->>DB: ROLLBACK
            API-->>A: 409 SELLER_QUOTA_EXCEEDED
        else allowed
            API->>DB: UPDATE car_listings SET status='AVAILABLE',<br/>approved_by=:adminId, approved_at=now(), published_at=now()
            API->>DB: COMMIT
            API-->>A: 200 { status:'AVAILABLE' }
        end
    end
```

### 7.5. Critical Edit Re-Approval (`BR-04`)

```mermaid
sequenceDiagram
    autonumber
    actor S as Seller
    participant API as listings.service
    participant DB as PostgreSQL

    S->>API: PATCH /listings/:id
    API->>DB: SELECT listing + current images
    API->>API: diff payload vs current (field-level; images by mediaId/sortOrder/isPrimary)
    alt listing SOLD
        API-->>S: 409 LISTING_LOCKED
    else listing PENDING_APPROVAL
        API-->>S: 409 LISTING_UNDER_REVIEW
    else only description/exteriorColor changed
        API->>DB: UPDATE listing (status unchanged)
        API-->>S: 200 { status: previous }
    else critical change on AVAILABLE/RESERVED
        API->>DB: BEGIN; UPDATE listing SET ..., status='PENDING_APPROVAL', published_at=NULL; COMMIT
        API-->>S: 200 { status:'PENDING_APPROVAL', requiresReview:true }
    end
```

```ts
const NON_CRITICAL_FIELDS = new Set(['description', 'exteriorColor']);

const changedFields = diffListing(current, dto);
const touchesCritical = changedFields.some((f) => !NON_CRITICAL_FIELDS.has(f));
```

### 7.6. Media Upload & Attach

```mermaid
sequenceDiagram
    autonumber
    actor S as Seller
    participant API as media.service
    participant FS as LocalDiskStorage
    participant DB as PostgreSQL

    S->>API: POST /media/images (multipart, up to 15 files)
    API->>API: auth + role; validate count, magic-byte MIME, size <= 5MB
    API->>FS: put(file) -> storage_key
    API->>DB: INSERT media_assets (status='PENDING', owner_id=actor)
    API-->>S: 201 [{ mediaId, url, width, height }]

    S->>API: POST /listings { images:[{mediaId, sortOrder, isPrimary}], mode }
    API->>DB: verify media ownership + status PENDING
    API->>DB: tx: INSERT car_listings + car_images; UPDATE media_assets status='ATTACHED'
    API-->>S: 201 listing
```

- Replacing/removing an image on an `AVAILABLE` listing counts as a critical change (`BR-04`).
- Unattached `PENDING` assets older than 24 hours are deleted by an infrastructure cleanup job (no UI).

---

## 8. Concurrency & Transaction Matrix

| Flow | Isolation / lock | Invariant protected |
| :--- | :--- | :--- |
| Create/submit listing | Read committed; master-data reads | `BR-02` validation; no duplicate active listing requirement |
| Submit / unreserve / approve | `users` row `FOR UPDATE` + count | `BR-03` max 3 `AVAILABLE` for `INDIVIDUAL_SELLER` |
| Edit listing | Row read + optimistic `updated_at` check (optional) | `BR-04` correct status reset; no lost update |
| Mark sold | `car_listings` row `FOR UPDATE` + single tx | `BR-08`, `NFR-04` zero active appointments on sold car |
| Create booking | `car_listings` row `FOR UPDATE` + partial unique index | `BR-07` only `AVAILABLE`; one active booking per buyer+car |
| Cancel/confirm/decline/complete | Row `FOR UPDATE` on appointment | Valid state transition only |
| Wishlist add | Unique `(buyer_id, listing_id)`; `ON CONFLICT DO NOTHING` | Idempotent save |
| Master data rename | Single tx updates records + refreshes `search_text` | Search consistency |
| Fee update | Row update | Immediate estimator propagation (`BR-06`) |

**Deadlock avoidance:** always lock in the order `car_listings` → `test_drive_appointments`; for quota, lock `users` before counting `car_listings`. Never hold a lock while performing file I/O (upload completes before the listing transaction).

---

## 9. Security Architecture

### 9.1. RBAC Capability Matrix

| Capability | Guest | Buyer | Individual Seller | Dealer | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Public search / detail / storefront / estimator | ✅ | ✅ | ✅ (read) | ✅ (read) | ✅ (read) |
| Register / login | ✅ | — | — | — | — |
| Update own profile / password | ❌ | ✅ | ✅ | ✅ | ✅ |
| Wishlist | ❌ (401) | ✅ | ❌ 403 | ❌ 403 | ❌ 403 |
| Book / cancel own appointment | ❌ (401) | ✅ | ❌ 403 | ❌ 403 | ❌ 403 |
| Create/edit own listings | ❌ | ❌ 403 | ✅ (cap 3) | ✅ (uncapped) | ❌ 403 |
| Reserve / unreserve / mark sold own listing | ❌ | ❌ 403 | ✅ | ✅ | ❌ 403 |
| Confirm/decline/complete appointments on own cars | ❌ | ❌ 403 | ✅ | ✅ | ❌ 403 |
| Moderation queue / approve / reject | ❌ | ❌ 403 | ❌ 403 | ❌ 403 | ✅ |
| Master data & fee configuration | ❌ | ❌ 403 | ❌ 403 | ❌ 403 | ✅ |

### 9.2. Controls

| Control | Implementation |
| :--- | :--- |
| Password storage | `argon2id` (memory 19 MiB, iterations 2, parallelism 1) or `bcryptjs` cost 12 fallback |
| Access token | JWT `15m`, claims `sub`, `role`, `sid`; signed HS256 with `JWT_ACCESS_SECRET` |
| Refresh token | JWT `7d`, hashed SHA-256 in DB, rotated on every refresh, revoked on logout/reuse |
| Cookies | `HttpOnly`, `Secure` in prod, `SameSite=Lax` (or `None` + CSRF token per `ADR-13`), `Path=/` (access) / `/api/v1/auth` (refresh) |
| CSRF | Double-submit `XSRF-TOKEN` + `X-XSRF-TOKEN` when `CSRF_ENABLED=true` |
| RBAC | Global guard + `@Roles()` + ownership checks in services; deny-by-default |
| Enumeration protection | Non-public listings return `403` to authenticated non-owners, `401` to guests; `404` only when the ID does not exist |
| Rate limiting | auth 10/min/IP; upload 30/min/user; default 300/min/IP |
| Input validation | DTO whitelist, `forbidNonWhitelisted`, numeric bounds, enum validation, string length caps |
| File upload | Magic-byte sniffing (not just `Content-Type`), extension allowlist, size cap, randomized storage keys, no executable serving |
| Headers | Helmet defaults; explicit CORS allowlist with credentials |
| Secrets | Environment only; `.env` git-ignored; production secrets rotated |
| Logging | No passwords/tokens/phones in logs; request-id correlation; PII minimized |

### 9.3. Role Immutability

`users.role` is set at registration and cannot be changed by any public/profile endpoint. Admin provisioning is seed/ops-only; no "change role" API exists in v1.0. This prevents privilege escalation and satisfies `BR-09`/`NFR-03`.

---

## 10. Search & Performance Design (`NFR-01`)

### 10.1. Query Shape

```sql
SELECT l.id, l.title, l.status, l.asking_price, l.manufacturing_year,
       l.mileage_odo, l.transmission, l.fuel_type, l.published_at,
       m.name AS make_name, mo.name AS model_name,
       bt.name AS body_type_name, p.name AS province_name,
       pi.storage_key AS primary_image_key,
       (SELECT count(*) FROM car_images ci WHERE ci.listing_id = l.id) AS photo_count
  FROM car_listings l
  JOIN makes m        ON m.id = l.make_id
  JOIN models mo      ON mo.id = l.model_id
  JOIN body_types bt  ON bt.id = l.body_type_id
  JOIN provinces p    ON p.id = l.province_id
  LEFT JOIN LATERAL (
    SELECT ma.storage_key
      FROM car_images ci
      JOIN media_assets ma ON ma.id = ci.media_id
     WHERE ci.listing_id = l.id
     ORDER BY ci.is_primary DESC, ci.sort_order ASC
     LIMIT 1
  ) pi ON true
 WHERE l.status IN ('AVAILABLE','RESERVED')
   AND ($1::uuid IS NULL OR l.make_id = $1)
   AND ($2::uuid IS NULL OR l.model_id = $2)
   AND ($3::bigint IS NULL OR l.asking_price >= $3)
   AND ($4::bigint IS NULL OR l.asking_price <= $4)
   AND ($5::smallint IS NULL OR l.manufacturing_year >= $5)
   AND ($6::smallint IS NULL OR l.manufacturing_year <= $6)
   AND ($7::int IS NULL OR l.mileage_odo <= $7)
   AND ($8::text[] IS NULL OR l.transmission = ANY($8))
   AND ($9::text[] IS NULL OR l.fuel_type = ANY($9))
   AND ($10::uuid IS NULL OR l.body_type_id = $10)
   AND ($11::uuid IS NULL OR l.province_id = $11)
   AND ($12::text IS NULL OR l.search_text ILIKE '%' || $12 || '%')
 ORDER BY
   CASE WHEN $13 = 'price_asc'  THEN l.asking_price END ASC,
   CASE WHEN $13 = 'price_desc' THEN l.asking_price END DESC,
   CASE WHEN $13 = 'odo_asc'    THEN l.mileage_odo END ASC,
   CASE WHEN $13 = 'newest' OR $13 IS NULL THEN l.published_at END DESC
 LIMIT $14 OFFSET $15;
```

- `search_text` is maintained by `listings.service`: `unaccent(lower(title || ' ' || make || ' ' || model || ' ' || bodyType || ' ' || province))`.
- Count query uses the same predicates; total is cached per filter set for 30 seconds in-memory (optional, single instance) — not required for correctness.
- Target: p95 < 500 ms at 10,000 listings; measured with `EXPLAIN (ANALYZE, BUFFERS)`.

### 10.2. Index Set

See `database-schema.md` §5 for full DDL. Summary: 7 partial B-tree indexes scoped to `AVAILABLE`/`RESERVED`, 1 GIN trigram index on `search_text`, seller/status and moderation indexes, plus booking partial unique index.

### 10.3. Frontend Performance

- Debounced keyword input (300 ms); filter state mirrored in URL query string.
- Server pagination (20/page); skeleton cards; image `loading="lazy"` + fixed aspect ratio to avoid layout shift.
- Master data fetched once via `/catalog/bootstrap` and cached in React context for the session.

---

## 11. Deployment Topology

### 11.1. Local / Demo

```mermaid
flowchart LR
    Browser -->|"http://localhost:5173"| Vite["Vite dev server<br/>proxy /api → :3000"]
    Vite -->|"/api"| Nest["NestJS :3000"]
    Nest --> PG[("PostgreSQL :5432<br/>Docker Compose")]
    Nest --> Disk[/"./uploads"/]
```

### 11.2. Production (Target)

```mermaid
flowchart LR
    User -->|"https://app.drivex.vn"| Vercel["Vercel static SPA"]
    Vercel -->|"https://api.drivex.vn/api/v1<br/>cookies SameSite=Lax"| Render["Render / Railway<br/>NestJS"]
    Render --> DB[("Neon / Supabase<br/>PostgreSQL 16")]
    Render --> Store[("Persistent disk / S3-R2<br/>via StorageService")]
```

- **Web/API must share a parent domain** for cookie auth (`ADR-13`). Otherwise enable CSRF double-submit.
- `/uploads` on ephemeral hosts is not durable; production must attach a persistent disk or switch to object storage.
- Health endpoint: `GET /api/v1/health` (public, no DB secrets) returns `{ status, uptime }`; DB readiness checked separately.

---

## 12. Traceability: Functional Requirements → Modules

| FR | Primary module(s) | Tables | API group |
| :--- | :--- | :--- | :--- |
| `FR-01` Registration, Login & RBAC | `auth`, `common` | `users`, `refresh_tokens`, `seller_profiles` | `/auth/*`, `/me` |
| `FR-02` Profile & Password | `users` | `users` | `/me`, `/me/password` |
| `FR-03` Seller Storefront | `users`, `listings` | `seller_profiles`, `car_listings` | `/sellers/:id`, `/sellers/:id/listings` |
| `FR-04` Listing Create/Edit | `listings`, `media`, `catalog` | `car_listings`, `car_images`, `media_assets`, master data | `/listings`, `/media/images` |
| `FR-05` Status Lifecycle | `listings` | `car_listings`, `test_drive_appointments` | `/listings/:id/{submit,reserve,unreserve,sold}` |
| `FR-06` Search/Filter/Sort | `listings` | `car_listings` + master data | `GET /listings` |
| `FR-07` Detail & On-Road Cost | `listings` | `car_listings`, `car_images`, `regional_fee_schedules` | `GET /listings/:id`, `/on-road-cost` |
| `FR-08` Wishlist | `wishlist` | `wishlists` | `/wishlist` |
| `FR-09` Booking | `bookings` | `test_drive_appointments` | `/listings/:id/appointments`, `/appointments` |
| `FR-10` Seller Lead Management | `bookings` | `test_drive_appointments` | `/seller/appointments`, `.../{confirm,decline,complete}` |
| `FR-11` Admin Moderation | `admin`, `listings` | `car_listings` | `/admin/listings`, `/admin/summary` |
| `FR-12` Master Data & Fees | `catalog`, `admin` | `makes`, `models`, `body_types`, `provinces`, `regional_fee_schedules` | `/admin/*` |

---

## 13. Explicit Non-Goals (Architecture Guard)

The following are **not** present and must not be added under this architecture baseline:

- Payment, deposit, escrow, refund, invoice, or transaction tables/endpoints (`DEC-03`).
- Native app APIs, push notifications, real-time sockets (`DEC-04`, `DEC-05`).
- Inspection dispatch, inspection reports, KYC/license verification workflows (`DEC-04`).
- Chat/messages, deposit/escrow and inspection dispatch are **v2.0-locked** (`DEC-14`) and specified in §17–§19 below; comparison, price-drop alerts and fraud/stale reporting are **v1.1-locked** (`DEC-06`, §14–§16).
- New-car inventory, auctions, AI valuation, financing/EMI calculators.
- `DELETE` endpoints for master data or listings (`BR-10`; drafts are retained until submitted).

Any future addition requires an explicit Product Decision Log update and an Architect change request.

---

## 14. v1.1 Additive Modules & Boundaries

| Module | Responsibility | Persistence / Dependency |
| :--- | :--- | :--- |
| `comparison` | Read-only 2–3 vehicle alignment + shared-province on-road estimate (`BR-13`, `FR-13`) | Reuses `car_listings`, `regional_fee_schedules`; **no new table** |
| `reports` | Buyer report submission (`BR-14`) + Admin triage with SLA/audit (`BR-15`) | `listing_reports`; reuses `listings` / `admin` transition services |
| `notifications` | In-app price-drop alerts (`BR-16`) | `price_drop_alerts`; created inside approval transaction |

All v1.0 modules, guards, cookies, storage adapter and deployment topology are unchanged. No Redis, WebSocket, email provider or background worker is introduced.

## 15. v1.1 Critical Sequence Flows

### 15.1 Admin approval of a price decrease → price-drop alert (`BR-04`, `BR-16`, `NFR-08`)

```mermaid
sequenceDiagram
    actor Admin
    participant API as Admin API (approve)
    participant DB as PostgreSQL (ACID Tx)
    participant W as Wishlist rows
    Admin->>API: POST /admin/listings/:id/approve
    API->>DB: BEGIN; SELECT listing FOR UPDATE
    API->>DB: UPDATE car_listings status -> AVAILABLE
    API->>W: SELECT buyer_ids wishlisting this listing
    API->>DB: INSERT price_drop_alerts (approval_event_id, old/new price)<br/>ON CONFLICT DO NOTHING
    API->>DB: COMMIT
    API-->>Admin: 200 OK (alertsCreated count)
    Note over API,DB: Alert visible <=60s; rollback of approval rolls back alerts (ADR-17)
```

### 15.2 Buyer report → Admin resolution (`BR-14`, `BR-15`)

```mermaid
sequenceDiagram
    actor Buyer
    actor Admin
    participant API as Reports API
    participant DB as PostgreSQL (ACID Tx)
    Buyer->>API: POST /listings/:id/reports {reasonCategory, note?}
    API->>DB: INSERT listing_reports (OPEN)
    Note over DB: Partial unique uq_report_open_per_buyer_listing
    Admin->>API: POST /reports/:id/resolve {action, reason?}
    API->>DB: BEGIN; SELECT report FOR UPDATE; require OPEN
    alt REQUEUE / REJECT
        API->>DB: Reuse listing transition service (PENDING_APPROVAL / REJECTED)
    end
    API->>DB: UPDATE report -> RESOLVED + actor/time/action/reason
    API->>DB: COMMIT
    API-->>Admin: 200 OK (audit entry)
```

### 15.3 Comparison read path (`BR-13`, `NFR-07`)

```mermaid
sequenceDiagram
    actor Buyer
    participant API as Comparison API
    participant DB as PostgreSQL
    Buyer->>API: GET /comparisons?listingIds=2..3&provinceId=...
    API->>API: Validate count 2–3 and public statuses only
    API->>DB: SELECT listings using partial public indexes
    API->>DB: SELECT fee row from regional_fee_schedules
    API->>API: Compute aligned rows + on-road cost (server-side)
    API-->>Buyer: 200 OK (no DB write)
```

## 16. Architect Sign-off (2026-12-14)

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| System Architect | Senior Architect Skill | v1.1 additive blueprint self-checked | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — `docs/architecture/` locked for Developer Skill** | 2026-12-14 |

---

## 17. v2.0 Additive Modules & Boundaries

| Module | Responsibility | Persistence / Dependency |
| :--- | :--- | :--- |
| `escrow` | Deposit hold/release/refund, sandbox gateway adapter + webhook, ledger reads (`BR-18`, `BR-19`) | `escrow_deposits`, `escrow_ledger_entries`; `PaymentGatewayService` (sandbox) |
| `inspections` | Slot booking + structured result, trust-badge source (`BR-20`) | `inspections`; photos via existing `StorageService`/`media_assets` |
| `chat` | Listing-scoped threads, Socket.IO gateway, persist-before-broadcast (`BR-21`) | `chat_threads`, `chat_messages`; cookie-JWT handshake |
| `admin` (extended) | KYC decisions, escrow queue/release/refund, ledger view (`BR-19`, `BR-22`) | `seller_profiles.kyc_*`, escrow tables (read/decide only) |
| `sellers` (extended) | KYC submit/status for dealers | `seller_profiles.kyc_*` |

All v1.0/v1.1 modules, guards, cookie auth, storage adapter and deployment topology are unchanged. No Redis, broker, email/push provider or second deployable is introduced (`ADR-21`).

## 18. v2.0 Critical Sequence Flows

### 18.1 Deposit hold → inspection → release (`BR-18`–`BR-20`, `ADR-19`, `ADR-20`)

```mermaid
sequenceDiagram
    actor Buyer
    actor Dealer
    participant API as Escrow API
    participant GW as Sandbox Gateway
    participant DB as PostgreSQL (ACID Tx)
    Buyer->>API: POST /listings/:id/deposits {paymentToken}
    API->>DB: BEGIN; lock listing FOR UPDATE; check dealer VERIFIED + no HELD
    API->>GW: charge sandbox (token only, no PAN)
    GW-->>API: gatewayRef
    API->>DB: INSERT escrow_deposits(HELD, expiresAt=+48h) + ledger HOLD
    API->>DB: COMMIT
    Buyer->>API: POST /listings/:id/inspections {depositId, slot}
    Note over API,DB: Inspector (external) completes result out-of-band
    API->>DB: inspection COMPLETED -> trust badge
    Admin->>API: POST /deposits/:id/release
    API->>DB: BEGIN; lock deposit FOR UPDATE; require COMPLETED inspection
    API->>DB: UPDATE -> RELEASED + ledger RELEASE
    API->>DB: COMMIT
```

### 18.2 Webhook exactly-once (`NFR-11`, `ADR-20`)

```mermaid
sequenceDiagram
    participant GW as Sandbox Gateway
    participant API as POST /payments/webhook
    participant DB as PostgreSQL
    GW->>API: signed event {gateway_event_id, type, depositRef}
    API->>API: verify signature
    API->>DB: BEGIN; INSERT ledger(gateway_event_id) ON CONFLICT DO NOTHING
    alt duplicate event
        API->>DB: ROLLBACK/no-op
        API-->>GW: 200 (already processed)
    else first delivery
        API->>DB: apply state transition; COMMIT
        API-->>GW: 200 (processed)
    end
```

### 18.3 Chat send with reconnect safety (`BR-21`, `NFR-12`, `ADR-21`)

```mermaid
sequenceDiagram
    actor Buyer
    participant WS as Chat Gateway (Socket.IO)
    participant API as Chat Service
    participant DB as PostgreSQL
    Buyer->>WS: handshake (cookie JWT)
    WS->>WS: verify participant of thread
    Buyer->>WS: chat:send {threadId, body<=1000}
    WS->>API: validate length + rate limit
    API->>DB: INSERT chat_messages
    API-->>WS: persisted message id
    WS-->>Buyer: chat:message (ack)
    WS-->>Dealer: chat:message (broadcast)
    Note over Buyer,DB: On reconnect the client refetches GET /chat/threads/:id/messages (no loss)
```

## 19. v2.0 Architect Sign-off (2026-12-14)

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| System Architect | Senior Architect Skill | v2.0 additive blueprint self-checked | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — v2.0 `docs/architecture/` locked for Developer Skill** | 2026-12-14 |
