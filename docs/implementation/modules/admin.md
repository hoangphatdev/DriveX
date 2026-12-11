# Module Delivery: `admin` (moderation + master data)

## 1. Document Control

- **Module:** `admin`
- **Delivery Wave:** `M4`
- **Status:** `DONE — QA Phase 3 verified (2026-12-11)`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill); verified by QA Skill
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-11`, `FR-12`, `BR-03`, `BR-04`, `BR-05`, `BR-06`, `BR-10`, `NFR-03`
- **Related Screens / Modals:** `SCR-08` (+ inspection drawer), `SCR-09`, `MODAL-02`
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.10–2.11, §3.13–3.14; `docs/architecture/database-schema.md` (master-data tables, `regional_fee_schedules`)

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- Admin summary counts and the moderation queue (`PENDING_APPROVAL` default, status/seller filters, pagination).
- Full inspection payload (`GET /admin/listings/:id`): specs, all images, seller identity, moderation metadata.
- Approve `PENDING_APPROVAL → AVAILABLE` inside a transaction with the individual-seller quota check (`BR-03`); reject with mandatory reason (`BR-05`).
- Master-data administration for makes, models, body types, and provinces: create, list (including inactive), and soft-toggle/update. No `DELETE` routes (`BR-10`).
- Province fee schedules: default row created atomically with a province; read/update with `updatedBy` attribution and validation (rate `0–1`, fees `>= 0`, at least one field on PATCH).
- Web: moderation queue + inspection drawer + reject reason modal (`SCR-08`); four-tab master-data console (`SCR-09`) added to close QA `DEF-004`.

### 2.2. Explicit Non-Goals

- No hard deletion of master data or listings.
- No self-registration as `ADMIN`.
- No fee-history/versioning UI beyond the current schedule row.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 38 | `GET` | `/api/v1/admin/listings` | `ADMIN` | `200` paginated | `400`, `401`, `403` | Default `status=PENDING_APPROVAL` |
| 39 | `GET` | `/api/v1/admin/listings/:id` | `ADMIN` | `200` | `401`, `403`, `404` | Inspection payload |
| 40 | `POST` | `/api/v1/admin/listings/:id/approve` | `ADMIN` | `200` | `409 INVALID_LISTING_STATE`, `409 SELLER_QUOTA_EXCEEDED` | Transaction: listing lock + seller-row lock for individual quota |
| 41 | `POST` | `/api/v1/admin/listings/:id/reject` | `ADMIN` | `200` | `400 REASON_REQUIRED`, `409 INVALID_LISTING_STATE` | Trimmed reason persisted as `rejectionReason` |
| 42 | `GET` | `/api/v1/admin/summary` | `ADMIN` | `200` | `401`, `403` | Counts by status |
| 43–45 | `GET/POST/PATCH` | `/api/v1/admin/makes[/:id]` | `ADMIN` | `201`/`200` | `400`, `409 DUPLICATE_MASTER_DATA` | Includes inactive; no DELETE |
| 46–48 | `GET/POST/PATCH` | `/api/v1/admin/models[/:id]` | `ADMIN` | `201`/`200` | `400`, `404` (unknown make), `409` | `makeId` filter on list |
| 49–51 | `GET/POST/PATCH` | `/api/v1/admin/body-types[/:id]` | `ADMIN` | `201`/`200` | `400`, `409` | Includes inactive |
| 52–54 | `GET/POST/PATCH` | `/api/v1/admin/provinces[/:id]` | `ADMIN` | `201`/`200` | `400`, `409` | Create also inserts default fee row; `code` max 10 (matches DB column) |
| 55–56 | `GET/PATCH` | `/api/v1/admin/provinces/:provinceId/fee-schedule` | `ADMIN` | `200` | `400 VALIDATION_ERROR`, `404 FEE_SCHEDULE_NOT_FOUND` | PATCH requires ≥1 field; sets `updatedBy` |

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `car_listings` | lock/update | Approve locks listing, then seller row for individual quota |
| `makes`, `models`, `body_types`, `provinces` | create/update/select | `slugify` on create/rename; unique name/slug/code mapped to `409 DUPLICATE_MASTER_DATA`; soft `isActive` only |
| `regional_fee_schedules` | create/update/select | One row per province; money stored as `BigInt` integer VND; rate stored as decimal |

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-03` | Approve transaction counts `AVAILABLE` under seller-row lock for `INDIVIDUAL_SELLER` | M4 suite: sequential quota block + parallel approve race (exactly one success, final count `3`) |
| `BR-05` | Reject requires trimmed reason → `400 REASON_REQUIRED`; reason persisted and returned to seller list | M4 suite blank/whitespace/valid |
| `BR-10` | No DELETE routes; `PATCH isActive`; public catalog excludes inactive; historical listing detail still resolves deactivated body type | M4 suite master-data case + `DELETE → 404` assertions |
| `BR-06` | Fee schedules edited here feed the server-side estimator | M4 suite fee read/update with `updatedBy`; estimator covered in M3 |
| `NFR-03` | Controller-level `@Roles('ADMIN')` | M4 suite guest `401`, buyer `403 FORBIDDEN_ROLE` |

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-08` queue + drawer | `/admin` `AdminModerationPage` | `/admin/summary`, `/admin/listings`, `/admin/listings/:id`, approve/reject | Status tabs incl. Draft/All (All merged client-side from per-status queries), inspection drawer with gallery/specs/seller/legal, reject reason modal |
| `SCR-09` console | `/admin/master-data` `AdminMasterDataPage` | `/admin/makes`, `/admin/models`, `/admin/body-types`, `/admin/provinces`, fee-schedule GET/PATCH | Four tabs: Makes, Models (make-filtered), Body Types, Provinces & Fees with inline fee editing |

---

## 7. Test Plan & Evidence (QA Phase 3, 2026-12-11)

- `apps/api/test/m4-transactions-admin.e2e-spec.ts`:
  - Admin RBAC, summary, queue default, detail, approve/reject (`BR-03`/`BR-05` incl. parallel race) PASS.
  - Master data CRUD/toggles, duplicate conflict, fee-schedule validation/update, `BR-10` historical resolution, no-DELETE guard PASS.
- `e2e/bookings-admin.spec.ts`: buyer blocked from `/admin`; admin queue loads; inspection drawer opens; master-data tabs (Hãng/Dòng/Kiểu dáng/Tỉnh) render PASS.
- Full API e2e: **34/34 PASS**. Full Playwright: **15/15 PASS**.

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `AD-01` | Admin “All Listings” tab merges per-status queries client-side (API filters by a single status) | UI-only aggregation for v1.0; revisit if queue volume grows beyond page limits |
| `AD-02` | Approve/reject browser clicks are API-verified; Playwright asserts guard/load/drawer/tabs without mutating seeded listings | Mutation-safe browser coverage; full click journeys can run against generated data in CI |
