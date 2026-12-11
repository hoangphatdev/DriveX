# QA Test Traceability Matrix: DriveX `[Version]`

## 1. Document Control

- **Target Version:** `[v1.0 / v1.1 / slice]`
- **Target Commit:** `[branch @ SHA]`
- **Status:** `DRAFT | APPROVED | EXECUTED`
- **Prepared By:** Senior QA Engineer & Test Lead
- **Last Updated:** `[YYYY-MM-DD]`
- **Upstream Sources:**
  - `docs/planning/brd.md`
  - `docs/planning/traceability-matrix.md`
  - `docs/architecture/api-spec.md`
  - `docs/architecture/database-schema.md`
  - `docs/design/screen-spec.md`

> Status values: `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `N/A`. Every `N/A` requires a reason. Every `FAIL` requires a defect ID.

---

## 2. Functional & Business-Rule Traceability

| Requirement | Requirement Summary | Endpoint / Screen | Test Level | Case ID / Test File | Expected Outcome | Status | Evidence / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FR-01` | `[registration/auth]` | `[endpoint/screen]` | `[unit/API/E2E/manual]` | `[TC-ID/file]` | `[expected]` | `[ ]` | `[link/DEF-ID]` |
| `BR-01` | Public visibility enforced | `GET /listings`, `GET /listings/:id`, `SCR-01/02/03` | API + E2E | `[TC-ID/file]` | Only `AVAILABLE`/`RESERVED` in public search; `SOLD` detail readable/not bookable; private detail restricted | `[ ]` |  |
| `BR-02` | Listing/media validation | `POST /media/images`, `POST /listings`, `PATCH /listings/:id`, `SCR-07` | Unit + API + E2E | `[TC-ID/file]` | Boundaries and invalid media return documented `400/422`; valid submit succeeds | `[ ]` |  |
| `BR-03` | Individual seller quota | Submit/unreserve/approve flows, `SCR-06/08` | API + concurrency | `[TC-ID/file]` | Never exceeds 3 `AVAILABLE`; dealer uncapped; race loser gets documented `409` | `[ ]` |  |
| `BR-04` | Moderation/critical edits | `PATCH /listings/:id`, `SCR-06/07` | API + E2E | `[TC-ID/file]` | Critical change resets published/reserved to `PENDING_APPROVAL`; non-critical stays live; `SOLD` locked | `[ ]` |  |
| `BR-05` | Mandatory reasons | Admin reject / seller decline | API + E2E | `[TC-ID/file]` | Blank/whitespace `400`; valid reason persisted and visible to affected user | `[ ]` |  |
| `BR-06` | On-road cost estimator | `GET /listings/:id/on-road-cost`, `SCR-02` | Unit + API | `[TC-ID/file]` | Integer VND itemization; regional fees; missing-fee fallback + disclaimer | `[ ]` |  |
| `BR-07` | Booking guard | Buyer appointment endpoints, `MODAL-01` | API + concurrency + E2E | `[TC-ID/file]` | Buyer-only, future slot, `AVAILABLE` only, one active booking; duplicate race yields one success and one `409` | `[ ]` |  |
| `BR-08` | Atomic sale cascade | `POST /listings/:id/sold`, `MODAL-03` | API + concurrency | `[TC-ID/file]` | `SOLD` and cancellation of all `PENDING/CONFIRMED` appointments commit atomically; zero orphans | `[ ]` |  |
| `BR-09` | Role separation/auth | Auth/profile/RBAC endpoints, `SCR-04` | API + E2E | `[TC-ID/file]` | Immutable roles; dealership fields; duplicates; wrong role/owner denied | `[ ]` |  |
| `BR-10` | Soft deactivation | Admin master-data endpoints, `SCR-09` | API + E2E | `[TC-ID/file]` | No hard delete; inactive hidden from new use; historical listing resolves | `[ ]` |  |
| `BR-11` | Wishlist rules | Wishlist endpoints, `SCR-01/02/05` | API + E2E | `[TC-ID/file]` | Buyer-only; eligible statuses; idempotent add; sold item remains badged | `[ ]` |  |
| `BR-12` | VND/ODO formatting | Cards/detail/tables | Unit + visual | `[TC-ID/file]` | Compact vs exact `vi-VN` VND; ODO grouping; `tabular-nums` | `[ ]` |  |

---

## 3. Non-Functional Traceability

| Requirement | Verification Method | Dataset / Environment | Pass Criteria | Case / Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `NFR-01` | Public-search timing + `EXPLAIN (ANALYZE, BUFFERS)` | 10,000 listings | p95 `< 500 ms`; index usage recorded; no unacceptable sequential scan | `[query/plan]` | `[ ]` |
| `NFR-02` | Responsive browser checks | `1440×900`, `375×812` | No horizontal overflow; mobile navigation/filters/CTAs usable | `[screenshots/report]` | `[ ]` |
| `NFR-03` | RBAC/security matrix and auth-flow tests | All roles/endpoints | `401` unauthenticated; `403` wrong role/owner; secure cookie/token handling | `[matrix/test]` | `[ ]` |
| `NFR-04` | Transaction/concurrency test | Sale cascade scenario | Zero active appointments remain on `SOLD` listing | `[test output]` | `[ ]` |
| `NFR-05` | Malformed/oversized/wrong-type media tests | Upload endpoints | Documented rejection; no invalid attached asset | `[test output]` | `[ ]` |
| `NFR-06` | Localization/timezone checks | VND/ODO, booking dates | Consistent `vi-VN`; `Asia/Ho_Chi_Minh` future-slot logic | `[test/visual]` | `[ ]` |

---

## 4. Endpoint Traceability

> Complete one row for every endpoint in `api-spec.md` §2. Do not summarize away protected or state-changing endpoints.

| # | Method & Path | Roles | Success Case | Negative Case | State/DB Assertion | Test File / Case | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `POST /api/v1/auth/register` | Public | `[ ]` | duplicate/invalid input | `[user/cookie assertion]` | `[file]` | `[ ]` |
| 2 | `GET /api/v1/listings` | Public | `[ ]` | invalid query/pagination | public-status filter | `[file]` | `[ ]` |
| 3 | `[method path]` | `[roles]` | `[ ]` | `[401/403/400/409/422]` | `[postcondition]` | `[file]` | `[ ]` |

---

## 5. Screen & Modal Traceability

| Screen / Modal | Route | States to Verify | Responsive | Accessibility | Test / Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `SCR-01` | `[route]` | loading/empty/error/success | `1440×900`, `375×812` | labels/focus/keyboard | `[file/manual]` | `[ ]` |
| `SCR-02` | `[route]` | sold/reserved CTA states, estimator | `1440×900`, `375×812` | `[ ]` | `[file/manual]` | `[ ]` |
| `SCR-03`–`SCR-09` | `[routes]` | role-aware loading/empty/error/unauthorized | `[ ]` | `[ ]` | `[file/manual]` | `[ ]` |
| `MODAL-01`–`MODAL-03` | `[routes]` | validation/submitting/error/success | `[ ]` | focus trap/restore | `[file/manual]` | `[ ]` |

---

## 6. Coverage Summary

| Inventory | Total | PASS | FAIL | BLOCKED | NOT RUN | N/A | Coverage |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| Requirements (`FR/BR/NFR`) | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| Endpoints | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| Screens/modals | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| Automated test cases | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |

**Unresolved gaps:** `[list with owner and target date]`
