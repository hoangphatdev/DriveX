# CI Pipeline Design: DriveX

## 1. Document Control

- **Pipeline Provider:** GitHub Actions
- **Workflow File(s):** `.github/workflows/ci.yml`
- **Target Commit:** `831ae4a` + Phase 4 working-tree changes
- **Status:** `IMPLEMENTED — verified by hosted CI run #9 (all 4 jobs green, 2026-12-12)`
- **Owner:** DevOps (pipeline mechanics) · QA Skill (gate definitions)

---

## 2. Triggers & Protection

| Trigger | Branches/Paths | Runs | Blocks Merge? |
| :--- | :--- | :--- | :--- |
| `push` | `main` | all jobs | Post-merge signal |
| `pull_request` | all | all jobs | **Required checks: `quality`, `api-e2e`, `browser-e2e`, `docker-deploy-drill`** |
| `workflow_dispatch` | manual | all jobs | Release drills |

- Concurrency: cancel superseded PR runs (`cancel-in-progress` on PRs only).
- Timeouts: quality `20m`, api-e2e `20m`, browser-e2e `30m`, docker-deploy-drill `30m`.

---

## 3. Job Graph

| Job | Purpose | Needs | Services | Key Steps |
| :--- | :--- | :--- | :--- | :--- |
| `quality` | Static + unit gates | — | — | checkout → pnpm 9.15.9 → Node 20 → install `--frozen-lockfile` → typecheck → lint → build → unit tests |
| `api-e2e` | Real-DB contract/RBAC/concurrency suites | `quality` | PostgreSQL 16 (`postgres:16-alpine`, healthcheck) | install → `db:deploy` → `db:seed` → API e2e (34 tests) |
| `browser-e2e` | Playwright journeys incl. booking/admin/mobile | `quality` | PostgreSQL 16 | install → migrate+seed → install Chromium (`--with-deps`) → Playwright (webServer boots dev servers; global setup waits for API+web health) |
| `docker-deploy-drill` | Production image + compose smoke drill | `quality`, `api-e2e`, `browser-e2e` | Compose-managed PostgreSQL 16 | `compose config` → `up --build` → in-container migrate+seed → health/bootstrap/page smoke via nginx proxy → teardown |

All jobs run on `ubuntu-latest`. Playwright traces/reports upload as artifacts on failure.

---

## 4. Gate-to-Job Mapping (QA-owned definitions)

| Gate | Command | Job | Failure Effect |
| :--- | :--- | :--- | :--- |
| Type safety | `pnpm typecheck` | `quality` | Pipeline FAIL |
| Lint | `pnpm lint` | `quality` | Pipeline FAIL |
| Build | `pnpm build` | `quality` | Pipeline FAIL |
| Unit/component | `pnpm test` | `quality` | Pipeline FAIL |
| API e2e | `pnpm --filter @drivex/api test:e2e` (ephemeral PG) | `api-e2e` | Pipeline FAIL |
| Browser e2e | `pnpm test:e2e` | `browser-e2e` | Pipeline FAIL |
| Performance | 10k `EXPLAIN`/p95 record | release-tag manual | Release blocked (not per-push) |

---

## 5. Environment & Secrets in CI

- Ephemeral CI-only values: workflow-level `env` provides a throwaway `DATABASE_URL` pointing at the job's PostgreSQL service and clearly non-production JWT secrets (`ci-only-...`). They exist only for the ephemeral test database and are never used elsewhere.
- `AUTH_RATE_LIMIT` is set to `1000` at workflow level (Playwright performs many logins from one IP), mirroring `test/setup-e2e.ts` and `playwright.config.ts`. Production defaults are untouched.
- No repository secrets are required for the current pipeline.

---

## 6. Caching & Determinism

| Cache | Key | Notes |
| :--- | :--- | :--- |
| pnpm store | `pnpm/action-setup` + `setup-node` cache on lockfile hash | `--frozen-lockfile` always |
| Playwright browsers | Playwright version | Installed per run with `--with-deps chromium` for OS libraries |

---

## 7. Execution Log

