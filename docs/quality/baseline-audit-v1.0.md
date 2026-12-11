# QA Baseline Audit: DriveX v1.0 MVP

## 1. Document Control

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **QA Mode:** `BASELINE_AUDIT`
- **Target Release:** `DriveX v1.0 MVP`
- **Release Commit:** `1c96dc5` — `feat(skills): run dev skill - approve release DriveX v1.0 MVP (release sign-off)`
- **Audit HEAD:** `39c4a90` — `feat(skills): add QA skills`
- **Audit Date:** `2026-12-11`
- **Status:** `PHASE_1_COMPLETE — PHASE_3_NOT_EXECUTED`
- **QA Verdict:** `NOT ISSUED` (baseline audit only; no release execution in this run)
- **Prepared By:** Senior QA Engineer & Test Lead (`drivex-qa-skill`)
- **Upstream Contracts:**
  - `docs/planning/brd.md`
  - `docs/planning/traceability-matrix.md`
  - `docs/architecture/api-spec.md`
  - `docs/architecture/database-schema.md`
  - `docs/design/screen-spec.md`
- **Supporting Artifacts:**
  - `docs/quality/test-strategy.md` (draft, pending approval)
  - `docs/quality/test-traceability-matrix.md`
  - `docs/quality/defect-log.md`

> **Scope of this run:** Phase 1 static baseline audit only — inventory of contracts, implementation surface, existing tests, and historical evidence. No Phase 3 test execution was performed in this run, so no requirement is marked as newly `PASS` by this audit.

---

## 2. Method

1. Inventoried the endpoint catalog in `api-spec.md` §2 (56 endpoints) and matched it against Nest controllers under `apps/api/src/modules/`.
2. Inventoried every automated test file/case under `apps/api/src/**/*.spec.ts`, `apps/api/test/*.e2e-spec.ts`, `apps/web/src/**/*.test.ts(x)`, and `e2e/*.spec.ts`.
3. Mapped test cases and historical module evidence to `FR-*`, `BR-*`, `NFR-*`, endpoints, and screens/modals.
4. Reviewed implementation evidence in `docs/implementation/implementation-plan.md`, `implementation-report.md`, `test-acceptance-plan.md`, and `modules/*.md`.
5. Spot-checked the implemented bookings/admin controllers and services, and the consuming web UI for SCR-05/SCR-06/SCR-08/SCR-09.
6. Verified local entry conditions read-only: tool versions, migration status, and seeded database counts.

---

## 3. Environment Observed

| Item | Observed Value | Assessment |
| :--- | :--- | :--- |
| Branch / HEAD | `main` @ `39c4a9023fd56c0aa9f3faa5981bfb25c1e40be394d96beee6fdd46354cda357` | Code identical to v1.0 release commit `1c96dc5`; intervening commit adds QA Skill docs + README line only |
| Node / pnpm | `v20.20.2` / `9.15.9` | Meets `engines >=20 <21` |
| Docker | Client `29.10.1` present; Compose version produced no output in this shell | Canonical Docker clean-clone path **not verified** in this audit |
| PostgreSQL | Listening on `5432` (embedded PostgreSQL data under `.data/postgres`) | Approved local fallback is running |
| Prisma migrations | `Database schema is up to date!` (2 migrations) | Entry condition met for local DB |
| Seeded counts | users `5`, listings `13`, media `0`, appointments `0`, wishlist `3`, makes `8` | Seed baseline present; no appointment/perf dataset |
| API / Web servers | Not listening (`3000` connection refused; no `5173` listener) | Must be started for Phase 3 browser/API execution |
| Package versions | Root and workspace packages still `0.1.0` | Documentation/versioning inconsistency — see `DEF-007` |

---

## 4. Inventory Counts

| Inventory | Count | Notes |
| :--- | ---: | :--- |
| API spec endpoints | 56 | `api-spec.md` §2, endpoints #1–#56 |
| Implemented API routes | 56 + `GET /health` | All spec routes have controllers; no `DELETE` master-data/listing route found |
| Automated test files | 15 | API unit `4`, web unit/component `3`, API e2e `4`, Playwright `4` |
| Automated test cases | 52 | API unit `11`, web `5`, API e2e `27`, Playwright `9` |
| Module delivery docs | 9 | `auth`, `catalog`, `discovery`, `foundation`, `listings`, `media`, `sellers`, `users`, `wishlist` |
| Missing module docs | 2 modules | No `bookings.md` or `admin.md` under `docs/implementation/modules/` |
| Screens / modals in spec | 9 + 3 | `SCR-01`–`SCR-09`, `MODAL-01`–`MODAL-03` |

---

## 5. Coverage Summary (Static Audit)

