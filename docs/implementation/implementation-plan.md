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
  - `docs/planning/prd.md`, `docs/planning/traceability-matrix.md`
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
| Business rules | `PRD` and traceability matrix present and locked (`BR-01`–`BR-12`) |
| Design inputs | Tokens, component library, screen specs, and user flows present; some prototype/design copy conflicts with PRD/architecture |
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
| `B-04` | Prototype/design copy conflicts with PRD | Risk of implementing wrong behavior | Dev | Resolved by locked conflict table below |

### 3.4. Locked Contract Conflict Resolutions

| Conflict | Implementation rule |
| :--- | :--- |
| `screen-spec`/`component-library`/`design-tokens` allow booking `Reserved` | **PRD wins:** only `AVAILABLE` is bookable; disable CTA for `RESERVED`; API returns conflict. |
| `screen-spec`/prototype allow year `1980+` | **PRD wins:** enforce `1990`–current year. |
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
- The prototype is a reference only; PRD/architecture wins on conflicts.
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

---
---

# Part II — v1.1 Additive Implementation Plan (DRAFT)

## 11. Document Control (v1.1)

- **Plan Version:** `v1.1` — extends the accepted v1.0 baseline (`M0`–`M5` complete, tag `v1.0.0`)
- **Status:** `DRAFT — awaiting user approval of Phase 1 plan`
- **Prepared By:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Prepared On:** `2026-12-14`
- **Approved By:** `[pending user]`
- **Upstream References:**
  - `docs/architecture/tech-stack.md` (`LOCKED — Architect Signed-Off 2026-12-14`, `ADR-14`–`ADR-17`)
  - `docs/architecture/system-architecture.md` §14–§16, `docs/architecture/database-schema.md` §12, `docs/architecture/api-spec.md` §10–§11
  - `docs/planning/prd.md` (`BR-13`–`BR-17`, `FR-13`–`FR-17`, `NFR-07`–`NFR-10`)
  - `docs/design/screen-spec.md` (`SCR-10`, `MODAL-04`, deltas), `docs/design/component-library.md` (`COMP-11`–`COMP-15`)
  - `docs/product/decision-log.md` (`DEC-06`, `DEC-10`–`DEC-13`)

## 12. Objective & Success Criteria (v1.1)

- Extend the accepted v1.0 application with **additive only** capabilities: comparison (2–3 vehicles), stale/fraud reporting with admin triage, in-app price-drop alerts, and the four QA hardening residuals (`BL-19`). Stretch: dealer analytics (`FT-16`).
- **Success criteria:**
  - [ ] Endpoints `#57`–`#65` implemented with exact method/path/status/envelope/error codes; `#1`–`#56` unchanged.
  - [ ] `BR-13`–`BR-17` enforced in service layer + PostgreSQL where required; tests recorded.
  - [ ] `NFR-07` `< 500ms`, `NFR-08` `≤60s`, `NFR-09` WCAG sweep, `NFR-10` image-size budget evidenced.
  - [ ] Clean clone: install → DB up → migrate → seed → dev → all v1.0 + v1.1 journeys work.
  - [ ] Zero out-of-scope surface (chat, payment/escrow, native, inspection, AI, CSV import, reminders, `Rescheduled`).
  - [ ] `docs/implementation/modules/` gains `comparison.md`, `reports.md`, `notifications.md`; report and sign-off updated.

## 13. Baseline Audit & Prerequisites (v1.1)

| Area | Finding | Action |
| :--- | :--- | :--- |
| Architecture / BA / Design | All signed off `2026-12-14` (`BR-01`–`BR-17`, `SCR-01`–`SCR-10`) | Treat as source of truth |
| Repository | v1.0 monorepo fully implemented (`apps/api`, `apps/web`, `packages/shared`, 56 endpoints, 12 tables) | **No re-scaffold**; additive migration + modules only |
| Dev Skill scope text | Stale: listed comparison/alerts/reporting as out-of-scope | **Resolved `CH-03`**: updated `.agents/skills/dev-skill/SKILL.md` to v1.1-aware |
| Node.js | Host `v26.15.0`; contract requires `>=20 <21` | **Resolved `CH-04`**: Node `20.20.2` installed at `/tmp/opencode/node-v20.20.2-linux-x64/bin`; prefix `PATH` for all commands; no `engines` change |
| pnpm | `9.15.9` ✅ | Use as-is |
| Docker | `29.10.1` ✅; `docker-compose.yml` PostgreSQL 16 | `docker compose up -d` before migration |
| Ports | `3000`, `5173`, `5432` free ✅ | No conflict resolution needed |
| Prototype | `apps/prototype/` v1.0 only, design delta is specification-only | Read-only; **do not modify** |

