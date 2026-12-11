# Module Delivery: `listings` (seller inventory)

## 1. Document Control

- **Module:** `listings`
- **Delivery Wave:** `M2`
- **Status:** `DONE — Awaiting Phase 3 review`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-04`, `FR-05`, `BR-02`, `BR-03`, `BR-04`, `BR-08`
- **Related Screens / Modals:** `SCR-06`, `SCR-07`, `MODAL-03`
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.6 (endpoints 20–27), §9; `database-schema.md` §4; `BRD` `BR-02`–`BR-04`, `BR-08`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /api/v1/seller/listings` — paginated own inventory, optional `status` filter, newest `updatedAt` first.
- `GET /api/v1/seller/summary` — KPI counts for `SCR-06`.
- `POST /api/v1/listings` — create with `mode: DRAFT | SUBMIT`.
- `PATCH /api/v1/listings/:id` — partial update with `BR-04` critical-edit re-approval.
- `POST /api/v1/listings/:id/submit` — `DRAFT`/`REJECTED` → `PENDING_APPROVAL`.
- `POST /api/v1/listings/:id/reserve` — `AVAILABLE` → `RESERVED`.
- `POST /api/v1/listings/:id/unreserve` — `RESERVED` → `AVAILABLE` with quota check.
- `POST /api/v1/listings/:id/sold` — `AVAILABLE`/`RESERVED` → `SOLD` with `{ confirm: true }` and `BR-08` cascade.
- Image attachment/replacement through `media_assets` + `car_images`.
- Atomic row locking for listing transitions and individual-seller quota checks.
- Seller DTO contains the full listing detail + images so `SCR-06`/`SCR-07` do not depend on the M3 public detail endpoint.

### 2.2. Explicit Non-Goals

