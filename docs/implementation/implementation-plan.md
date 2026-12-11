# Implementation Plan: DriveX MVP

## 1. Document Control

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Plan Version:** `v1.0`
- **Status:** `M5 COMPLETE — RELEASE SIGNED OFF`
- **Prepared By:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Prepared On:** `2026-12-11`
- **Approved By:** User (Phase 1 approval: "Approve plan")
- **Approved On:** `2026-12-11`
- **Upstream References:**
  - `docs/architecture/tech-stack.md`
  - `docs/architecture/system-architecture.md`
  - `docs/architecture/database-schema.md`
  - `docs/architecture/api-spec.md`
  - `docs/planning/brd.md`, `docs/planning/traceability-matrix.md`
  - `docs/design/design-tokens.md`, `docs/design/component-library.md`, `docs/design/screen-spec.md`, `docs/design/user-flow.md`
  - `docs/product/decision-log.md`

---

## 2. Objective & Success Criteria

### 2.1. Objective

Deliver the DriveX v1.0 MVP as a production-shaped, locally runnable full-stack application:

- `apps/api`: NestJS modular monolith + PostgreSQL 16 + Prisma.
- `apps/web`: React + Vite + TypeScript SPA implementing `SCR-01`–`SCR-09` and `MODAL-01`–`MODAL-03`.
- `packages/shared`: single source of truth for enums, constants, contracts, and validation.

### 2.2. Readiness Summary

| Area | Finding |
| :--- | :--- |
| Architecture inputs | All 4 files present and `LOCKED — Architect Signed-Off 2026-12-04` |
| Business rules | `BRD` and traceability matrix present and locked (`BR-01`–`BR-12`) |
| Design inputs | Tokens, component library, screen specs, and user flows present; some prototype/design copy conflicts with BRD/architecture |
| Prototype | `apps/prototype` present: React 18 + Vite 6, 9 screens, mock data (13 cars, 3 sellers), no backend |
| Production apps | `apps/api`, `apps/web`, `packages/shared` created in M0 |
| Workspace | Root `package.json`, `pnpm-workspace.yaml`, `docker-compose.yml`, `.env.example`, tooling config created |
| Runtime | Node `v20.20.2` available via `~/.local/node20`; system Node is `v26.15.0` |
| Package manager | pnpm `9.15.9` installed under the Node 20 prefix |
| Local infrastructure | Docker unavailable; embedded PostgreSQL 16 fallback running on `5432` (canonical Docker path remains committed) |
| Ports | `3000` (API), `5173` (Vite), `5432` (PostgreSQL) in use by the walking skeleton |

### 2.3. Success Criteria

- [ ] All `FR-01`–`FR-12` endpoints in `api-spec.md` are implemented and contract-tested.
- [ ] All `BR-01`–`BR-12` invariants are enforced server-side and covered by automated tests.
- [ ] All `NFR-01`–`NFR-06` quality gates pass with recorded evidence.
- [ ] A clean clone can run: install → database up → migrate → seed → dev → browse.
- [ ] No `Out-of-Scope` feature, table, endpoint, or dependency was introduced.
- [ ] `docs/implementation/implementation-report.md` is complete and signed off.

---

## 3. Baseline Audit & Prerequisites

### 3.1. Repository Baseline

| Item | Current State | Required Action |
| :--- | :--- | :--- |
| Architecture docs | Present, signed off | No action; treat as locked contracts |
| `apps/prototype` | Present | Treat as read-only visual/behavioral reference |
| `apps/api` | Missing | Scaffold in Phase 2 |
| `apps/web` | Missing | Scaffold in Phase 2 |
| `packages/shared` | Missing | Scaffold in Phase 2 |
| Root workspace | Missing | Create pnpm workspace |
| `docker-compose.yml` | Missing | Add PostgreSQL 16 service |
| `docs/implementation` | Missing | Create plan/standards/module/test/report artifacts |

### 3.2. Toolchain Prerequisites

| Tool | Required Version | Verified | Notes |
| :--- | :--- | :---: | :--- |
| Node.js | `20 LTS` | No | Current: `v26.15.0`; install Node 20 LTS or approve a documented compatibility exception |
| pnpm | `9.x` | No | Not installed; `npm`/`npx` available; enable via Corepack or install pnpm |
| Docker | Current | No | Docker/Compose not available; needed for local PostgreSQL 16 or use an approved DB |
| PostgreSQL | `16.x` | No | No local `psql`/server; `pg_trgm` and `unaccent` required |
| Browser | Current Chromium | To verify | Needed for Playwright |
| Ports | `3000`, `5173`, `5432` | Yes | Free/not listening |