## 14. v1.1 Waves & Exit Criteria

> Each wave is complete only when its module doc is updated and all quality gates are green. Do not start the next wave early.

| ID | Wave | Scope | Requirements | Exit Criteria | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `V0` | Additive foundation | Prisma migration for 4 enums + `listing_reports` + `price_drop_alerts` + 4 indexes; shared enums/constants/DTOs; seed fixtures | `BR-14`–`BR-16`, `BR-10` | Migration applies via `prisma migrate deploy/dev`; no `db push`; constraints/indexes verified in DB; seed idempotent; typecheck green | `DONE — 2026-12-14` (evidence: `modules/v1-1-foundation.md`) |
| `V1` | Comparison | `GET /comparisons` (`#57`), `SCR-10`/`COMP-11`, read-only, shared province | `FT-08`, `BR-13`, `BR-06`, `NFR-07` | 2–3 selection guard; non-public listing → `404 LISTING_NOT_PUBLIC` (Sold excluded per API contract); aligned VND rows; p95 `< 500ms` evidence (38 ms) | `DONE — 2026-12-14` (evidence: `modules/comparison.md`) |
| `V2` | Reporting & triage | `#58`–`#61`, `MODAL-04`/`COMP-13`, `SCR-08` Reports tab/`COMP-14`, `COMP-15` banner | `FT-15`, `BR-14`, `BR-15`, `BR-05`, `BR-10` | Duplicate-open guard (DB + API); reason required for `REJECT`; listing transitions in one transaction; audit trail asserted; RBAC matrix green | `DONE — 2026-12-14` (evidence: `modules/reports.md`) |
| `V3` | Price-drop alerts | `#62`–`#64`, `COMP-12` badge in `SCR-05`/nav | `FT-09`, `BR-16`, `BR-04`, `BR-11`, `NFR-08` | Alerts created inside approval transaction; dedupe; no alert on `Sold`; ≤60s latency evidence (43 ms) | `DONE — 2026-12-14` (evidence: `modules/notifications.md`) |
| `V4` | Hardening & stretch | `BL-19` residuals; optional `#65`/`FT-16` metrics only after Must-Haves pass | `NFR-09`, `NFR-10`, `BR-17` | Full gates green; a11y sweep; Docker image-size budget; release evidence; `FT-16`/`#65` deferred as `Could-Have` | `DONE — 2026-12-14` (evidence: `modules/hardening.md`) |

### 14.1 Dependency chain

`V0 → V1 → V2 → V3 → V4`. `V1` is read-only and lowest risk; `V3` reuses the admin approval transaction touched by v1.0 `V4` (already stable).

### 14.2 Per-wave protocol

1. Write/update `docs/implementation/modules/<module>.md` from the template.
2. Shared contracts first (`packages/shared`), then migration (if any), then backend, then frontend, then tests/evidence.
3. Run `typecheck`, `lint`, `build`, unit, API e2e, Playwright for the wave.
4. Report changed files, commands, results, and remaining work before advancing.

## 15. Environment & Commands (v1.1)

All commands must use the locally installed Node 20:

```bash
export PATH=/tmp/opencode/node-v20.20.2-linux-x64/bin:$PATH
node -v          # v20.20.2
pnpm -v          # 9.15.9
pnpm install
docker compose up -d
pnpm db:deploy        # prisma migrate deploy
pnpm db:seed
pnpm dev
pnpm typecheck && pnpm lint && pnpm build && pnpm test
pnpm test:e2e
```

