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
