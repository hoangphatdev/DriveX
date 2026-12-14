# Module Delivery: v1.1 Additive Foundation (V0)

## 1. Document Control

- **Module:** `v1-1-foundation` (schema + shared contracts + seed fixtures; no runtime module yet)
- **Delivery Wave:** `V0`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-14`
- **Related Requirements:** `BR-14`, `BR-15`, `BR-16`, `BR-10`, `NFR-08`, `NFR-09`, `NFR-10` (enablers)
- **Related Screens / Modals:** none in this wave (`SCR-10`/`MODAL-04` arrive in V1/V2)
- **Upstream Contract:** `docs/architecture/database-schema.md` §12, `docs/architecture/api-spec.md` §10, `docs/architecture/tech-stack.md` `ADR-14`–`ADR-17`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- Four additive PostgreSQL enums: `ReportReasonCategory`, `ReportStatus`, `ReportResolutionAction`, `PriceAlertStatus`.
- Two additive tables with relations: `listing_reports`, `price_drop_alerts`.
- Four CHECK constraints + two partial unique indexes (BR-14/15/16 guards) in a versioned raw SQL migration.
- Shared enums/constants/contracts for comparison, reporting and notifications in `packages/shared`.
- Idempotent seed fixtures: one `OPEN` report and one `UNREAD` price-drop alert for the demo buyer.

### 2.2. Explicit Non-Goals

- No API endpoints or NestJS modules yet (`#57`–`#65` belong to V1–V4).
- No frontend screens (`SCR-10`, `MODAL-04`) yet.
- No change to v1.0 tables, enums, `56` endpoints, demo accounts, or design tokens.
- No `apps/prototype/` edits.

---

## 3. API Contract Matrix

Not applicable: V0 exposes no endpoint. Shared contracts were added ahead of endpoint implementation:

| Contract file | Purpose | Target endpoint(s) |
| :--- | :--- | :--- |
| `contracts/comparison.ts` | `CompareVehiclesQueryDto`, `ComparedVehicleDto`, `ComparisonResultDto` | `#57` (V1) |
| `contracts/reports.ts` | Create/Detail/Resolve DTOs, `ReportSummaryDto` | `#58`–`#61` (V2) |
| `contracts/notifications.ts` | `PriceDropAlertDto`, list/unread-count/read DTOs | `#62`–`#64` (V3) |

---

## 4. Data Model & Migration

### 4.1. Tables / Enums Used

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `listing_reports` | created | `reporter_id`/`resolved_by` → `users`; `listing_id` → `car_listings`; `ON DELETE RESTRICT` (`BR-10`) |
| `price_drop_alerts` | created | `buyer_id` → `users`; `listing_id` → `car_listings`; integer VND prices; `approval_event_id` idempotency key |
| four enums | created | additive only; no v1.0 enum values changed |
| `users`, `car_listings` | relation fields only | no column changes |

### 4.2. Migration

- Migration: `apps/api/prisma/migrations/20261214105714_v1_1_additive/migration.sql`
- [x] Schema changes included (enums, tables, regular indexes, FKs).
- [x] Raw constraints included: `ck_report_resolution`, `ck_report_reject_reason`, `ck_alert_price_drop`.
- [x] Partial unique indexes included: `uq_report_open_per_buyer_listing`, `uq_alert_unread_per_event`.
- [x] `ON DELETE RESTRICT` preserved; no hard delete.
- [x] Seed updated with v1.1 fixtures.
- [x] No `db push` used (`migrate dev --create-only` → edit raw SQL → `migrate deploy`).
- **Drift note (`CH-05`):** Prisma's generated migration initially contained `DROP INDEX "idx_listings_search_trgm"` (from local drift caused by the previously removed stray migration). That line was deleted before applying. The index is confirmed present in the database, protecting `BR-06`/search performance.

### 4.3. Transactions & Concurrency