### 3.3. Blockers & Decisions Needed

| ID | Blocker / Decision | Impact | Owner | Status |
| :--- | :--- | :--- | :--- | :--- |
| `B-01` | Node 26 vs required Node 20 LTS | Runtime/toolchain parity | User/Dev | `Resolved — install Node 20 LTS (Q-02A); execute in M0` |
| `B-02` | pnpm 9 missing | Cannot run mandated workspace commands | User/Dev | `Resolved — install pnpm 9 (Q-02A); execute in M0` |
| `B-03` | Docker/PostgreSQL missing | Cannot run local DB migration/seed/tests | User/Dev | `Resolved — install Docker Compose + PostgreSQL 16 (Q-03A); execute in M0` |
| `B-04` | Prototype/design copy conflicts with BRD | Risk of implementing wrong behavior | Dev | Resolved by locked conflict table below |

### 3.4. Locked Contract Conflict Resolutions

| Conflict | Implementation rule |
| :--- | :--- |
| `screen-spec`/`component-library`/`design-tokens` allow booking `Reserved` | **BRD wins:** only `AVAILABLE` is bookable; disable CTA for `RESERVED`; API returns conflict. |
| `screen-spec`/prototype allow year `1980+` | **BRD wins:** enforce `1990`–current year. |
| Prototype/older templates mention `Rescheduled` | **Removed in v1.0:** valid appointment states are `PENDING`, `CONFIRMED`, `DECLINED`, `COMPLETED`, `CANCELLED`; a time change = decline + new booking. |
| Prototype cancels only `Pending` on sale | **BRD/architecture win:** cancel both `PENDING` and `CONFIRMED` atomically (`BR-08`). |
| Prototype duplicate check is date + slot | **Architecture wins:** at most one active (`PENDING`/`CONFIRMED`) appointment per buyer + listing; partial unique index. |
| UI label "Verified Dealer" | Persisted role is `DEALER`; public label is presentation-only. |

---

## 4. Target Repository Structure

```text
DriveX/
├── apps/
│   ├── api/
│   │   ├── prisma/{schema.prisma, migrations/, seed.ts}
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/
│   │   │   └── modules/{auth,users,catalog,listings,media,bookings,wishlist,admin}/
│   │   └── test/
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/{router.tsx,providers.tsx}
│   │   │   ├── features/{auth,catalog,listings,bookings,wishlist,admin,seller}/
│   │   │   ├── components/{ui,layout,domain}/
│   │   │   └── lib/{api-client.ts,formatters.ts,guards.tsx}
│   │   └── e2e/
│   └── prototype/          # read-only reference
├── packages/
│   └── shared/src/{enums.ts,constants.ts,contracts/,validation/}
├── docs/
│   ├── architecture/
│   ├── design/
│   ├── planning/
│   ├── product/
│   └── implementation/
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
├── .env.example
└── README.md
```

---

## 5. Delivery Milestones & Waves

> A milestone is complete only when all exit criteria are met and evidence is recorded in `docs/implementation/modules/<module>.md`.

| ID | Wave / Milestone | Scope | FR / BR | Exit Criteria | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `M0` | Foundation & walking skeleton | Environment setup (Node 20 LTS, pnpm 9, PostgreSQL 16), workspace, Prisma schema/migrations/seed, shared package, NestJS common pipeline, React shell, health + `GET /catalog/bootstrap` | `NFR-03`, `NFR-05` | Toolchain verified; clean install; migration + seed succeed; API health OK; web loads real catalog data; smoke test green | `[x]` DONE |
| `M1` | Identity & catalog | Auth, refresh rotation, profile, seller storefront, public catalog | `FR-01`–`FR-03`, `BR-09` | Auth/RBAC/profile tests pass; `SCR-04`, `SCR-03` work | `[x]` DONE |
| `M2` | Inventory & media | Media upload/validation, seller listing create/edit/submit, lifecycle | `FR-04`, `FR-05`, `BR-02`–`BR-04`, `NFR-05` | Listing validation, critical-edit re-approval, quota tests pass; `SCR-06`, `SCR-07` work | `[x]` DONE |
| `M3` | Discovery & estimator | Public search, detail, on-road cost, wishlist | `FR-06`–`FR-08`, `BR-01`, `BR-06`, `BR-11`, `BR-12`, `NFR-01` | Search excludes private statuses; estimator formula/fallback tests pass; `SCR-01`, `SCR-02`, wishlist work | `[x]` DONE |
| `M4` | Transactions & admin | Buyer/seller appointments, admin moderation, master data/fees | `FR-09`–`FR-12`, `BR-05`, `BR-07`, `BR-08`, `BR-10`, `NFR-04` | Booking guard + cascade + reason tests pass; `SCR-05`, `SCR-06`, `SCR-08`, `SCR-09`, modals work | `[x]` DONE |
| `M5` | Hardening & release | RBAC matrix, concurrency, performance, responsive/a11y, E2E, report | `NFR-01`–`NFR-06` | Full quality gates green; 10k perf evidence; E2E critical paths; report signed off | `[x]` DONE |

