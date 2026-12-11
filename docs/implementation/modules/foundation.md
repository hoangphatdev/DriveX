# Module Delivery: Foundation (M0)

## 1. Document Control

- **Module:** `foundation` (workspace, database, common pipeline, catalog walking skeleton)
- **Delivery Wave:** `M0`
- **Status:** `DONE — Awaiting Phase 2 review`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-11`
- **Related Requirements:** `NFR-03`, `NFR-05`, `FR-04`, `FR-06`, `FR-12`
- **Related Screens / Modals:** app shell that will host `SCR-01`–`SCR-09`
- **Upstream Contract:** `docs/architecture/tech-stack.md` §5, `system-architecture.md` §4–5, `database-schema.md` §3–8, `api-spec.md` §1, §2.3

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- pnpm workspace with `@drivex/api`, `@drivex/web`, `@drivex/shared`.
- TypeScript strict baseline, ESLint, Prettier, editor config.
- `docker-compose.yml` for PostgreSQL 16 and an embedded local fallback for this environment.
- Full locked Prisma schema (all enums/tables), initial migration, raw constraint/index migration, idempotent seed.
- NestJS common pipeline: configuration, Prisma, request ID, response envelope, exception filter, validation, Helmet, CORS, rate limiting, global JWT/RBAC guards, storage abstraction.
- Operational `GET /api/v1/health` and `GET /api/v1/catalog/bootstrap` from real PostgreSQL data.
- React 19 + Vite 7 + Tailwind 4 shell loading real catalog data.
- Jest/Supertest API smoke tests, Vitest web tests, Playwright Chromium smoke test.

### 2.2. Explicit Non-Goals

- No auth endpoints, listing endpoints, booking endpoints, media endpoints, or admin endpoints in M0; these belong to M1–M4.
- No domain screen implementation beyond the foundation page; `SCR-01`–`SCR-09` arrive in their waves.
- No mock persistence or prototype state in `apps/web` / `apps/api`.
- No changes to locked enums, BR numbering, API envelope, or RBAC matrix.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/v1/health` | Public | `200` | — | Operational probe outside the 56 business endpoints; runs `SELECT 1`. |
| 2 | `GET` | `/api/v1/catalog/bootstrap` | Public | `200` | — | Active makes with nested active models, active body types, active provinces (63). |

### 3.1. Request / Response Notes

- Success envelope: `{ "success": true, "data": ... }`; no `meta` on these endpoints.
- Error envelope: `{ "success": false, "error": { code, message, details, requestId } }`.
- `requestId` is set by middleware for every request, including unmatched routes and errors.
- Money fields are not exposed by these endpoints; the response interceptor already converts `bigint` to `number`.
- Global guards are deny-by-default; both M0 endpoints opt out with `@Public()`.

---

## 4. Data Model & Migration

### 4.1. Tables / Enums Used

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `provinces`, `regional_fee_schedules` | read/seed | 63 provinces; fee rows use `BR-06` defaults. |
| `makes`, `models`, `body_types` | read/seed | Prototype-parity catalog. |
| `users`, `seller_profiles` | seed | Admin, buyer, 2 dealers, 1 individual seller. |
| `car_listings` | seed | 13 prototype-parity listings across all statuses. |
| `wishlists` | seed | 3 prototype wishlist items for the demo buyer. |
| All locked enums | schema | No `RESCHEDULED`; persisted role `DEALER`. |

### 4.2. Migration

- `apps/api/prisma/migrations/20261211103602_init/migration.sql` — Prisma-generated tables, enums, FKs, standard indexes.
- `apps/api/prisma/migrations/20261211103700_constraints/migration.sql` — `pg_trgm`, `unaccent`, CHECK constraints, partial search indexes, `uq_appt_active_per_buyer_car`, `uq_car_images_primary`, `drivex_build_search_text(uuid)`.
- [x] Schema changes included.
- [x] Raw partial/composite indexes included.
- [x] `ON DELETE RESTRICT` / soft-delete behavior preserved.
- [x] Seed updated.
- [x] No `db push` used.

### 4.3. Transactions & Concurrency

- **Transaction boundary:** none in M0. `BR-03`, `BR-07`, and `BR-08` are implemented in M2–M4.
- **Constraints already installed:** `BR-07` partial unique index, `BR-02` year/price/ODO checks, `BR-05` reason checks, media MIME/size checks, one-primary-image partial unique index.
- **Failure mapping:** `23505` → `409 DUPLICATE_ACTIVE_BOOKING` is wired in the bookings module (M4); M0 only installs the index.

---

## 5. Business Rule Enforcement

