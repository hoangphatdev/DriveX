# Module Delivery: reports

## 1. Document Control

- **Module:** `reports`
- **Delivery Wave:** `V2`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-14`
- **Related Requirements:** `FT-15`, `BR-14`, `BR-15`, `BR-05`, `BR-10`, `FR-14`, `FR-15`, `US-16`, `US-17`
- **Related Screens / Modals:** `SCR-08` Reports tab (`/admin/reports`), `MODAL-04` / `COMP-13`, `COMP-14`, `COMP-15`
- **Upstream Contract:** `docs/architecture/api-spec.md` §10 (`#58`–`#61`), `docs/architecture/database-schema.md` §12, `docs/design/screen-spec.md` v1.1 delta

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `POST /listings/:id/reports` — Buyer submits a reason-categorized report; one `OPEN` report per buyer+listing (`BR-14`).
- `GET /reports`, `GET /reports/:id`, `POST /reports/:id/resolve` — Admin triage with `DISMISS` / `REQUEUE` / `REJECT`, mandatory reason for `REJECT`, and persisted audit trail (`BR-15`, `BR-05`).
- `MODAL-04` on `SCR-02`, report queue + resolution drawer on `/admin/reports`, seller outcome banner reuse on `SCR-06`.
- SLA indicator (`slaHours`) computed on the queue; no SLA worker or background job.

### 2.2. Explicit Non-Goals

- No new table/migration in V2 — uses `listing_reports` from V0.
- No DELETE route for reports or listings (`BR-10`).
- No email/push notification on triage (`DEC-08`).
- No in-app chat or photograph evidence upload.
- No change to v1.0 moderation endpoints (`#38`–`#42`).

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 58 | `POST` | `/api/v1/listings/:id/reports` | `BUYER` | `201` | `400 VALIDATION_ERROR`, `401`, `403`, `404 LISTING_NOT_PUBLIC`, `409 DUPLICATE_OPEN_REPORT` | `BR-14` |
| 59 | `GET` | `/api/v1/reports` | `ADMIN` | `200` | `401`, `403` | `status` filter, pagination `meta` |
| 60 | `GET` | `/api/v1/reports/:id` | `ADMIN` | `200` | `401`, `403`, `404 REPORT_NOT_FOUND` | includes listing preview |
| 61 | `POST` | `/api/v1/reports/:id/resolve` | `ADMIN` | `200` | `400 REASON_REQUIRED`, `401`, `403`, `404`, `409 REPORT_ALREADY_RESOLVED` | `BR-15` |

### 3.1. Request / Response Notes

- **Validation:** `reasonCategory` enum; optional `note` ≤1000 chars; `action` enum; `reason` ≤500 chars, required non-blank for `REJECT`.
- **Idempotency/replay:** a second resolution returns `409`; duplicate open report returns `409`; both are DB-guarded.
- **Serialization:** `oldPrice`-style money (listing preview `askingPrice`) as JSON number; timestamps ISO-8601; `slaHours` rounded to 1 decimal.

---

## 4. Data Model & Migration

No new migration. Uses V0 `listing_reports` plus its CHECK constraints and partial unique index `uq_report_open_per_buyer_listing`. `REQUEUE` sets the target listing to `PENDING_APPROVAL`; `REJECT` sets it to `REJECTED` with `rejectionReason`, which the Seller dashboard already surfaces (`COMP-15`).

### 4.1. Transactions & Concurrency

- `resolve` runs in one `prisma.$transaction` with `SELECT id FROM listing_reports WHERE id = ... FOR UPDATE`.
- Listing transition and report audit write commit together; replay is rejected by the `OPEN` status check under the row lock.
- `P2002` from the partial unique index maps to `409 DUPLICATE_OPEN_REPORT`.

---

## 5. Business Rule Enforcement