| Area | Assessment | Summary |
| :--- | :--- | :--- |
| Endpoints #1–#30 (auth, profile, catalog, public listings, media, seller inventory, wishlist) | `EVIDENCED (historical) / PARTIAL` | Every endpoint has at least one API e2e path in `m1-auth`, `m2-inventory`, `m3-discovery`, or `smoke`; boundary depth is uneven |
| Endpoints #31–#37 (buyer/seller appointments) | `MISSING` | No API e2e or Playwright test calls any appointment endpoint |
| Endpoints #38–#56 (admin moderation + master data/fees) | `MISSING` | No API e2e or Playwright test calls any admin endpoint |
| `FR-01`–`FR-03` | `EVIDENCED (historical)` | Auth/profile/security core and storefront covered by M1 suites |
| `FR-04`–`FR-05` | `PARTIAL` | Listing validation/lifecycle/cascade covered sequentially; no concurrency races; `CONFIRMED` cascade untested |
| `FR-06` | `PARTIAL` | Search has API+UI tests; filter/sort/empty-state depth limited |
| `FR-07`–`FR-08` | `EVIDENCED (historical)` | Estimator and wishlist covered by unit/API/UI tests; residual depth noted in traceability matrix |
| `FR-09`–`FR-10` | `MISSING` (tests) | Booking guard and seller appointment transitions have implementation but zero automated verification |
| `FR-11`–`FR-12` | `MISSING` (tests) | Admin moderation/master-data APIs have implementation but zero automated verification |
| `BR-01`–`BR-04`, `BR-06`, `BR-09`, `BR-11`, `BR-12` | `EVIDENCED / PARTIAL` | Core cases exist; see traceability matrix for residual gaps |
| `BR-05` | `MISSING` | No test for blank/whitespace or valid reject/decline reasons |
| `BR-07` | `MISSING` | No booking eligibility, duplicate, phone, future-slot, or race test |
| `BR-08` | `PARTIAL` | Sequential `PENDING` cascade asserted in DB; `CONFIRMED` appointments and concurrent sale/booking races untested |
| `BR-10` | `MISSING` | No soft-deactivation/historical-resolution test |
| `NFR-01` | `MISSING` | No 10,000-listing dataset, `EXPLAIN (ANALYZE, BUFFERS)` artifact, or p95 evidence |
| `NFR-02` | `MISSING` | Playwright project is desktop Chromium only; no `375px` viewport or a11y evidence recorded |
| `NFR-03` | `PARTIAL` | RBAC exercised for auth/seller/wishlist paths; full role × endpoint matrix absent |
| `NFR-04` | `PARTIAL` | Same limitation as `BR-08` |
| `NFR-05` | `EVIDENCED (historical)` | Media unit + API e2e cover magic bytes, size, and count |
| `NFR-06` | `PARTIAL` | VND/ODO formatters unit-tested; booking timezone behavior untested because `BR-07` is missing |

---

## 6. Implementation-vs-Spec Observations

| ID | Observation | Evidence |
| :--- | :--- | :--- |
| `OBS-01` | Seller appointments API exists (`GET /seller/appointments`, confirm/decline/complete) but the web UI does not consume it. `SellerDashboardPage` shows only inventory + a pending-appointments KPI count; there is no SCR-06 Tab 2 incoming-leads list or Confirm/Decline/Complete actions. | `apps/api/src/modules/bookings/bookings.controller.ts:62-96`; no matching call in `apps/web/src/features/seller/`; `screen-spec.md` SCR-06 Tab 2 |
| `OBS-02` | Admin master-data UI is partial. `AdminMasterDataPage` exposes only Makes create/toggle and Provinces toggle; Models, Body Types, province create/edit, and fee-schedule editing exist as APIs but have no UI. | `apps/web/src/features/admin/AdminMasterDataPage.tsx`; `admin.controller.ts:85-175`; `screen-spec.md` SCR-09 |
| `OBS-03` | Admin moderation UI has no inspection drawer and no `All Listings`/`DRAFT` tab; each row links to the public detail page instead of an inspection payload. | `apps/web/src/features/admin/AdminModerationPage.tsx`; `screen-spec.md` SCR-08 |
| `OBS-04` | Readme and versioning lag the accepted v1.0 release. README still describes an “M0–M2 foundation” with `M3`–`M5` next, and all package versions remain `0.1.0`. | `README.md:5,273`; `package.json:3` |

> `OBS-01`–`OBS-03` are recorded as defects in `defect-log.md`. They describe static implementation/spec mismatches found during audit; product severity should be confirmed with PO during Phase 2 approval.

---

## 7. Historical Evidence Assessment