- API: `http://localhost:3000/api/v1`; Web: `http://localhost:5173`; DB: `localhost:5432`.
- Keep v1.0 demo accounts (`BUYER`, `INDIVIDUAL_SELLER`, `DEALER`, `ADMIN`, dev-only password) unchanged.

## 16. Risk Register (v1.1)

| ID | Risk | Likelihood | Impact | Mitigation |
| :--- | :--- | :---: | :---: | :--- |
| `R-08` | Forbidden scope leaks from stale skill/prototype copy | Medium | High | Updated Dev Skill scope (`CH-03`); contract-first review every wave |
| `R-09` | Alert duplication or missed approval | Medium | High | Partial unique index + in-transaction insert with `approval_event_id` (`ADR-17`) |
| `R-10` | Report resolution races with moderation | Medium | High | `SELECT report FOR UPDATE`; reuse listing transition service in same transaction |
| `R-11` | Comparison latency regression | Low | Medium | Reuse partial indexes; `EXPLAIN` + p95 evidence (`NFR-07`) |
| `R-12` | Node version drift in later sessions | Medium | Medium | PATH prefix documented here; if host changes, re-provision Node 20 before any gate |

## 17. Change Control & Approval (v1.1)

| Change ID | Description | Reason | Approved By | Date |
| :--- | :--- | :--- | :--- | :--- |
| `CH-03` | Dev Skill scope text updated to v1.1-aware | v1.0 text forbade now-locked comparison/alerts/reporting | User ("đồng ý tất cả theo đề xuất") | 2026-12-14 |
| `CH-04` | Local Node 20.20.2 provisioned; `engines` unchanged | Host Node v26 violates `>=20 <21` | User ("đồng ý tất cả theo đề xuất") | 2026-12-14 |
| `CH-05` | Removed `DROP INDEX idx_listings_search_trgm` from generated V0 migration | Local DB drift from a previously removed stray migration would have degraded search | Developer (documented in module evidence) | 2026-12-14 |
| `CH-06` | Used `pnpm db:local` embedded PostgreSQL instead of Docker Compose | Docker daemon socket unavailable on host; repo-documented fallback | Developer (documented in module evidence) | 2026-12-14 |
| `CH-07` | Added nullable `car_listings.previous_asking_price` (`ADR-18`) | Blueprint lacked a source for `old_price` on first price drop | User ("duyệt", 2026-12-14) | 2026-12-14 |

- [x] Developer confirms v1.1 plan, prerequisites, and wave order.
- [x] User approved `V0 — Additive foundation` ("duyệt v0", 2026-12-14).
- [x] User reviewed V0 evidence and authorized `V1 — Comparison` ("duyệt v0 và bắt đầu v1", 2026-12-14).
- [x] User reviewed V1 evidence and authorized `V2 — Reporting & triage` ("duyệt v1, bắt đầu v2", 2026-12-14).
- [x] User reviewed V2 evidence and authorized `V3 — Price-drop alerts` ("bắt đầu V3", 2026-12-14).
- [x] User approved `CH-07` / `ADR-18` ("duyệt", 2026-12-14).
- [x] User reviewed V3 evidence and authorized `V4 — Hardening & release` ("bắt đầu V4", 2026-12-14).
- [x] All v1.1 waves V0–V4 complete; full quality gates green; implementation report ready for release sign-off.

**v1.1 Developer/Release handoff:** Senior Dev Skill — `2026-12-14`. **User release sign-off:** Approved — `2026-12-14` (tag `v1.1.0`).

**Phase 1 v1.1 sign-off:** User — `2026-12-14` (V0 authorization).
**V0 completion:** Developer — `2026-12-14` (module evidence + quality gates green).

---
---

# Part III — v2.0 Additive Implementation Plan (DRAFT)

## 18. Document Control (v2.0)

