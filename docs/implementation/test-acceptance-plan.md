# Test & Acceptance Plan: DriveX MVP

- **Version:** `v1.0`
- **Date:** `2026-12-11`
- **Status:** `Executed (Build/Typecheck/Lint/Unit Green; DB E2E Pending Local PostgreSQL)`

## 1. Automated Quality Gates Executed

| Gate | Command | Result |
| :--- | :--- | :--- |
| Shared build | `npm --prefix packages/shared run build` | PASS (exit 0) |
| API build | `npm --prefix apps/api run build` | PASS (exit 0) |
| Web build | `npm --prefix apps/web run build` | PASS (exit 0, Vite 1,621 modules) |
| Typecheck | `apps/api` & `apps/web` `tsc --noEmit` | PASS (0 errors) |
| Lint | `eslint .` | PASS (0 errors, 0 warnings) |
| API unit tests | `jest --passWithNoTests` | PASS (4 suites, 11 tests) |
| Web unit tests | `vitest run` | PASS (3 files, 5 tests) |

## 2. Database & E2E Verification Checklist (Local PostgreSQL 16)

Run on a host with PostgreSQL 16 (`pnpm db:local` or `docker compose up -d`):

- `pnpm db:migrate && pnpm db:seed`
- `pnpm --filter @drivex/api test:e2e` (`smoke`, `m1-auth`, `m2-inventory`, `m3-discovery`)
- `pnpm test:e2e` (Playwright: `foundation`, `auth`, `seller`, `discovery`)
- 10,000-listing `EXPLAIN (ANALYZE, BUFFERS)` verification for `GET /api/v1/listings` (`NFR-01` < 500 ms)

---

## 3. QA Baseline Audit (2026-12-11)

A Phase 1 `BASELINE_AUDIT` of DriveX v1.0 was performed with the DriveX QA Skill
(release commit `1c96dc5`, audit HEAD `39c4a90`). The audit inventoried contracts,
code, and existing tests and recorded coverage gaps as defects; it did **not**
re-execute the gates above.

- Audit report: `docs/quality/baseline-audit-v1.0.md`
- Test strategy (draft, pending approval): `docs/quality/test-strategy.md`
- Traceability matrix: `docs/quality/test-traceability-matrix.md`
- Defect log: `docs/quality/defect-log.md` (`DEF-001`–`DEF-008`)

Key finding: endpoints #31–#56 (appointments & admin) have no automated API/browser
verification, concurrency scenarios for `BR-03`/`BR-07`/`BR-08` are untested, and
`NFR-01`/`NFR-02` evidence is missing. Phase 3 execution is pending approval of the
draft strategy.

---

## 4. Phase 3 Execution Results (2026-12-11)

Approved by user (`Tiếp tục phase 3`) and executed on HEAD `39c4a90` + QA Phase 3
changes. See `docs/quality/test-strategy.md` §9, `docs/quality/defect-log.md` §3.1,
and `docs/quality/performance-report.md` for the full record.

| Gate | Command | Result |
| :--- | :--- | :--- |
| Type safety | `pnpm typecheck` | PASS |
| Lint | `pnpm lint` | PASS (0 errors) |
| Build | `pnpm build` | PASS |
| Unit/component | `pnpm test` | PASS (API 11, web 5) |
| API e2e | `pnpm --filter @drivex/api test:e2e` | PASS — 5 suites / 34 tests, incl. new `m4-transactions-admin` (BR-05/07/08/10, races) |
| Browser e2e | `pnpm test:e2e` | PASS — 13 tests, incl. booking→cancel, admin guard/load, mobile no-overflow |
| Performance | 10,000-listing dataset + `EXPLAIN (ANALYZE, BUFFERS)` | PASS (local) — index scans; API p95 `10 ms` |

Defects found and fixed during Phase 3 (regression-verified):

- `DEF-009`: DTOs restricted IDs to UUIDv4 while seed IDs are UUIDv5 (wishlist add on
  seeded listings returned `400`). Validators changed to `@IsUUID()`; M3 suite passes.
- `DEF-010`: province `code` DTO allowed 20 chars vs DB `VarChar(10)` (`500` on
  create). DTO tightened to `@MaxLength(10)`; M4 suite passes.

Still open (Dev/PO disposition required before a release verdict):
`DEF-003` SCR-06 seller-leads UI, `DEF-004` admin UI gaps, `DEF-006` full
responsive/a11y sweep, `DEF-007` README/version reconciliation, `DEF-008`
bookings/admin module docs. Phase 4 release gate has not been executed.