- No service transaction in V0; DB-level guards are in place for the future services.
- `BR-14`: partial unique `(reporter_id, listing_id) WHERE status = 'OPEN'` → future service maps `23505` to `409 DUPLICATE_OPEN_REPORT`.
- `BR-16`: partial unique `(buyer_id, listing_id, approval_event_id) WHERE status = 'UNREAD'` → future service uses `ON CONFLICT DO NOTHING` inside the approval transaction (`ADR-17`).

---

## 5. Business Rule Enforcement

| Rule | Trigger / Condition | Enforcement Location | Error Code | Test |
| :--- | :--- | :--- | :--- | :--- |
| `BR-10` | Any FK to reports/alerts | `ON DELETE RESTRICT` | — | DB constraint inspection |
| `BR-14` | Second OPEN report by same buyer on same listing | Partial unique index | `DUPLICATE_OPEN_REPORT` (V2) | DB index inspection |
| `BR-15` | Reject without reason / resolved with no action | CHECK constraints | `REASON_REQUIRED` (V2) | DB constraint inspection |
| `BR-16` | Non-decreasing price alert; duplicate unread alert | CHECK + partial unique index | `ALERT_DUPLICATE` suppressed (V3) | DB constraint inspection |

---

## 6. Frontend Integration

Not applicable in V0. Design specs (`SCR-10`, `MODAL-04`, `COMP-11`–`COMP-15`) remain the reference for V1–V3; no UI code was changed.

---

## 7. Test Plan & Evidence

### 7.1. Commands & Results

| Command | Result | Evidence |
| :--- | :--- | :--- |
| `prisma migrate dev --name v1_1_additive --create-only` | PASS | migration folder `20261214105714_v1_1_additive` created |
| `prisma migrate deploy` | PASS | 3 migrations applied; `All migrations have been successfully applied` |
| `prisma generate` | PASS | Prisma Client v6.19.3 generated |
| `pnpm db:seed` (twice) | PASS | `1 reports, 1 price-drop alerts` both runs; counts stable (5 users / 13 listings / 1 / 1) |
| `pnpm typecheck` | PASS | shared + api + web, 0 errors |
| `pnpm lint` | PASS | 0 errors |
| `pnpm build` | PASS | 1624 modules; JS 487.03 kB / gzip 136.32 kB |
| `pnpm test` | PASS | API 4 suites / 11 tests; web 3 files / 5 tests; shared no test files |
| DB index/constraint query | PASS | `uq_report_open_per_buyer_listing`, `uq_alert_unread_per_event`, `idx_listings_search_trgm`, `ck_report_resolution`, `ck_report_reject_reason`, `ck_alert_price_drop` all present |

### 7.2. Environment Note (`CH-06`)

Docker CLI `29.10.1` is installed but the daemon socket is unavailable on this host. The repository's documented fallback `pnpm db:local` (embedded PostgreSQL 16, `.data/postgres`) was used; no contract or port change. Canonical `docker compose up -d` remains the release verification path.

---

## 8. Definition of Done

- [x] Additive schema matches `database-schema.md` §12 exactly (no v1.0 table/enum altered).
- [x] Constraints/indexes committed in a versioned migration; no `db push`.
- [x] Shared contracts added without duplicating status strings or limits.
- [x] Seed idempotent; v1.0 demo accounts unchanged.
- [x] `typecheck`, `lint`, `build`, `test` all green.
- [x] No out-of-scope table, endpoint, dependency, or prototype change.

---

## 9. Notes, Blockers & Follow-ups

- **Blockers:** none open.
- **Approved deviations:** `CH-03` Dev Skill scope text, `CH-04` local Node 20, `CH-05` removed stray `DROP INDEX`, `CH-06` embedded PostgreSQL fallback.
- **Follow-ups:** V1 implements `GET /comparisons` + `SCR-10`; V2 `reports` module + triage; V3 `notifications` + approval-transaction alerts; V4 hardening.

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-14`
