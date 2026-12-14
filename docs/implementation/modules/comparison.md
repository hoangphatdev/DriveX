# Module Delivery: comparison

## 1. Document Control

- **Module:** `comparison`
- **Delivery Wave:** `V1`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-14`
- **Related Requirements:** `FT-08`, `BR-13`, `BR-06`, `BR-12`, `NFR-07`, `FR-13`, `US-15`
- **Related Screens / Modals:** `SCR-10` / `COMP-11`
- **Upstream Contract:** `docs/architecture/api-spec.md` §10 (`#57`), `docs/architecture/database-schema.md` §12 (no new table), `docs/design/screen-spec.md` (`SCR-10`)

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /api/v1/comparisons?listingIds=...&provinceId=...` — read-only 2–3 vehicle comparison.
- Selection guard (min 2 / max 3, unique UUIDs), public-status guard (`AVAILABLE`/`RESERVED`), province validation.
- Shared-province on-road estimate per column, reusing `OnRoadCostService` (`BR-06`) and the mandatory disclaimer.
- `SCR-10` page at `/compare` with `COMP-11` aligned table, province selector, `2–3` selection rule, loading/empty/error states, desktop + mobile layout.
- Header navigation link to the comparison page.

### 2.2. Explicit Non-Goals

- No persistence: no comparison table or history.
- No `Sold` column: non-public listings are rejected with `404 LISTING_NOT_PUBLIC`.
- No booking action on the comparison table (booking stays on `SCR-02`/`MODAL-01`, `BR-07`).
- No changes to v1.0 endpoints, estimator formula, or design tokens.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 57 | `GET` | `/api/v1/comparisons` | Public (`@Public()`) | `200` | `400 INVALID_COMPARISON_SIZE`, `400 VALIDATION_ERROR`, `404 LISTING_NOT_FOUND`, `404 LISTING_NOT_PUBLIC` | No pagination; `disclaimer` always present |

### 3.1. Request / Response Notes

- **Validation:** query `listingIds` repeated 2–3 times (UUIDs), `provinceId` UUID existing in `provinces`; duplicates are deduplicated before the size check.
- **Serialization:** integer VND as JSON numbers; `onRoadEstimate.total` is the `BR-06` total; `fallbackApplied` preserved from the estimator.
- **Ordering:** columns follow the request order of `listingIds`.

---

## 4. Data Model & Migration

No new table or column. Reads `car_listings`, `provinces`, `regional_fee_schedules` through existing services; reuses V0 shared enum `ComparisonResultDto`/`ComparedVehicleDto`.

---

## 5. Business Rule Enforcement

| Rule | Trigger / Condition | Enforcement Location | Error Code | Test |
| :--- | :--- | :--- | :--- | :--- |
| `BR-13` | <2 or >3 selection | `ComparisonService.compare` | `INVALID_COMPARISON_SIZE` | unit + e2e |
| `BR-01` | Non-public listing in selection | Service status check against `PUBLIC_LISTING_STATUSES` | `LISTING_NOT_PUBLIC` | unit + e2e |
| `BR-06` | On-road cost per column | Reused `OnRoadCostService.estimate` with one shared province | — | unit + e2e (disclaimer/total) |
| `BR-12` | VND/ODO display | Web `formatVndExact`, `formatOdo`, `tabular` classes | — | Playwright build + visual |

---

## 6. Frontend Integration

| Screen / Modal | Route / Component | Data Source | States Covered |
| :--- | :--- | :--- | :--- |
| `SCR-10` | `/compare` — `features/comparison/ComparisonPage.tsx` | `GET /comparisons`, `GET /listings`, `GET /provinces` | loading / empty / error / success; selected/deselected; `<2` disabled |
| `COMP-11` | aligned comparison table inside `SCR-10` | `ComparisonResultDto` | fallback label, disclaimer, horizontal scroll on mobile |

- Uses existing tokens (`border-line`, `bg-surface`, `bg-primary-600`, `text-ink`, `tabular`) and `StatusBadge`; no new design system added.
- Desktop 1440px and mobile 375px verified by Playwright (no horizontal overflow regression in the existing sweep).

---

## 7. Test Plan & Evidence

### 7.1. Unit Tests

| Test | Expected |
| :--- | :--- |
| aligns 2 public listings with shared-province estimate | ordered columns, mapped total/disclaimer |
| rejects fewer than 2 | `400 INVALID_COMPARISON_SIZE` |
| rejects SOLD listing | `404 LISTING_NOT_PUBLIC` |
| rejects unknown province | `400 VALIDATION_ERROR` |

### 7.2. Integration / API Tests

| Scenario | Actor | Request | Expected |
| :--- | :--- | :--- | :--- |
| success | Guest | `GET /comparisons` (2 ids) | `200`, 2 vehicles, disclaimer |
| single id | Guest | `GET /comparisons` (1 id) | `400 INVALID_COMPARISON_SIZE` |
| four ids | Guest | `GET /comparisons` (4 ids) | `400 INVALID_COMPARISON_SIZE` |
| sold listing | Guest | `GET /comparisons` (public + SOLD) | `404 LISTING_NOT_PUBLIC` |
| unknown province | Guest | random province UUID | `400 VALIDATION_ERROR` |

### 7.3. Performance (`NFR-07`)

- `apps/api/test/v1-comparison.e2e-spec.ts` asserts the comparison response completes in `< 500 ms`.
- Measured sample: **38 ms** (console evidence in the e2e run), well under the 500 ms target.

### 7.4. Commands & Results

| Command | Result |
| :--- | :--- |
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS |
| `pnpm build` | PASS (1625 modules, 493.50 kB JS / gzip 137.65 kB) |
| `pnpm test` | PASS — API 5 suites / 15 tests, web 3 files / 5 tests |
| `pnpm --filter @drivex/api test:e2e` | PASS — 6 suites / 39 tests |
| `pnpm test:e2e` | PASS — 22 Playwright tests incl. 2 new comparison tests |

---

## 8. Definition of Done

- [x] Endpoint `#57` matches method/path/status/envelope/error codes.
- [x] RBAC: public endpoint; no ownership surface.
- [x] `BR-13`/`BR-01`/`BR-06` enforced and tested.
- [x] `SCR-10`/`COMP-11` implemented with loading/empty/error states and responsive table.
- [x] No out-of-scope behavior or contract drift; no prototype edits.
- [x] `typecheck`, `lint`, `build`, unit, API e2e and Playwright all green.

---

## 9. Notes, Blockers & Follow-ups

- **Blockers:** none.
- **Approved deviations:** none.
- **Follow-ups:** V2 adds report submission and admin triage (`#58`–`#61`, `MODAL-04`, `SCR-08` Reports tab).

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-14`