---

## 5. Phase 4 Release Gate (2026-12-11)

After Phase 3, the two UI gaps were implemented and verified — SCR-06 Tab 2
seller-leads UI (`DEF-003`) and the SCR-08 inspection drawer + full SCR-09
master-data console (`DEF-004`) — endpoint assertions were completed to
**56/56**, README/version were aligned to v1.0.0 (`DEF-007`), and bookings/admin
module docs were added (`DEF-008`). Final gates on the Phase 4 tree:
typecheck/lint/build PASS; unit PASS (API 11, web 5); API e2e **34/34 PASS**;
Playwright **15/15 PASS** (cold start); performance PASS (local, p95 `10 ms`).

- Release gate: `docs/quality/release-gate.md` — **CONDITIONAL PASS**
  (waiver `W-001` for `DEF-006`, the remaining Medium responsive/a11y sweep).
- Acceptance report (ready for sign-off): `docs/quality/acceptance-report.md`.
- Canonical Docker clean-clone and CI automation remain DevOps follow-ups.

---
---

# Part II — v1.1 Test & Acceptance Plan (EXECUTED 2026-12-14)

- **Version:** `v1.1`
- **Status:** `EXECUTED — all local gates green`
- **Environment:** Node `20.20.2`, pnpm `9.15.9`, embedded PostgreSQL 16 (`pnpm db:local`), Chromium Playwright
- **Upstream:** `BR-13`–`BR-17`, `FR-13`–`FR-17`, `NFR-07`–`NFR-10`, endpoints `#57`–`#65`

## A. v1.1 Business Rule Acceptance Matrix

| Rule | Scenario | Type | Expected | Status |
| :--- | :--- | :--- | :--- | :--- |
| `BR-13` | 1 / 4 ids; SOLD id; shared-province cost | API e2e + unit | `400 INVALID_COMPARISON_SIZE`, `404 LISTING_NOT_PUBLIC`, aligned VND rows | PASS |
| `BR-14` | Duplicate OPEN report, missing category | API e2e + unit | `409`, `400`, DB partial unique | PASS |
| `BR-15` | Requeue / Reject / Dismiss, replay | API e2e + unit | listing transition + audit fields; `409` on replay | PASS |
| `BR-16` | Price edit → approve → alert; dedupe; Sold wishlist | API e2e | alert only on approved decrease, old/new price, ≤60s | PASS (41 ms) |
| `BR-17` | Dealer metrics (stretch) | Deferred | not shipped | Deferred (allowed) |

## B. NFR Verification Matrix

| NFR | Verification | Result |
| :--- | :--- | :--- |
| `NFR-07` comparison `< 500ms` | e2e timing assertion + console | PASS — 21 ms |
| `NFR-08` alert `≤60s` | approve → buyer list timing | PASS — 41 ms |
| `NFR-09` responsive/WCAG sweep | `e2e/hardening.spec.ts` names/alt/overflow at `375×812` | PASS (manual AA audit deferred) |
| `NFR-10` build/deploy footprint | Vite chunk sizes + CI image budget | PASS local build (max 312.26 kB); CI image step awaited |

## C. Endpoint RBAC Matrix (v1.1 additive)

| Endpoint | Guest | Buyer | Seller/Dealer | Admin |
| :--- | :---: | :---: | :---: | :---: |
| `GET /comparisons` | 200 | 200 | 200 | 200 |
| `POST /listings/:id/reports` | 401 | 201 | 403 | 403 |
| `GET /reports`, `GET /reports/:id`, `POST /reports/:id/resolve` | 401 | 403 | 403 | 200 |
| `GET /notifications/price-drops`, `/unread-count`, `POST .../read` | 401 | 200 | 403 | 403 |
| Auth login over limit | 429 | — | — | — |

## D. E2E & Browser Journeys

| ID | Scenario | Status |
| :--- | :--- | :--- |
| `E2E-V1` | Guest compares 2 vehicles with shared-province cost | PASS |
| `E2E-V2` | Buyer submits report; Admin triages via queue/drawer | PASS |
| `E2E-V3` | Seller edits price → Admin approves → Buyer sees alert and marks read | PASS |
| `E2E-V4` | Seller reserve/unreserve via UI; Admin requeue + approve via UI | PASS (twice) |
| `E2E-A11Y` | Accessible names / alt / no overflow across 7 screen states | PASS |