- No approval/rejection endpoints; those are admin `M4`.
- No public listing detail/search endpoints; those are `M3`.
- No listing deletion or archive endpoint (not in the locked API spec).
- No appointment management endpoints; `SCR-06` tab 2 is `M3`/`M4` scope.
- No bulk actions, CSV import, or listing duplication.
- No listing edit while `PENDING_APPROVAL` or `SOLD`.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 20 | `GET` | `/api/v1/seller/listings` | Seller / Dealer | `200` `SellerListingPageDto` | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN` | `page`, `limit`, `status` |
| 21 | `GET` | `/api/v1/seller/summary` | Seller / Dealer | `200` `SellerSummaryDto` | `401`, `403` | KPI counts |
| 22 | `POST` | `/api/v1/listings` | Seller / Dealer | `201` `SellerListingDto` | `400 VALIDATION_ERROR`, `403 NOT_RESOURCE_OWNER`, `404 MASTER_DATA_NOT_FOUND`, `409 INVALID_MODEL_FOR_MAKE`, `409 SELLER_QUOTA_EXCEEDED`, `409 MEDIA_ALREADY_ATTACHED`, `422 IMAGE_COUNT_INVALID` | `mode` decides the initial status |
| 23 | `PATCH` | `/api/v1/listings/:id` | Owner | `200` `SellerListingDto` | `400 VALIDATION_ERROR`, `403 NOT_RESOURCE_OWNER`, `404 LISTING_NOT_FOUND`, `409 LISTING_LOCKED`, `409 LISTING_UNDER_REVIEW`, `409 MEDIA_ALREADY_ATTACHED`, `422 IMAGE_COUNT_INVALID` | Critical change resets `AVAILABLE`/`RESERVED` to `PENDING_APPROVAL` |
| 24 | `POST` | `/api/v1/listings/:id/submit` | Owner | `200` `SellerListingDto` | `403`, `404`, `409 INVALID_LISTING_STATE`, `409 SELLER_QUOTA_EXCEEDED`, `422 IMAGE_COUNT_INVALID` | Full `BR-02` validation + quota pre-check |
| 25 | `POST` | `/api/v1/listings/:id/reserve` | Owner | `200` `SellerListingDto` | `403`, `404`, `409 INVALID_LISTING_STATE` | `AVAILABLE` only |
| 26 | `POST` | `/api/v1/listings/:id/unreserve` | Owner | `200` `SellerListingDto` | `403`, `404`, `409 INVALID_LISTING_STATE`, `409 SELLER_QUOTA_EXCEEDED` | Quota re-check for individual sellers |
| 27 | `POST` | `/api/v1/listings/:id/sold` | Owner | `200` `SellerListingDto` | `400 CONFIRMATION_REQUIRED`, `403`, `404`, `409 INVALID_LISTING_STATE` | Atomic `BR-08` cascade |

### 3.1. `SellerSummaryDto`

```json
{
  "total": 12,
  "available": 7,
  "reserved": 1,
  "pendingApproval": 2,
  "sold": 2,
  "pendingAppointments": 3
}
```

### 3.2. `SellerListingDto` highlights

- Full spec fields: `make`, `model`, `bodyType`, `province`, `manufacturingYear`, `mileageOdo`, `transmission`, `fuelType`, `exteriorColor`, `origin`, `askingPrice`, `legalStatus`, `description`.
- `images[]` with `mediaId`, derived `url`, `sortOrder`, `isPrimary`.
- Lifecycle timestamps: `submittedAt`, `approvedAt`, `publishedAt`, `soldAt`, plus `rejectionReason`.
- `askingPrice` is serialized as a number; the database stores `BigInt`.

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `car_listings` | insert/update/select | Owner-scoped; `status`, timestamps, `rejectionReason` |
| `makes`, `models`, `body_types`, `provinces` | select | Must be `isActive = true`; model must belong to the make |
| `media_assets` | select/update | Owner check; `PENDING` or already attached to this listing |
| `car_images` | insert/delete/select | Replaced wholesale inside the listing transaction; `sortOrder` 0–14 |
| `test_drive_appointments` | updateMany | `BR-08` cascade on sale |
| `users` | select + row lock | Individual seller quota check |

### 4.1. Transaction boundaries

- **Create:** one transaction — media ownership/status validation, quota pre-check for `SUBMIT`, listing insert, image rows + `ATTACHED` status.
- **Update:** one transaction — `SELECT … FOR UPDATE` on the listing row, ownership/state checks, master-data checks, critical-change detection, image replacement, moderation reset.
- **Submit / reserve / unreserve / sold:** one transaction each; listing row locked with `FOR UPDATE`.
- **Quota:** the seller `users` row is locked with `FOR UPDATE` before counting `AVAILABLE` listings, preventing concurrent submissions from exceeding the cap.
- **Sale cascade:** marking `SOLD` and cancelling `PENDING` + `CONFIRMED` appointments happen in the same transaction (`BR-08`).

### 4.2. Image replacement semantics

- Existing images not present in the new payload are detached: their `media_assets.status` becomes `PENDING` and `car_images` rows are removed.
- Images in the payload flip to `ATTACHED`.
- Reordering or changing the primary photo counts as a **critical** change (`BR-04`).
- A DRAFT may have 0 images; an update to a published/reserved listing must keep 3–15 images.

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-02` 3–15 photos, year 1990–current, ODO ≥ 0, price > 0, active master data | `SUBMIT`/`submit`/published `PATCH` validation; active master-data lookups; runtime current year | API e2e invalid year/model, image count |
| `BR-03` individual quota (3 `AVAILABLE`) | Row-locked count on `SUBMIT`, `submit`, and `unreserve` | API e2e quota on create and unreserve |
| `BR-04` critical fields | `NON_CRITICAL_LISTING_FIELDS = description, exteriorColor`; all other field/image changes on `AVAILABLE`/`RESERVED` reset to `PENDING_APPROVAL` and clear approval timestamps | API e2e non-critical stays live; price change resets |
| `BR-04` draft/rejected | `DRAFT`/`REJECTED` remain editable; `PENDING_APPROVAL` → `409 LISTING_UNDER_REVIEW`; `SOLD` → `409 LISTING_LOCKED` | API e2e |
| `BR-08` sale cascade | `SOLD` update + cancel `PENDING`/`CONFIRMED` appointments with reason `Vehicle has been sold`, `cancelledBy = SYSTEM` | API e2e DB assertion |
| Ownership/RBAC | `sellerId` from the session; `NOT_RESOURCE_OWNER` on foreign writes; seller-only guards | API e2e foreign edit, buyer `403`, anonymous `401` |

### 5.1. Allowed transitions

```text
create(mode=DRAFT)  → DRAFT
create(mode=SUBMIT) → PENDING_APPROVAL
DRAFT/REJECTED      → PENDING_APPROVAL  (submit)
PENDING_APPROVAL    → AVAILABLE | REJECTED (admin, M4)
AVAILABLE           → RESERVED          (reserve)
RESERVED            → AVAILABLE          (unreserve)
AVAILABLE/RESERVED  → SOLD               (sold + confirm)
```

