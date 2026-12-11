# Implementation Plan: DriveX MVP

## 1. Document Control

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Plan Version:** `v1.0`
- **Status:** `DRAFT | APPROVED | SUPERSEDED`
- **Prepared By:** Full-Stack Developer / Tech Lead
- **Approved By:** `[Name / Role]`
- **Approved On:** `[YYYY-MM-DD]`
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

### 2.2. Success Criteria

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
| Architecture docs | `[Present / Missing]` | `[Verify signed-off / STOP]` |
| `apps/prototype` | `[Present]` | Treat as read-only reference |
| `apps/api` | `[Missing / Present]` | `[Scaffold]` |
| `apps/web` | `[Missing / Present]` | `[Scaffold]` |
| `packages/shared` | `[Missing / Present]` | `[Scaffold]` |
| Root workspace | `[Missing / Present]` | `[Create pnpm workspace]` |
| Local PostgreSQL | `[Available / Missing]` | `[Docker Compose / existing instance]` |

### 3.2. Toolchain Prerequisites

| Tool | Required Version | Verified | Notes |
| :--- | :--- | :---: | :--- |
| Node.js | `20 LTS` | `[ ]` | |
| pnpm | `9.x` | `[ ]` | `ADR-06` |
| Docker | Current | `[ ]` | PostgreSQL 16 |
| PostgreSQL | `16.x` | `[ ]` | `pg_trgm`, `unaccent` enabled |
| Browser | Current Chromium | `[ ]` | Playwright |
| Ports | `3000`, `5173`, `5432` | `[ ]` | Resolve conflicts before start |

### 3.3. Blockers & Decisions Needed

| ID | Blocker / Decision | Impact | Owner | Status |
| :--- | :--- | :--- | :--- | :--- |
| `D-01` | `[e.g., Docker unavailable]` | `[Local DB approach]` | `[User]` | `[Open]` |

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
| `M0` | Foundation & walking skeleton | Workspace, Docker, Prisma schema/migrations/seed, shared package, NestJS common pipeline, React shell, health + `GET /catalog/bootstrap` | `NFR-03`, `NFR-05` | Clean install; migration + seed succeed; API health OK; web loads real catalog data; smoke test green | `[ ]` |
| `M1` | Identity & catalog | Auth, refresh rotation, profile, seller storefront, public catalog | `FR-01`–`FR-03`, `BR-09` | Auth/RBAC/profile tests pass; `SCR-04`, `SCR-03` work | `[ ]` |
| `M2` | Inventory & media | Media upload/validation, seller listing create/edit/submit, lifecycle | `FR-04`, `FR-05`, `BR-02`–`BR-04`, `NFR-05` | Listing validation, critical-edit re-approval, quota tests pass; `SCR-06`, `SCR-07` work | `[ ]` |
| `M3` | Discovery & estimator | Public search, detail, on-road cost, wishlist | `FR-06`–`FR-08`, `BR-01`, `BR-06`, `BR-11`, `BR-12`, `NFR-01` | Search excludes private statuses; estimator formula/fallback tests pass; `SCR-01`, `SCR-02`, wishlist work | `[ ]` |
| `M4` | Transactions & admin | Buyer/seller appointments, admin moderation, master data/fees | `FR-09`–`FR-12`, `BR-05`, `BR-07`, `BR-08`, `BR-10`, `NFR-04` | Booking guard + cascade + reason tests pass; `SCR-05`, `SCR-06`, `SCR-08`, `SCR-09`, modals work | `[ ]` |
| `M5` | Hardening & release | RBAC matrix, concurrency, performance, responsive/a11y, E2E, report | `NFR-01`–`NFR-06` | Full quality gates green; 10k perf evidence; E2E critical paths; report signed off | `[ ]` |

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
docker compose up -d
pnpm --filter api prisma migrate dev
pnpm --filter api prisma db seed
pnpm dev
pnpm build
pnpm lint
pnpm test
```

- API: `http://localhost:3000` (base path `/api/v1`).
- Web: `http://localhost:5173`.
- PostgreSQL: `localhost:5432` (`drivex` / `drivex` locally only).
- Secrets belong in `.env` (never committed); `.env.example` contains placeholders only.

---

## 8. Risk Register

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `R-01` | Contract drift between web and api | Medium | High | `packages/shared` + contract tests + review every endpoint against `api-spec.md` | Dev |
| `R-02` | Booking/quota race conditions | Medium | High | Partial unique index + row locks + parallel tests (`BR-03`, `BR-07`) | Dev |
| `R-03` | Sale cascade leaves orphan appointments | Low | High | Single interactive transaction + `FOR UPDATE` + integration test (`BR-08`) | Dev |
| `R-04` | Cookie/CORS failure across hosts | Medium | High | Local Vite proxy; production sibling subdomains or CSRF mode (`ADR-13`) | Dev |
| `R-05` | Raw partial indexes lost by `db push` | Low | High | Versioned SQL migration; `prisma migrate deploy`; document prohibition | Dev |
| `R-06` | Search exceeds 500 ms | Medium | Medium | Partial composite indexes + trigram; 10k seed + `EXPLAIN ANALYZE` | Dev |
| `R-07` | Scope creep from prototype/design copy | Medium | High | Apply locked conflict table in the Dev Skill; stop and request approval | Dev |

---

## 9. Assumptions & Change Control

- Architecture documents are signed off and treated as the source of truth.
- Any API/schema/BR change requires an approved change note (ADR or architecture amendment) before code changes.
- The prototype is a reference, not production code; `BRD`/architecture wins on conflicts.
- No new dependency may introduce an out-of-scope capability.

| Change ID | Description | Reason | Approved By | Date |
| :--- | :--- | :--- | :--- | :--- |
| `CH-01` | `[None yet]` | | | |

---

## 10. Approval

- [ ] Developer confirms the plan, prerequisites, and milestone order.
- [ ] User approves the plan and authorizes Phase 2 scaffolding.

**Sign-off:** `[Name]` — `[Date]`