| Source | What It Claims | QA Assessment |
| :--- | :--- | :--- |
| `docs/implementation/implementation-report.md` | Build/typecheck/lint/unit PASS; status Accepted | Does not record API e2e, Playwright, RBAC matrix, concurrency, responsive/a11y, or performance results |
| `docs/implementation/test-acceptance-plan.md` | Build/typecheck/lint/unit executed; DB E2E and 10k `EXPLAIN` listed as a checklist to run | Explicitly leaves DB E2E/perf pending; lists only through `m3-discovery` and four Playwright files |
| `docs/implementation/implementation-plan.md` §13 | M3 API/browser E2E “Written; pending local PostgreSQL 16 runtime” | Historical M3 suites were passing in M2-era evidence for M1/M2, but M3/M4/M5 execution evidence is not consolidated |
| `docs/implementation/modules/*.md` | M0–M3 module docs claim suite passes | Statuses still say “Awaiting Phase 3 review”; no `bookings.md`/`admin.md`; no M4/M5 evidence sections in the plan |
| `docs/implementation/implementation-plan.md` §2.3 | Success criteria remain unchecked | Inconsistent with the recorded final release sign-off at §14 |

Conclusion: the v1.0 product acceptance is recorded, but the **engineering evidence package is incomplete and internally inconsistent**. Phase 3 must re-execute gates on the current commit rather than relying on summaries.

---

## 8. Top Risks

| ID | Risk | Impact | Linked Defect |
| :--- | :--- | :--- | :--- |
| `QR-01` | Booking guard (`BR-07`) and duplicate-active-booking race fail in production despite partial-unique-index design | Double bookings, booking on reserved/sold cars, timezone errors | `DEF-001`, `DEF-002` |
| `QR-02` | Admin approve/reject and master-data/fee changes regress without detection; quota check on approve is unverified | Invalid listings published, wrong on-road fees, broken catalog data | `DEF-001`, `DEF-004` |
| `QR-03` | Sale cascade leaves `CONFIRMED` appointments active or races with a new booking | Orphaned appointments on a `SOLD` vehicle (`NFR-04`) | `DEF-002` |
| `QR-04` | Sellers cannot manage incoming leads from the UI although the API exists | `FR-10` journey incomplete end-to-end | `DEF-003` |
| `QR-05` | Public search degrades at 10,000 listings | `NFR-01` breach discovered only in production | `DEF-005` |
| `QR-06` | Mobile layout/accessibility failures remain undetected | `NFR-02` breach on primary Vietnamese mobile traffic | `DEF-006` |

---

## 9. Recommended Phase 2/3 Execution Order

1. **Approve this audit and the draft test strategy** (`docs/quality/test-strategy.md`).
2. **Add the missing M4 automated suites before executing the release gate:**
   - `apps/api/test/m4-bookings.e2e-spec.ts` — buyer booking guard, duplicate sequential + parallel race, cancel, seller list/confirm/decline/complete, ownership/state errors.
   - `apps/api/test/m4-admin.e2e-spec.ts` — summary/list/detail, approve incl. individual-quota boundary + race, reject reason rules, master-data CRUD/soft-toggle, fee-schedule update, no-DELETE assertions, admin-only RBAC matrix.
   - Extend `m2-inventory.e2e-spec.ts` — `CONFIRMED`-appointment cascade and quota submit/approve races with final DB assertions.
3. **Decide product disposition for `OBS-01`–`OBS-03`** (implement missing UI, accept a documented v1.0 limitation, or schedule for v1.1 with PO/BA sign-off).
4. **Execute Phase 3 gates on a clean, recorded environment:** typecheck, lint, build, unit, API e2e (real PostgreSQL), Playwright critical paths including booking/admin journeys.
5. **Close performance and responsive evidence:** 10,000-listing `EXPLAIN (ANALYZE, BUFFERS)` record; Playwright/manual checks at `1440×900` and `375×812` with accessibility notes.
6. **Issue the release-gate verdict** in `docs/quality/release-gate.md` and acceptance disposition in `docs/quality/acceptance-report.md`. Until then the QA verdict remains `NOT ISSUED`.

---

## 10. Stop Gate

> **STOP HERE:** Phase 1 is complete. Please approve (a) these audit findings and defect severities, (b) the draft Phase 2 test strategy, and (c) the proposed Phase 3 execution order — including whether `OBS-01`–`OBS-03` are v1.0 defects to fix or accepted limitations to waive — before QA executes the release gate or adds the missing M4 test suites.

---

## 11. Phase 3 Addendum (2026-12-11)

The user approved Phase 3 (`Tiếp tục phase 3`) and execution completed on HEAD
`39c4a90` + QA changes: typecheck/lint/build/unit PASS; API e2e **34/34 PASS**
(new `m4-transactions-admin` suite covers bookings/admin/concurrency); Playwright
**13/13 PASS** (new booking/admin/mobile cases; harness now waits for API health);
performance **PASS (local)** — see `docs/quality/performance-report.md`.
Two defects found during execution were fixed and regression-verified
(`DEF-009` UUIDv4-only DTOs, `DEF-010` province-code length). Current defect
dispositions live in `docs/quality/defect-log.md` §3.1; `DEF-003`/`DEF-004`
(SCR-06 Tab 2 and admin UI gaps) remain open pending Dev/PO disposition. No
release verdict has been issued (Phase 4 pending).