| Rule | Trigger / Condition | Enforcement Location | Error Code | Test |
| :--- | :--- | :--- | :--- | :--- |
| `BR-01` | Public visibility | Schema + future search services | — | Deferred to M3 |
| `BR-02` | Listing validation | DB CHECK (`year >= 1990`, price/ODO) + future DTO | `VALIDATION_ERROR` | Deferred to M2 |
| `BR-03` | Individual seller cap | Future service + row lock | `SELLER_QUOTA_EXCEEDED` | Deferred to M2 |
| `BR-04` | Re-approval whitelist | Future lifecycle service | `LISTING_LOCKED` | Deferred to M2 |
| `BR-05` | Mandatory reasons | DB CHECK + future DTO | `VALIDATION_ERROR` | Deferred to M2/M4 |
| `BR-06` | On-road cost | Fee schedule rows seeded; future service | `FALLBACK_APPLIED` flag | Deferred to M3 |
| `BR-07` | Single active booking | `uq_appt_active_per_buyer_car` installed | `DUPLICATE_ACTIVE_BOOKING` | Deferred to M4 |
| `BR-08` | Sale cascade | `FOR UPDATE` design documented; future service | — | Deferred to M4 |
| `BR-09` | Role separation | Enums + global JWT/RBAC guards | `FORBIDDEN_ROLE` | Guard smoke deferred to M1 |
| `BR-10` | Soft deactivation | `is_active` columns; no delete routes | — | Deferred to M4 |
| `BR-11` | Wishlist | Table + seeded data | — | Deferred to M3 |
| `BR-12` | VND/ODO formatting | `formatVndCompact/Exact`, `formatOdo`, `tabular` utility | — | `formatters.test.ts` |

---

## 6. Frontend Integration

### 6.1. Screens / Components

| Screen / Modal | Route / Component | Data Source | States Covered |
| :--- | :--- | :--- | :--- |
| Foundation shell | `/` → `features/foundation/FoundationPage.tsx` | `GET /catalog/bootstrap`, `GET /health` | loading / error + retry / success |
| Not found | `*` → `NotFoundPage.tsx` | — | static |
| Header | `components/layout/AppHeader.tsx` | — | static + M0 badge |

### 6.2. UI Rules

- [x] Uses design tokens (`primary-600`, surfaces, borders, text hierarchy, lifecycle colors).
- [x] VND/ODO formatters ready and tested (`BR-12`).
- [x] Loading, error, retry, and success states implemented.
- [x] Responsive: single column on mobile, two-column hero and 4-column catalog on desktop; no horizontal overflow.
- [ ] `SOLD` / `RESERVED` CTA states — deferred to M3 when listing cards land.
- [ ] Role-aware actions — deferred to M1.

---

## 7. Test Plan & Evidence

### 7.1. Unit Tests

| Test | Expected | Evidence |
| :--- | :--- | :--- |
| `formatVndExact(985_000_000)` | `985.000.000 ₫` (NBSP from `Intl`) | Vitest suite 4 passed |
| `formatVndCompact(685_000_000)` | `685 triệu ₫` | Vitest suite 4 passed |
| `formatVndCompact(1_150_000_000)` | `1,15 tỷ ₫` | Vitest suite 4 passed |
| `formatOdo(34_500)` | `34.500 km` | Vitest suite 4 passed |
| `StatusBadge` | Renders label with lifecycle tone class | Vitest + Testing Library passed |

### 7.2. Integration / API Tests

| Scenario | Actor | Request | Expected Status / Code | Expected Data |
| :--- | :--- | :--- | :--- | :--- |
| Health | Public | `GET /api/v1/health` | `200` | `status=ok`, `database=up`, `x-request-id` |
| Catalog bootstrap | Public | `GET /api/v1/catalog/bootstrap` | `200` | 8 makes, 5 body types, 63 provinces, Toyota → Camry/Corolla Cross/Vios |
| Unknown route | Public | `GET /api/v1/unknown` | `404 NOT_FOUND` | error envelope + `requestId` |

### 7.3. E2E

| Scenario | Tool | Evidence |
| :--- | :--- | :--- |
| Foundation shell loads real catalog data through the API | Playwright Chromium | 1 passed (3.1s) |
| Visual smoke at desktop + mobile widths | In-app Chromium screenshot | No console errors; layout verified |

### 7.4. Commands Run

```text
pnpm install                                  → exit 0
pnpm --filter @drivex/shared build            → exit 0
prisma migrate deploy                         → 2 migrations applied
prisma db seed                                → 63 provinces, 8 makes, 15 models, 5 body types, 5 users, 13 listings
pnpm --filter @drivex/api build               → exit 0
pnpm typecheck                                → exit 0
pnpm lint                                     → exit 0
pnpm test                                     → exit 0
pnpm --filter @drivex/api test:e2e            → 3 passed
pnpm test:e2e                                 → 1 passed
```

---

## 8. Deviations & Follow-ups

| ID | Item | Decision | Follow-up |
| :--- | :--- | :--- | :--- |
| `ENV-01` | Node 26 on host | Node 20.20.2 installed in `~/.local/node20`; `engines` enforces 20. | Standardize Node 20 in CI/system toolchain. |
| `ENV-02` | No Docker/PostgreSQL | `docker-compose.yml` remains canonical; embedded PostgreSQL 16 script is the local fallback. | Install Docker before release verification or approve the fallback for grading. |
| `ENV-03` | Prisma env resolution | Root `.env` + `apps/api/.env` (both gitignored). | Optionally migrate to a Prisma config file in a later hardening pass. |
| `F-01` | Listing images | Listings seeded without media assets. | Attach seeded images through the media module in M2. |
| `F-02` | Playwright browsers | Chromium installed in the developer cache. | CI must run `pnpm exec playwright install --with-deps chromium`. |
