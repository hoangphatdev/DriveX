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