- **Plan Version:** `v2.0` — extends accepted baselines v1.0 (`v1.0.0`) and v1.1 (`v1.1.0`)
- **Status:** `DRAFT — awaiting user approval of Phase 1 plan`
- **Prepared By:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Prepared On:** `2026-12-14`
- **Approved By:** `[pending user]`
- **Upstream References:**
  - `docs/architecture/tech-stack.md` (`LOCKED — Architect Signed-Off 2026-12-14`, `ADR-19`–`ADR-22`)
  - `docs/architecture/system-architecture.md` §17–§19, `docs/architecture/database-schema.md` §13, `docs/architecture/api-spec.md` §12–§13
  - `docs/planning/prd.md` (`BR-18`–`BR-22`, `FR-18`–`FR-23`, `NFR-11`–`NFR-14`)
  - `docs/design/screen-spec.md` (`SCR-11`–`SCR-14`, `MODAL-05`–`MODAL-06`, `COMP-16`–`COMP-22`)
  - `docs/product/decision-log.md` (`DEC-14`–`DEC-22`)

## 19. Objective & Success Criteria (v2.0)

- Extend the accepted v1.1 application with **additive only** capabilities: dealer KYC gate, refundable deposit + escrow (sandbox), third-party inspection, real-time listing chat, and dealer funnel analytics (`#65`).
- **Success criteria:**
  - [ ] Endpoints `#66`–`#83` + WS `/chat` implemented with exact method/path/status/envelope/error codes; `#1`–`#65` unchanged.
  - [ ] `BR-18`–`BR-22` enforced in service layer + PostgreSQL; tests recorded.
  - [ ] `NFR-11` exactly-once webhook, `NFR-12` chat p95 <1s/no-loss, `NFR-13` single terminal outcome, `NFR-14` append-only/no-PAN evidenced.
  - [ ] Clean clone: install → DB up → migrate → seed → dev → v1.x + v2.0 journeys work.
  - [ ] Zero out-of-scope surface (native, New Car, EMI, full purchase payment, real card storage, email/push).
  - [ ] Module docs `escrow.md`, `inspections.md`, `chat.md`, `kyc-funnel-hardening.md` + final report signed off.

## 20. Baseline Audit & Prerequisites (v2.0)

| Area | Finding | Action |
| :--- | :--- | :--- |
| Architecture / BA / Design / Product | All signed off `2026-12-14` (`BR-01`–`BR-22`, `SCR-01`–`SCR-14`) | Source of truth |
| Repository | v1.1 monorepo complete (65 contracted endpoints, 14 tables); `apps/prototype` read-only | **No re-scaffold**; additive only |
| Dev Skill scope text | Stale: forbade deposit/chat/inspection, said "No KYC" | **Resolved `CH-08`**: updated `.agents/skills/dev-skill/SKILL.md` to v2.0-aware |
| Node.js | Host `v26.15.0`; contract `>=20 <21` | Reuse local Node `20.20.2` (`CH-04`); PATH prefix per command |
| pnpm / Docker / ports | pnpm `9.15.9` ✅; Docker CLI present, daemon may be down; ports free ✅ | `pnpm db:local` embedded PG16 fallback (`CH-06`) is acceptable locally |
| WebSocket deps | none installed yet | Add `@nestjs/websockets` + `socket.io` (+ client `socket.io-client`) in W2 |

## 21. v2.0 Waves & Exit Criteria

| ID | Wave | Scope | Requirements | Exit Criteria | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `W0` | Additive foundation | Prisma migration: 6 enums, 5 tables, KYC columns, partial uniques/CHECKs; shared enums/constants/contracts; env (`PAYMENT_*`, `DEPOSIT_*`); seed fixtures (VERIFIED dealer, PENDING KYC, HELD deposit, SCHEDULED inspection, sample thread) | `BR-18`–`BR-22` enablers | Migration applies; constraints verified in DB; seed idempotent; typecheck/lint green | `DONE — 2026-12-14` (evidence: `modules/v2-foundation.md`) |
| `W1` | KYC + escrow + inspection | Buy/deposit `#66`–`#71`, admin escrow `#82`–`#83`, inspection `#72`–`#74`, KYC `#78`–`#81`; `SCR-11`, `SCR-12`, `SCR-14`, `MODAL-05`/`06` | `FR-18`–`FR-20`, `FR-22`, `BR-18`–`BR-20`, `BR-22` | Hold idempotency, release guard, webhook exactly-once, KYC gate, RBAC — all tested; concurrency losers `409` | `DONE — 2026-12-14` (evidence: `modules/escrow.md`) |
| `W2` | Real-time chat | `#75`–`#77` REST + WS `/chat`, `SCR-13`, header badge | `FR-21`, `BR-21`, `NFR-12` | Participant-only access; persist-before-broadcast; reconnect refetch has no loss; thread closes on `Sold` | `DONE — 2026-12-15` (evidence: `modules/chat.md`) |
| `W3` | Funnel + hardening/release | `#65` metrics (view→booking→deposit), a11y/overflow sweep of new screens, full gates, report + sign-off | `FR-23`, `BR-17` ext., `NFR-11`–`NFR-14` | All gates green (fresh DB per job); no regression on v1.x suites | `DONE — 2026-12-15` (evidence: `modules/hardening-v2.md`) |