- `RESERVED` is never bookable as `AVAILABLE` for public booking; `M3` consumes the status directly.
- No `RESCHEDULED` state is introduced.
- Marking `SOLD` is one-way in the MVP (no reopen endpoint).

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-06` seller dashboard | `/seller` → `features/seller/SellerDashboardPage.tsx` | `GET /seller/summary`, `GET /seller/listings` | loading, empty, error, filter pills, lifecycle actions |
| `SCR-07` create form | `/seller/listings/new` → `features/seller/ListingFormPage.tsx` | `POST /listings` | draft/submit, 3–15 photo uploader |
| `SCR-07` edit form | `/seller/listings/:id/edit` → same component | `GET /seller/listings`, `PATCH /listings/:id`, `submit` | locked `PENDING_APPROVAL`/`SOLD`, rejection banner, critical reset warning |
| `MODAL-03` sell confirmation | Dashboard dialog | `POST /listings/:id/sold` | warning copy + confirm |
| Header seller links | `components/layout/AppHeader.tsx` | session user | “Bán xe” public entry, “Kênh người bán”, storefront |

- Status filter calls the API with `status=…`; “Tất cả” omits it.
- The edit form loads the seller list (limit 50) and finds the listing by id; this keeps the M3 public detail endpoint out of M2.
- Critical-edit warning appears on hover/focus prior to save and is enforced by the API regardless of the UI hint.
- Photo ordering is array order; item 0 is sent as `isPrimary: true` with sequential `sortOrder`.
- Sold confirmation modal explains the `BR-08` cascade before the destructive action.

---

## 7. Test Plan & Evidence

`apps/api/test/m2-inventory.e2e-spec.ts` (8 tests):

| Scenario | Expected | Evidence |
| :--- | :--- | :--- |
| Upload + static file + invalid/large/too-many files + delete | `201` / `422` variants / `200` / `404` | Passed |
| Buyer upload blocked; cross-seller media reuse blocked | `403` | Passed |
| Draft without photos, submit blocked, add photos, submit, edit under review | `422 IMAGE_COUNT_INVALID`, then `PENDING_APPROVAL`, then `409 LISTING_UNDER_REVIEW` | Passed |
| Non-critical description edit stays live; price edit resets | `AVAILABLE` → `PENDING_APPROVAL` with `publishedAt = null` | Passed |
| Year 1989 rejected; model/make mismatch rejected | `400 VALIDATION_ERROR`, `409 INVALID_MODEL_FOR_MAKE` | Passed |
| Reserve → unreserve → sold without confirm → sold with confirm | `AVAILABLE`/`RESERVED`/`SOLD`, appointment cascade, sold edit locked | Passed |
| Individual quota on 4th submit and on unreserve | `409 SELLER_QUOTA_EXCEEDED` | Passed |
| Foreign edit, buyer list, anonymous list, own filtered list | `403`, `403`, `401`, `200` | Passed |

Additional gates:

- `pnpm --filter @drivex/api test:e2e`: **23 passed** (3 suites).
- `pnpm test`: **11 passed** (API 6, web 5).
- `pnpm test:e2e` (Playwright): **7 passed**, including dealer dashboard, form validation/model filtering, buyer denial.
- `pnpm build`, `pnpm typecheck`, `pnpm lint`: exit 0.

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `LS-01` | No `GET /seller/listings/:id` endpoint in the locked contract | `SCR-07` resolves the listing from `GET /seller/listings?limit=50`. Follow-up: add a detail endpoint only if a seller can exceed 50 listings or the API spec is revised. |
| `LS-02` | Design copy says “Available or Rejected” resets on edit | Implemented per `BR-04`/architecture: `AVAILABLE`/`RESERVED` reset to `PENDING_APPROVAL`; `REJECTED` stays rejected until explicit resubmit. |
| `LS-03` | Design/prototype year floor is 1980 | Locked conflict resolution uses `1990`; both API and form enforce `1990`–current year. |
| `LS-04` | Seller listing DTO duplicates some future public detail fields | Avoids implementing `M3` `GET /listings/:id` early; `M3` can project public cards from the same tables. |
| `LS-05` | `PATCH` accepts full payload from the form even when only one field changed | Contract is partial-update; the client sends the current form state for simplicity. Critical-change detection is value-based, so unchanged fields do not trigger a reset. |
| `LS-06` | No listing delete endpoint | Out of scope; drafts with media can be abandoned, and stale `PENDING` media is cleaned after 24 h. |
