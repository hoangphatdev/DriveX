# Infrastructure Baseline: DriveX v1.0

## 1. Document Control

- **Mode:** `INFRA_AUDIT` (+ `CI_IMPLEMENTATION` pilot, same run)
- **Target Commit:** `831ae4a` (accepted v1.0 `1c96dc5` + QA Skill + QA Phase 1–3) plus uncommitted Phase 4 working-tree changes (seller/admin UI completion, release-gate docs, version bump to `1.0.0`)
- **Audit Date:** `2026-12-12`
- **Environment Audited:** Local host (embedded PostgreSQL 16 running; Docker client present, daemon unavailable)
- **Status:** `APPROVED BY IMPLICIT CONTINUATION — user: "làm công việc tiếp theo" (2026-12-12)`
- **Upstream References:** `docs/architecture/tech-stack.md`, `docs/implementation/engineering-standards.md` §13/§15, `docs/quality/release-gate.md` (CONDITIONAL PASS, waiver `W-001`)

---

## 2. Toolchain Inventory

| Tool | Required | Observed | Source / Pin |
| :--- | :--- | :--- | :--- |
| Node.js | `20 LTS` (`>=20 <21`) | `v20.20.2` | `package.json#engines`, `ENV-01` |
| pnpm | `9.15.9` | `9.15.9` | `package.json#packageManager` |
| PostgreSQL | `16` | Embedded PG 16 on `5432` (migrations up to date) | `docker-compose.yml` (canonical), `CH-01` fallback |
| Docker / Compose | Canonical local path | Client `29.10.1`; **daemon unavailable** (`/var/run/docker.sock` missing); **Compose plugin unavailable** (`docker: unknown command: docker compose`) | `docker-compose.yml` exists but **NOT RUN** here |
| Playwright browsers | Chromium | Installed; cold-start run passes (global setup waits for web + API health) | `playwright.config.ts`, `e2e/global-setup.ts` |

---

## 3. Repository & Runtime Inventory

| Item | Path / Command | State |
| :--- | :--- | :--- |
| Workspace | `pnpm-workspace.yaml`, single root lockfile | Present; packages `@drivex/api`, `@drivex/web`, `@drivex/shared` at `1.0.0` |
| API | `pnpm --filter @drivex/api build` → `node dist/main.js`, port `3000`, prefix `/api/v1` | Builds PASS |
| Web | `pnpm --filter @drivex/web build` (Vite static) / dev server `5173` with `/api` + `/uploads` proxy | Builds PASS |
| Database service | `docker-compose.yml` — `postgres:16-alpine`, healthcheck `pg_isready`, volume `drivex_pgdata` | File correct; execution **NOT RUN** (no daemon/compose plugin on this host) |
| Local PG fallback | `scripts/dev-db.mjs` (`pnpm db:local`, embedded PG, `.data/postgres`) | In use locally; **dev-only** (`CH-01`) |
| Migrations | 2 committed migrations (`init`, `constraints` incl. `pg_trgm`/`unaccent`/partial indexes); `pnpm db:deploy` | `Database schema is up to date!` |
| Seed | `apps/api/prisma/seed.ts` (idempotent; `SEED_DEMO` gating) | Counts verified: 5 users, 13 listings, 63 provinces, 8 makes |
| Media storage | `LocalDiskStorage` via `UPLOAD_DIR` (`ADR-05`) | Dev/demo only; production needs persistent/object storage |
| Health check | `GET /api/v1/health` (`SELECT 1`) | PASS locally |
| CI workflows | — | **Absent before this run → added `.github/workflows/ci.yml`** |
| Dockerfiles | — | **Absent** (deferred; CI currently builds with pnpm on the runner) |

Root scripts available: `dev`, `build`, `typecheck`, `lint`, `test`, `test:e2e`, `db:up`, `db:down`, `db:local`, `db:migrate` (dev), `db:deploy`, `db:seed`.

---

## 4. Environment & Secret Inventory (names only)