| Date | Commit | Trigger | Jobs Run | Result | Evidence / Link |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2026-12-11` | Phase 3/4 tree | local equivalents | typecheck, lint, build, unit, API e2e, Playwright, perf | PASS (local) | `docs/quality/*` |
| `2026-12-12` | `831ae4a` + Phase 4 tree | workflow added | hosted GitHub run | **NOT RUN** (no push from this environment) | First push/PR will execute `ci.yml` |
| `2026-12-12` | `1ac4dbb` (pushed) | `push` to `main` | GitHub Actions run #1 queued at first check | `QUEUED` at check time | `https://github.com/hoangphatdev/DriveX/actions/runs/48832127066` |
| `2026-12-12` | clean clone of `1ac4dbb` | local clean-clone verification | install → **prisma generate** → build → unit → API e2e | PASS after fix (initial build failed without generated Prisma Client — generate step added to all jobs + `prisma:generate` script) | `/tmp/opencode/drivex-clean` (local only) |
| `2026-12-12` | `1ac4dbb` / `cb7910e` | `push` runs #1–#2 | hosted CI | **FAIL at `actions/checkout@v4`** — annotations: `couldn't find remote ref <event-sha>` (git exit 128) on both runs; subsequent jobs skipped | [run #1](https://github.com/hoangphatdev/DriveX/actions/runs/48832127066), [run #2](https://github.com/hoangphatdev/DriveX/actions/runs/48832516869) |
| `2026-12-12` | `815f64b` | `push` run #3 | hosted CI | **FAIL at checkout again** — new annotation: `mismatched algorithms: client sha1; server sha256`. This repository uses SHA-256 object format (`.git/config: extensions.objectformat=sha256`), which `actions/checkout@v4` cannot negotiate | [run #3](https://github.com/hoangphatdev/DriveX/actions/runs/48833354069) |
| `2026-12-12` | `9887675` | `push` run #4 | hosted CI | **FAIL at checkout again** — same `mismatched algorithms: client sha1; server sha256` annotation despite checkout v5 (its `git init` still creates a SHA-1 repo) | [run #4](https://github.com/hoangphatdev/DriveX/actions/runs/48833722606) |
| `2026-12-12` | `451eefe` | `push` run #5 | hosted CI | **Partial pass**: checkout (SHA-256) fixed — Quality job **SUCCESS** (all steps), Browser E2E job **SUCCESS**; API E2E job FAIL (`ts-jest`: `Cannot find module '@drivex/shared'` — shared `dist/` not built in that job on a clean runner) | [run #5](https://github.com/hoangphatdev/DriveX/actions/runs/48834031074) |
| `2026-12-12` | `d84b957` | `push` run #6 | hosted CI | **SUCCESS — all 3 jobs green** (Quality, API E2E, Browser E2E) | [run #6](https://github.com/hoangphatdev/DriveX/actions/runs/48834665644) |
| `2026-12-12` | `107c6f9` | `push` run #7 | hosted CI | Quality/API/Playwright jobs **SUCCESS**; Docker drill FAIL at image build: `Cannot read file '/app/tsconfig.base.json'` (both Dockerfiles omitted the root tsconfig that every package extends) | [run #7](https://github.com/hoangphatdev/DriveX/actions/runs/48835418675) |
| `2026-12-12` | `90e96bd` | `push` run #8 | hosted CI | Quality/API/Browser **SUCCESS**; Docker drill got further — images built and stack started — then FAIL at migrate step: `sh: pnpm: not found` (runner image had no pnpm) | [run #8](https://github.com/hoangphatdev/DriveX/actions/runs/48836338643) |
| `2026-12-12` | `0baebf3` | `push` run #9 | hosted CI | **SUCCESS — all 4 jobs green**, including Docker Deploy Drill (images built, compose stack booted, in-container migrate+seed, smoke via nginx proxy) | [run #9](https://github.com/hoangphatdev/DriveX/actions/runs/48837536368) |

Local equivalents already executed green: typecheck, lint, build, unit (16), API e2e (34), Playwright (15, cold start), 10k perf. The hosted run additionally proves fresh-checkout install, service-container PostgreSQL, and browser installation.

---

## 8. Known Gaps

| ID | Gap | Owner | Target |
| :--- | :--- | :--- | :--- |
| `CI-01` | Canonical `docker compose up` smoke not yet in pipeline (no daemon on audit host) | DevOps | Phase 4 drill |
| `CI-02` | Production Dockerfiles + `docker-compose.prod.yml` added; image builds NOT RUN yet (no Docker daemon on audit host) | DevOps | Add docker-build job / drill on a Docker-capable host |
| `CI-03` | Performance record is a release-tag manual gate, not automated | DevOps/QA | DevOps Phase 4 |