## E. Final Gate Results

| Gate | Result |
| :--- | :--- |
| `pnpm typecheck` / `lint` / `build` | PASS |
| `pnpm test` | PASS — API 23, web 5 |
| `pnpm --filter @drivex/api test:e2e` | PASS — 47 tests / 9 suites |
| `pnpm test:e2e` | PASS — 29 tests / 2 consecutive runs |

**Executed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-14`.
**Release evidence:** `docs/implementation/modules/{v1-1-foundation,comparison,reports,notifications,hardening}.md`.

---
---

# Part III — v2.0 Test & Acceptance Plan (EXECUTED 2026-12-15)

- **Version:** `v2.0`
- **Status:** `EXECUTED — all gates green on fresh DBs`
- **Environment:** Node `20.20.2`, pnpm `9.15.9`, PostgreSQL 16 (embedded fallback locally; Docker in CI), Chromium Playwright
- **Upstream:** `BR-18`–`BR-22`, `FR-18`–`FR-23`, `NFR-11`–`NFR-14`, endpoints `#65`–`#83` + WS `/chat`

## A. v2.0 Business Rule Acceptance Matrix

| Rule | Scenario | Type | Expected | Status |
| :--- | :--- | :--- | :--- | :--- |
| `BR-18` | Deposit clamp, duplicate token, second buyer while held | Unit + API e2e | 5% clamped 1M–20M; same hold returned; `409 LISTING_ON_HOLD` | PASS |
| `BR-19` | Release before inspection; release after; replay; refund reason | API e2e | `409 ESCROW_RELEASE_BLOCKED`, then `RELEASED`, replay `409` | PASS |
| `BR-20` | Book without HELD; future slot; PASS/FAIL result | API e2e | booked → `COMPLETED`; badge gate | PASS |
| `BR-21` | Non-participant read; closed thread; length/rate guards | Unit + API e2e + Playwright | `403 FORBIDDEN_PARTICIPANT`; unit closed-thread case | PASS |
| `BR-22` | Pending dealer deposit; KYC decide with/without reason | API e2e | `403 KYC_REQUIRED`; `400 REASON_REQUIRED` | PASS |
| `BR-17` ext. | Funnel counts match appointments/deposits; views increment on detail | API e2e | owner-only metrics, guest view +1 | PASS |

## B. NFR Verification Matrix

| NFR | Verification | Result |
| :--- | :--- | :--- |
| `NFR-11` webhook exactly-once | Signed webhook sent twice | PASS — second is duplicate no-op |
| `NFR-12` chat reliability | Two-context Playwright exchange | PASS — both directions visible live |
| `NFR-13` escrow concurrency | Release replay + hold race paths | PASS — terminal guard `409` |
| `NFR-14` audit/no-PAN | Schema/code inspection | PASS — ledger append-only, token hash only |

## C. Final Gate Results

| Gate | Result |
| :--- | :--- |
| `pnpm typecheck` / `lint` / `build` | PASS |
| `pnpm test` | PASS — API 26 tests, web 5 tests |
| `pnpm --filter @drivex/api test:e2e` (fresh DB) | PASS — 56 tests / 12 suites |
| `pnpm test:e2e` (fresh DB) | PASS — 32 tests |

**Executed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-15`.
**Release evidence:** `docs/implementation/modules/{v2-foundation,escrow,chat,hardening-v2}.md`.

---
---

# Part IV — QA Baseline Audit v2.0 (Executed 2026-12-15)

Independent re-execution on `v2.0.0 @ 0cebb65` (+ QA tests in the sign-off commit; no production-code changes by QA):

| Gate | Result |
| :--- | :--- |
| `pnpm typecheck` / `lint` / `build` | PASS |
| `pnpm test` | PASS — API 30 tests, web 5 tests |
| `pnpm --filter @drivex/api test:e2e` (fresh DB) | PASS — 61 tests / 14 suites (incl. QA-added race/KYC/inspection/WS cases) |
| `pnpm test:e2e` (fresh DB) | PASS — 32 tests |

Verdict and defects: `docs/quality/release-gate.md` Part II, `docs/quality/acceptance-report.md` Part II, `docs/quality/defect-log.md` §6 (`DEF-011`–`DEF-014` verified; `DEF-015` Low accepted limitation).
