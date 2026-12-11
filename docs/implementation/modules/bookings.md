# Module Delivery: `bookings` (test-drive appointments)

## 1. Document Control

- **Module:** `bookings`
- **Delivery Wave:** `M4`
- **Status:** `DONE — QA Phase 3 verified (2026-12-11)`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill); verified by QA Skill
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `FR-09`, `FR-10`, `BR-05` (decline reason), `BR-07`, `BR-08`, `NFR-03`, `NFR-04`
- **Related Screens / Modals:** `SCR-02` (`MODAL-01`), `SCR-05` Tab 2, `SCR-06` Tab 2 (`MODAL-02`)
- **Upstream Contract:** `docs/architecture/api-spec.md` §2.8–2.9, §3.11–3.12; `docs/architecture/database-schema.md` (`test_drive_appointments`)

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- Buyer creates an appointment only for an `AVAILABLE` listing, with a future date/slot in `Asia/Ho_Chi_Minh`, a valid VN phone, and no other active (`PENDING`/`CONFIRMED`) appointment for the same buyer+listing.
- Buyer lists own appointments and cancels `PENDING`/`CONFIRMED` ones (reason fixed `Cancelled by Buyer`, `cancelledBy=BUYER`).
- Seller lists appointments for own listings and transitions `PENDING → CONFIRMED`, `PENDING → DECLINED` (mandatory reason), `CONFIRMED → COMPLETED`.
- Sale cascade (`BR-08`) cancels `PENDING` + `CONFIRMED` appointments atomically with reason `Vehicle has been sold` (`cancelledBy=SYSTEM`) — implemented in `listings` service, verified here.
- Web: booking modal on `SCR-02`, appointments tab on `SCR-05`, incoming-leads tab on `SCR-06` (added to close QA `DEF-003`).

### 2.2. Explicit Non-Goals

- No `RESCHEDULED` state in v1.0; a time change is cancel/decline + new booking.
- No booking for `RESERVED`/`SOLD`/non-public listings.
- No seller/buyer messaging or notifications.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 31 | `POST` | `/api/v1/listings/:id/appointments` | `BUYER` | `201` | `400 PAST_DATE_NOT_ALLOWED`, `400 INVALID_PHONE`, `403 FORBIDDEN_ROLE`, `404 LISTING_NOT_FOUND`, `409 CAR_NOT_AVAILABLE`, `409 DUPLICATE_ACTIVE_BOOKING` | Listing row locked `FOR UPDATE`; partial unique index enforced |
| 32 | `GET` | `/api/v1/appointments` | `BUYER` | `200` paginated | `401`, `403` | Own only; `status` filter |
| 33 | `POST` | `/api/v1/appointments/:id/cancel` | Buyer owner | `200` | `403 NOT_RESOURCE_OWNER`, `404`, `409 INVALID_APPOINTMENT_STATE` | Fixed cancellation reason |
| 34 | `GET` | `/api/v1/seller/appointments` | Seller / Dealer | `200` paginated | `401`, `403` | Own listings only; `status`, `date` filters |
| 35 | `POST` | `/api/v1/appointments/:id/confirm` | Seller owner | `200` | `403`, `404`, `409 INVALID_APPOINTMENT_STATE`, `409 CAR_NOT_AVAILABLE` (sold) | `PENDING` only |
| 36 | `POST` | `/api/v1/appointments/:id/decline` | Seller owner | `200` | `400 REASON_REQUIRED`, `403`, `404`, `409` | Non-blank trimmed reason persisted as `declineReason` |
| 37 | `POST` | `/api/v1/appointments/:id/complete` | Seller owner | `200` | `403`, `404`, `409` | `CONFIRMED` only |

---

## 4. Data Model & Transactions

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `test_drive_appointments` | insert/select/update | `scheduledDate` stored as date; slot start computed at `+07:00` |
| `car_listings` | lock + select | `SELECT … FOR UPDATE` serializes booking vs sale/moderation changes |
| Partial unique index | constraint | One active appointment per `(buyer_id, listing_id)` where status in `PENDING`/`CONFIRMED`; `P2002 → 409 DUPLICATE_ACTIVE_BOOKING` |

- Create runs in one transaction: lock listing → assert `AVAILABLE` → insert.
- Transitions re-read the appointment, enforce ownership, then enforce the from-state.
- Sale cascade (in `ListingsService.markSold`) locks the listing, sets `SOLD`, and cancels all active appointments in the same transaction.

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-07` | Role guard (`BUYER`), `AVAILABLE`-only check under row lock, VN phone validator, future-slot check (`slotStartEpochMs`, `Asia/Ho_Chi_Minh`), partial unique index | `m4-transactions-admin.e2e-spec.ts` guard + parallel race (exactly `[201, 409]`, DB active count `1`); Playwright booking→cancel |
| `BR-05` | Decline requires trimmed non-empty reason → `400 REASON_REQUIRED` | M4 suite blank/whitespace/valid decline |
| `BR-08` | Single transaction in `markSold` | M4 suite: `CONFIRMED` + `PENDING` both cancelled, DB active count `0` |
| Ownership | `buyerId`/`sellerId` checks → `403 NOT_RESOURCE_OWNER` | M4 suite cross-owner cancel/confirm |

---

## 6. Frontend Integration

| Screen / Component | Route / File | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-02` + `MODAL-01` | `/listings/:id` `ListingDetailPage` | `POST /listings/:id/appointments` | CTA disabled unless `canBook`; login prompt for non-buyers; success state |
| `SCR-05` Tab 2 | `/buyer` `BuyerDashboardPage` | `GET /appointments`, cancel | status badges, decline/cancel reasons, cancel action for active states |
| `SCR-06` Tab 2 | `/seller` `SellerDashboardPage` | `GET /seller/appointments`, confirm/decline/complete | Confirm/Decline (reason modal)/Complete actions; empty state |

---

## 7. Test Plan & Evidence (QA Phase 3, 2026-12-11)

- `apps/api/test/m4-transactions-admin.e2e-spec.ts`:
  - BR-07 guard matrix + parallel duplicate race PASS.
  - Buyer cancel, seller confirm/decline (`BR-05`)/complete, ownership/state errors PASS.
  - `BR-08` cascade with `PENDING` + `CONFIRMED` PASS.
- `e2e/bookings-admin.spec.ts`: buyer books via `MODAL-01` and cancels from `SCR-05` PASS; seller appointments tab renders PASS.
- Full API e2e: **34/34 PASS**. Full Playwright: **15/15 PASS**.

---

## 8. Deviations & Follow-ups

| ID | Item | Decision |
| :--- | :--- | :--- |
| `BK-01` | Seller-leads browser journey (confirm/decline clicks) is API-verified; Playwright asserts the tab renders but does not drive actions against seeded data | Acceptable for v1.0; add a data-independent browser journey with generated accounts in v1.1/CI hardening |
| `BK-02` | Exact slot-start boundary (`slot == now`) not asserted | Future/past covered; add boundary case with clock control if a time abstraction is introduced |