| Rule | Trigger / Condition | Enforcement Location | Error Code | Test |
| :--- | :--- | :--- | :--- | :--- |
| `BR-14` | Duplicate OPEN report / missing category | Partial unique index + DTO enum | `DUPLICATE_OPEN_REPORT`, `VALIDATION_ERROR` | unit + e2e |
| `BR-15` | Resolution with audit / replay | Row lock + status guard + audit columns | `REPORT_ALREADY_RESOLVED` | unit + e2e |
| `BR-05` | `REJECT` without reason | Service trim check + DB CHECK | `REASON_REQUIRED` | unit + e2e |
| `BR-10` | Hard-delete attempt | `ON DELETE RESTRICT`; no DELETE route | — | schema/route audit |
| `BR-01` | Report on non-public listing | Service status check | `LISTING_NOT_PUBLIC` | e2e |

---

## 6. Frontend Integration

| Screen / Modal | Route / Component | Data Source | States Covered |
| :--- | :--- | :--- | :--- |
| `SCR-02` → `MODAL-04` | Listing detail — report button + dialog | `POST /listings/:id/reports` | validation, duplicate error, success confirmation, close |
| `SCR-08` Reports tab | `/admin/reports` (`AdminReportsPage`) linked from moderation tabs | `GET /reports`, `GET /reports/:id` | loading / empty / error / unauthorized / detail drawer |
| `COMP-15` | Seller dashboard existing rejection banner, relabelled "Lý do từ chối / kết quả xử lý báo cáo" | existing `rejectionReason` on `SellerListingDto` | visible after `REJECT` resolution |

**Implementation note:** the Reports "tab" is implemented as a dedicated route `/admin/reports` linked from the moderation tab row, avoiding invasive edits to the accepted moderation screen while keeping the same navigation surface. No new API field was added for the seller banner — the existing rejection reason is reused, so the v1.0 contract stays intact.

---

## 7. Test Plan & Evidence

### 7.1. Unit Tests

| Test | Expected |
| :--- | :--- |
| P2002 duplicate | `409 DUPLICATE_OPEN_REPORT` |
| blank REJECT reason | `400 REASON_REQUIRED` |
| already RESOLVED replay | `409 REPORT_ALREADY_RESOLVED` |
| REQUEUE | listing `PENDING_APPROVAL`, audit actor recorded |

### 7.2. Integration / API Tests

| Scenario | Actor | Expected |
| :--- | :--- | :--- |
| submit + duplicate | Buyer | `201`, then `409` |
| Buyer on admin queue | Buyer | `403` |
| admin queue + detail | Admin | `200`, listing preview present |
| blank REJECT / replay | Admin | `400`, then `409` |
| unauthenticated submit | Guest | `401` |

### 7.3. Commands & Results

| Command | Result |
| :--- | :--- |
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS |
| `pnpm build` | PASS (1626 modules, 503.62 kB JS / gzip 139.64 kB — chunk-size warning noted for V4) |
| `pnpm test` | PASS — API 6 suites / 19 tests, web 3 files / 5 tests |
| `pnpm --filter @drivex/api test:e2e` | PASS — 7 suites / 44 tests |
| `pnpm test:e2e` | PASS — 24 Playwright tests incl. 2 new report tests |

---

## 8. Definition of Done

- [x] Endpoints `#58`–`#61` match method/path/status/envelope/error codes.
- [x] RBAC enforced server-side (`BUYER` submit, `ADMIN` triage); buyer queue attempt `403`.
- [x] `BR-14`, `BR-15`, `BR-05`, `BR-10`, `BR-01` enforced and tested.
- [x] UI: report modal, admin queue/drawer, seller outcome banner; responsive/no overflow sweep still green.
- [x] No out-of-scope table, endpoint, dependency, or prototype edit.
- [x] All quality gates green.

---

## 9. Notes, Blockers & Follow-ups

- **Blockers:** none.
- **Approved deviations:** none (reports tab implemented as linked route; no contract change).
- **Follow-ups:** V3 adds price-drop alerts (`#62`–`#64`); V4 hardening includes the JS chunk-size warning from the production build.

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-14`