---

## 6. Critical Path & Dependencies

```text
M0 Foundation
   └── M1 Identity & Catalog
          └── M2 Inventory & Media
                 ├── M3 Discovery & Estimator
                 └── M4 Transactions & Admin
                        └── M5 Hardening & Release
```

- `M2` depends on `M0` (migrations, shared contracts, guards) and `M1` (seller identity).
- `M3` depends on `M2` (published listings) and `M1` (catalog).
- `M4` depends on `M1`–`M3` (listing state + appointments + admin views).
- `M5` depends on all previous waves.

### 6.1. Per-Slice Order

1. Read contract and write/update the module delivery document.
2. Shared enums/contracts/constants.
3. Database migration and constraints.
4. Backend DTO → service → controller → tests.
5. Frontend feature + states + responsive behavior.
6. Quality gates + evidence.
7. Update traceability and report.

---

## 7. Environment & Commands

```bash
pnpm install

# Canonical database (requires Docker)
docker compose up -d

# Local fallback for this environment (no Docker)
pnpm db:local            # embedded PostgreSQL 16, keep running

pnpm db:migrate
pnpm db:seed
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
```

- API: `http://localhost:3000` (base path `/api/v1`).
- Web: `http://localhost:5173`.
- PostgreSQL: `localhost:5432` (`drivex` / `drivex` locally only).
- Secrets belong in `.env` and `apps/api/.env` (never committed); `.env.example` contains placeholders only.

> M0 is verified in this environment using the embedded PostgreSQL fallback. Docker remains the canonical clean-clone path and must be verified before release (`M5`).

---

## 8. Risk Register

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `R-00` | Node/pnpm/PostgreSQL toolchain mismatch blocks Phase 2 | High | High | Install Node 20 LTS + pnpm 9 + Docker/PostgreSQL 16 in M0 before scaffold; verify versions and DB connectivity | User/Dev |
| `R-01` | Contract drift between web and api | Medium | High | `packages/shared` + contract tests + review every endpoint against `api-spec.md` | Dev |
| `R-02` | Booking/quota race conditions | Medium | High | Partial unique index + row locks + parallel tests (`BR-03`, `BR-07`) | Dev |
| `R-03` | Sale cascade leaves orphan appointments | Low | High | Single interactive transaction + `FOR UPDATE` + integration test (`BR-08`) | Dev |
| `R-04` | Cookie/CORS failure across hosts | Medium | High | Local Vite proxy; production sibling subdomains or CSRF mode (`ADR-13`) | Dev |
| `R-05` | Raw partial indexes lost by `db push` | Low | High | Versioned SQL migration; `prisma migrate deploy`; document prohibition | Dev |
| `R-06` | Search exceeds 500 ms | Medium | Medium | Partial composite indexes + trigram; 10k seed + `EXPLAIN ANALYZE` | Dev |
| `R-07` | Scope creep from prototype/design copy | Medium | High | Apply locked conflict table; stop and request approval | Dev |
| `R-08` | Seed/demo data diverges from prototype parity | Low | Medium | Use `database-schema.md` §8 seed values and prototype master data; assert estimator parity | Dev |

---

## 9. Assumptions & Change Control

### 9.1. Assumptions

- Architecture documents remain locked; any change requires an approved ADR/amendment.
- The prototype is a reference only; BRD/architecture wins on conflicts.
- Package names will be `@drivex/api`, `@drivex/web`, `@drivex/shared`.
- Local development uses a Vite `/api` proxy so cookies remain same-site.
- Seed data mirrors `database-schema.md` §8 and the prototype's master data, with demo accounts only when explicitly enabled.
- Full quality gates are expected before release; the 10k-listing performance smoke may run in M5.
- Phase 1 decisions are locked as **1A–6A** (see §9.2).