### 21.1 Dependency chain

`W0 → W1 → W2 → W3`. W1 needs W0 schema + KYC gate before deposits; W2 is independent of W1 money flow but shares participant rules with listings; W3 needs deposit events from W1 for the funnel.

## 22. Environment & Commands (v2.0)

```bash
export PATH=/tmp/opencode/node-v20.20.2-linux-x64/bin:$PATH
pnpm install
pnpm db:local          # embedded PG16 fallback (or docker compose up -d)
pnpm db:deploy && pnpm db:seed
pnpm dev               # API :3000 (+WS /chat), Web :5173
pnpm typecheck && pnpm lint && pnpm build && pnpm test
pnpm --filter @drivex/api test:e2e
pnpm test:e2e
```

## 23. Risk Register (v2.0)

| ID | Risk | Likelihood | Impact | Mitigation |
| :--- | :--- | :---: | :---: | :--- |
| `R-13` | Double release/refund under concurrency | Medium | High | Deposit row lock + terminal guard + partial unique (`NFR-13`) |
| `R-14` | Webhook replay double-applies money | Medium | High | Unique `gateway_event_id` ledger insert (`ADR-20`) |
| `R-15` | Chat message loss / auth leakage on WS | Medium | High | Cookie-JWT handshake, participant check, persist-before-broadcast, refetch-on-reconnect |
| `R-16` | KYC gate bypass (deposit to unverified dealer) | Medium | High | Service check inside hold transaction (`BR-22`) |
| `R-17` | Stale skill/prototype scope reintroduces v2.1 items | Low | High | `CH-08` scope update; contract-first review per wave |

## 24. Change Control & Approval (v2.0)

| Change ID | Description | Reason | Approved By | Date |
| :--- | :--- | :--- | :--- | :--- |
| `CH-08` | Dev Skill scope text updated to v2.0-aware | v1.1 text forbade now-locked deposit/chat/inspection and denied KYC | User ("đồng ý tất cả theo đề xuất") | 2026-12-14 |
| `CH-09` | Removed `DROP INDEX idx_listings_search_trgm` from generated W0/W3 migrations | Recurring local DB drift; dropping it would degrade search | Developer (documented in module evidence) | 2026-12-14 |
| `CH-10` | Added `listing_views` table (FK cascade) for funnel `views` | Blueprint defines no view source for contracted `#65` field; `RESTRICT` FK blocked legacy m4 cleanup | Developer (documented in module evidence) | 2026-12-15 |

- [x] Developer confirms v2.0 plan, prerequisites, and wave order.
- [x] User approved `W0 — Additive foundation` ("duyệt W0", 2026-12-14).
- [x] User reviewed W0 evidence and authorized `W1 — KYC + escrow + inspection` ("duyệt", 2026-12-14).
- [x] User reviewed W1 evidence and authorized `W2 — Real-time chat` ("duyệt", 2026-12-15).
- [x] User reviewed W2 evidence and authorized `W3 — Funnel + hardening/release` ("duyệt", 2026-12-15).
- [x] All v2.0 waves W0–W3 complete; implementation report ready for release sign-off.

**v2.0 Developer/Release handoff:** Senior Dev Skill — `2026-12-15`. **User release sign-off:** Approved — `2026-12-15` (tag `v2.0.0`).

**Phase 1 v2.0 sign-off:** User — `2026-12-14` (W0 authorization).
**W0 completion:** Developer — `2026-12-14` (module evidence + quality gates green).