| Variable | Required By | Environments | Secret? | Rotation | Source of Truth |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DATABASE_URL` | API, Prisma CLI | local/CI/staging/prod | Yes | Provider-managed | Secret store / CI env (ephemeral in CI) |
| `JWT_ACCESS_SECRET` | API boot (fails fast if missing) | all | Yes | Planned rotation w/ re-login window | Secret store |
| `JWT_REFRESH_SECRET` | Auth module | all | Yes | With access secret | Secret store |
| `COOKIE_SECURE` / `COOKIE_DOMAIN` / `CSRF_ENABLED` | Cookie topology (`ADR-13`) | staging/prod | No | — | Environment matrix |
| `CORS_ORIGIN` | API CORS allowlist | all | No | — | Environment matrix |
| `UPLOAD_DIR` / `PUBLIC_UPLOAD_BASE_URL` | Media (`ADR-05`) | all | No | — | Environment matrix |
| `AUTH_RATE_LIMIT` | Auth throttle (default `10/min`) | CI/e2e override `1000` | No | — | Harness only; prod keeps default |
| `SEED_DEMO`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Seed only | dev/CI only | Yes (password) | Rotate per release | Secret store; never commit values |

`.env.example` contains placeholders only; real `.env` files are gitignored (root `.env` for runtime, `apps/api/.env` for Prisma CLI — `ENV-03`).

---

## 5. Verified Commands (this audit)

| Command | Result | Evidence |
| :--- | :--- | :--- |
| `git rev-parse HEAD` | `831ae4a` (+ Phase 4 working tree) | This audit |
| `node --version && pnpm --version` | `v20.20.2` / `9.15.9` | This audit |
| `docker compose version` | **FAIL — plugin unavailable** | `docker: unknown command: docker compose` |
| `docker info` | **NOT RUN — daemon unavailable** | `/var/run/docker.sock` missing |
| `pnpm exec prisma migrate status` (apps/api) | PASS — schema up to date (2 migrations) | This audit |
| `pnpm typecheck && pnpm lint && pnpm build && pnpm test` | PASS | QA Phase 3/4 runs (2026-12-11) |
| `pnpm --filter @drivex/api test:e2e` | PASS — 34/34 | QA Phase 3/4 runs |
| `pnpm test:e2e` | PASS — 15/15 cold start | QA Phase 4 run |
| 10k perf (`EXPLAIN ANALYZE`) | PASS (local) | `docs/quality/performance-report.md` |

---

## 6. Gaps & Remediation Plan

| ID | Gap | Risk | Remediation | Owner | Target |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `INF-01` | No CI workflow existed | Gates depend on developer machines; regressions merge unnoticed | **Added `.github/workflows/ci.yml`** (quality + api-e2e + browser-e2e jobs, PG16 service) | DevOps | This run |
| `INF-02` | Canonical Docker path unverified (no daemon/plugin here) | Compose drift undetected | First GitHub-hosted CI run + `docker compose config/up` smoke in DevOps Phase 4 drill | DevOps | Next hosted run |
| `INF-03` | Production Dockerfiles added (`apps/api/Dockerfile`, `apps/web/Dockerfile` + nginx same-origin proxy, `docker-compose.prod.yml`) but **image builds NOT RUN** (no Docker daemon on audit host) | First build may surface layer/runtime issues | Build images in CI (docker build job) and run the Phase 4 deploy drill | DevOps | Next DevOps iteration |
| `INF-04` | Media on local disk (`ADR-05`) | Files lost on ephemeral redeploy | Persistent disk (single-instance) or `StorageService` object-storage adapter | DevOps/Dev | Before multi-instance prod |
| `INF-05` | No backup/restore drill recorded | Unproven recovery | Execute `backup-restore.md` drill against staging | DevOps | Phase 4 drill |
| `INF-06` | Responsive sweep executed (`DEF-006` closed): `e2e/responsive.spec.ts` verifies no horizontal overflow at `375×812` across Marketplace, Detail, Auth, Buyer, Seller (incl. appointments tab), and Admin screens, plus labelled controls/images. Full WCAG audit remains a future hardening item | Mobile UX defects escape | Keep responsive spec in CI browser job; schedule dedicated a11y audit before public production launch | QA | v1.1 hardening |
| `INF-07` | `apps/prototype/node_modules` (6,156 files) and `dist` were tracked in git | Bloated checkout (21 MB pack); contributed to hosted checkout failures (`couldn't find remote ref <sha>`) | `git rm --cached` for both paths (already gitignored); checkout `fetch-depth: 0` | DevOps | Fixed `2026-12-12` (this commit) |

---

## 7. Approval

**DevOps:** Senior DevOps Engineer — `2026-12-12`  
**User Approval:** Implicit continuation requested (`làm công việc tiếp theo`, 2026-12-12); production deployment still requires explicit approval per release.

---

## 8. Container Image Budget (`NFR-10`, v1.1 hardening)

| Service | Budget | Rationale |
| :--- | :--- | :--- |
| `api` (NestJS + Prisma) | ≤ **600 MiB** | Node 20 base + prod deps + generated Prisma client |
| `web` (nginx static SPA) | ≤ **150 MiB** | nginx alpine + built static assets |

- Enforced in `.github/workflows/ci.yml` → `docker-deploy-drill` after `docker compose ... up --build`, using `docker compose images -q` + `docker image inspect --format '{{.Size}}'`.
- The local audit host has no Docker daemon, so the check is **CI-enforced**; a green hosted Docker drill is the release evidence (run #9 baseline was green before the budget step).
- Web initial JS bundle budget: ≤ **500 kB** per chunk — achieved in v1.1 V4 by `manualChunks` in `apps/web/vite.config.ts` (largest chunk 312.26 kB, gzip 99.44 kB).
- `INF-03` is considered closed once a hosted run passes the budget step; until then this section is the documented contract, not local proof.