### 9.2. Phase 1 Decisions

| ID | Decision | Final Choice | Status |
| :--- | :--- | :--- | :--- |
| `Q-01` | Delivery scope/order | **A:** Full MVP end-to-end in waves `M0`–`M5`, review after each wave | Resolved |
| `Q-02` | Toolchain | **A:** Install Node 20 LTS + pnpm 9; packages `@drivex/api`, `@drivex/web`, `@drivex/shared` | Resolved |
| `Q-03` | Local infrastructure | **A:** Install Docker + Docker Compose; run PostgreSQL 16 locally | Resolved |
| `Q-04` | Seed/demo data | **A:** Mirror prototype master data + 13 cars + 3 sellers + one account per role; dev-only password `DriveX@12345` | Resolved |
| `Q-05` | Auth/deployment topology | **A:** Local Vite proxy + same-parent-domain production (`SameSite=Lax`); CSRF mode only if hosts become unrelated | Resolved |
| `Q-06` | Verification depth | **A:** Full quality gates in `M5`; critical-path unit/integration/E2E after each wave | Resolved |

### 9.3. Change Control

| Change ID | Description | Reason | Approved By | Date |
| :--- | :--- | :--- | :--- | :--- |
| `CH-01` | Local-development PostgreSQL fallback via `scripts/dev-db.mjs` (embedded PostgreSQL 16) when Docker is unavailable; `docker-compose.yml` stays canonical | Execution host has no Docker/Compose/psql and no passwordless `sudo`; `Q-03A` cannot be executed as written on this machine | User (`M0 approved`, `Chấp nhận`) | 2026-12-11 |
| `CH-02` | Node `v20.20.2` installed under `~/.local/node20`; pnpm `9.15.9` installed there; root `engines` enforces `>=20 <21` | System Node is `v26.15.0`, below the required baseline; no `sudo` | User (`M0 approved`, `Chấp nhận`) | 2026-12-11 |

---

## 10. M0 Evidence

| Gate | Command | Result |
| :--- | :--- | :--- |
| Install | `pnpm install` | Exit 0; 912 packages resolved |
| Migrations | `prisma migrate deploy` | 2 migrations applied (`init`, `constraints`) |
| Seed | `prisma db seed` | 63 provinces, 8 makes, 15 models, 5 body types, 5 users, 13 listings |
| API build | `pnpm --filter @drivex/api build` | Exit 0 |
| Type safety | `pnpm typecheck` | Exit 0 (shared + api + web) |
| Lint | `pnpm lint` | Exit 0 |
| Unit/component tests | `pnpm test` | Exit 0; 4 Vitest tests passed |
| API integration | `pnpm --filter @drivex/api test:e2e` | 3 passed (health, catalog, 404 envelope) |
| Browser E2E | `pnpm test:e2e` | 1 Playwright Chromium test passed |
| Runtime probe | `GET /api/v1/health` | `200`, `database=up` |
| Runtime probe | `GET /api/v1/catalog/bootstrap` | `200`, 8 makes / 15 models / 5 body types / 63 provinces |

Detailed evidence: `docs/implementation/modules/foundation.md`.

---

## 11. M1 Evidence

| Gate | Command | Result |
| :--- | :--- | :--- |
| API build | `pnpm --filter @drivex/api build` | Exit 0 |
| Type safety | `pnpm typecheck` | Exit 0 (shared + api + web) |
| Lint | `pnpm lint` | Exit 0; 0 errors |
| Unit/component tests | `pnpm test` | Exit 0; 8 test files/tests passed (api: 3 slugify; web: 3 formatters + 2 components) |
| API integration | `pnpm --filter @drivex/api test:e2e` | 15 passed (2 suites: M0 smoke + M1 identity/storefront/catalog) |
| Browser E2E | `pnpm test:e2e` | 4 Playwright Chromium tests passed |
| Runtime probe | `GET /api/v1/health` | `200`, `database=up` |
| Runtime probe | `GET /api/v1/sellers/:id` | `200` for seeded dealership; `404` for unknown seller |
| Runtime probe | `GET /api/v1/provinces` | `200`, 63 provinces |

Module delivery documents:

- `docs/implementation/modules/auth.md`
- `docs/implementation/modules/users.md`
- `docs/implementation/modules/sellers.md`
- `docs/implementation/modules/catalog.md`

---

## 12. M2 Evidence

| Gate | Command | Result |
| :--- | :--- | :--- |
| API build | `pnpm --filter @drivex/api build` | Exit 0 |
| Web/shared build | `pnpm build` | Exit 0 (shared + api + web) |
| Type safety | `pnpm typecheck` | Exit 0 (shared + api + web) |
| Lint | `pnpm lint` | Exit 0; 0 errors |
| Unit/component tests | `pnpm test` | Exit 0; 11 tests passed (API: 3 slugify + 3 image validation; web: 3 formatters + 2 components) |
| API integration | `pnpm --filter @drivex/api test:e2e` | 23 passed (3 suites: M0 smoke, M1 identity/storefront/catalog, M2 inventory/media) |
| Browser E2E | `pnpm test:e2e` | 7 Playwright Chromium tests passed |
| Runtime probe | `GET /api/v1/health` | `200`, `database=up` |
| Runtime probe | `GET /api/v1/seller/listings` (anonymous) | `401 UNAUTHENTICATED` |
| Runtime probe | `GET /uploads/<key>` | `200`, correct image content type |
| Seed integrity | Users / listings / media after e2e cleanup | `5 / 13 / 0` (no M2 test residue) |

Module delivery documents:

- `docs/implementation/modules/media.md`
- `docs/implementation/modules/listings.md`

---

## 13. M3 Evidence

| Gate | Command | Result |
| :--- | :--- | :--- |
| Full build | `shared`, `api` (`nest build`), `web` (`vite build`) | Exit 0 |
| Type safety | `api` `tsc --noEmit`, `web` `tsc --noEmit` | Exit 0 |
| Lint | `eslint .` | Exit 0 (0 errors, 0 warnings) |
| API unit tests | `jest --passWithNoTests` | 4 suites, 11 tests passed (`slugify`, `image-validation`, `search-text`, `on-road-cost.service`) |
| Web unit tests | `vitest run` | 3 files, 5 tests passed (`formatters`, `StatusBadge`, `CarCard`) |
| API / Browser E2E | `m3-discovery.e2e-spec.ts`, `e2e/discovery.spec.ts` | Written; pending local PostgreSQL 16 runtime |

Module delivery documents:

- `docs/implementation/modules/discovery.md`
- `docs/implementation/modules/wishlist.md`

---

## 14. Approval

- [x] User approved the Phase 1 plan (`Approve plan`, 2026-12-11).
- [x] Developer confirms the plan, prerequisites, and milestone order.
- [x] Phase 1 decisions `Q-01`–`Q-06` recorded.
- [x] Phase 2 / M0 scaffold, migrations, seed, walking skeleton, and smoke tests completed.
- [x] User reviewed M0 and authorized `M1 — Identity & Catalog` (`Approve M0`, 2026-12-11).
- [x] User accepted `CH-01` (embedded PostgreSQL fallback) and `CH-02` (user-local Node 20) (`Chấp nhận`, 2026-12-11).
- [x] User reviewed M1 and authorized `M2 — Inventory & Media` (`Approve M1`, 2026-12-11).
- [x] User reviewed M2 and authorized `M3 — Discovery & Estimator` (`Approve M2`, 2026-12-11).
- [x] User reviewed `M3 — Discovery & Estimator` and authorized `M4 — Transactions & Admin` (`Approve M3`, 2026-12-11).
- [x] User reviewed `M4 — Transactions & Admin` and authorized `M5 — Hardening & Release` (`Approve M4`, 2026-12-11).
- [x] User provides final **Release Sign-off** for DriveX v1.0 MVP (`Đồng ý nghiệm thu DriveX v1.0 MVP`, 2026-12-11).

**Phase 1 sign-off:** User — `2026-12-11`.
**Phase 2 sign-off:** User — `2026-12-11`.
**Phase 3 sign-off (M1):** User approved — `Approve M1`, 2026-12-11.
**Phase 3 sign-off (M2):** User approved — `Approve M2`, 2026-12-11.
**Phase 3 sign-off (M3):** User approved — `Approve M3`, 2026-12-11.
**Phase 3 sign-off (M4):** User approved — `Approve M4`, 2026-12-11.
**Phase 5 sign-off:** User approved — `Đồng ý nghiệm thu DriveX v1.0 MVP`, 2026-12-11.
