# CI Pipeline Design: DriveX

## 1. Document Control

- **Pipeline Provider:** `[GitHub Actions / other]`
- **Workflow File(s):** `[.github/workflows/ci.yml]`
- **Target Commit:** `[SHA]`
- **Status:** `DRAFT | APPROVED | IMPLEMENTED | VERIFIED`
- **Owner:** DevOps (pipeline mechanics) · QA Skill (gate definitions)

---

## 2. Triggers & Protection

| Trigger | Branches/Paths | Runs | Blocks Merge? |
| :--- | :--- | :--- | :--- |
| `push` | `[main]` | `[jobs]` | `[post-merge gate]` |
| `pull_request` | `[all]` | `[jobs]` | `[required checks]` |
| `workflow_dispatch` | manual | `[release drills]` | `n/a` |

- Required status checks: `[list]`
- Concurrency policy: `[cancel superseded PR runs]`
- Default timeouts: `[per job]`

---

## 3. Job Graph

| Job | Purpose | Needs | Services | Key Steps |
| :--- | :--- | :--- | :--- | :--- |
| `quality` | Static + unit gates | — | — | install (`--frozen-lockfile`) → typecheck → lint → build → unit tests |
| `api-e2e` | Real-DB contract/RBAC/concurrency suites | `quality` | PostgreSQL 16 | migrate deploy → seed → API e2e |
| `browser-e2e` | Playwright journeys | `quality` (+ DB) | PostgreSQL 16 | migrate+seed → install Chromium → Playwright (webServer boots API/web; global setup waits for health) |
| `release-gate` (manual/tag) | Perf record + artifact promotion | all above | — | 10k `EXPLAIN` record, image/artifact build, smoke |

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
| Performance | 10k `EXPLAIN`/p95 record | `release-gate` | Release blocked (not per-push) |

---

## 5. Environment & Secrets in CI

- Ephemeral CI-only values for `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` are generated per run or stored as CI secrets; they never reach production.
- `AUTH_RATE_LIMIT` may be raised for the Playwright process only (many logins from one IP), mirroring `test/setup-e2e.ts`. Production defaults are unchanged.
- Playwright artifacts (`test-results/`, traces) upload on failure; HTML reports are built artifacts, never committed.

---

## 6. Caching & Determinism

| Cache | Key | Notes |
| :--- | :--- | :--- |
| pnpm store | lockfile hash | `--frozen-lockfile` always |
| Playwright browsers | Playwright version | Install with `--with-deps chromium` where the runner supports it |
| Build outputs | — | Not cached across jobs; artifacts uploaded explicitly |

---

## 7. Execution Log

| Date | Commit | Trigger | Jobs Run | Result | Evidence / Link |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `[ ]` | `[SHA]` | `[push/PR/manual]` | `[ ]` | `[PASS/FAIL/NOT RUN]` | `[run URL or local log]` |

---

## 8. Known Gaps

| ID | Gap | Owner | Target |
| :--- | :--- | :--- | :--- |
| `CI-01` | `[e.g., canonical Docker build not in pipeline]` | `[DevOps]` | `[date]` |
