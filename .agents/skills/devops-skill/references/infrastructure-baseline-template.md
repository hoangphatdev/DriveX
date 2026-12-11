# Infrastructure Baseline: DriveX `[Version / Commit]`

## 1. Document Control

- **Mode:** `INFRA_AUDIT`
- **Target Commit:** `[SHA]`
- **Audit Date:** `[YYYY-MM-DD]`
- **Environment Audited:** `[local host / CI / staging]`
- **Status:** `DRAFT | APPROVED`
- **Upstream References:** `docs/architecture/tech-stack.md`, `docs/implementation/engineering-standards.md`, `docs/quality/release-gate.md`

---

## 2. Toolchain Inventory

| Tool | Required | Observed | Source / Pin |
| :--- | :--- | :--- | :--- |
| Node.js | `20 LTS` (`>=20 <21`) | `[ ]` | `package.json#engines` |
| pnpm | `9.15.9` | `[ ]` | `package.json#packageManager` |
| PostgreSQL | `16` | `[ ]` | `docker-compose.yml` |
| Docker / Compose | `[required for canonical path]` | `[PASS/FAIL/NOT RUN + output]` | `[ ]` |
| Playwright browsers | Chromium via `playwright install` | `[ ]` | `playwright.config.ts` |

---

## 3. Repository & Runtime Inventory

| Item | Path / Command | State |
| :--- | :--- | :--- |
| Workspace | `pnpm-workspace.yaml`, root lockfile | `[ ]` |
| API build/start | `pnpm --filter @drivex/api build`, `node dist/main.js` | `[ ]` |
| Web build/serve | `pnpm --filter @drivex/web build` + static/Vite | `[ ]` |
| Database service | `docker-compose.yml` (`postgres:16-alpine`, healthcheck) | `[ ]` |
| Local PG fallback | `scripts/dev-db.mjs` (`pnpm db:local`, CH-01) | `[dev only]` |
| Migrations | `apps/api/prisma/migrations/*`, `pnpm db:deploy` | `[status output]` |
| Seed | `apps/api/prisma/seed.ts`, demo gating env | `[ ]` |
| Media storage | `UPLOAD_DIR` local disk (`ADR-05`) | `[dev/demo constraint]` |
| Health check | `GET /api/v1/health` | `[observed response]` |
| CI workflows | `.github/workflows/*` | `[present/absent]` |
| Dockerfiles | `**/Dockerfile*` | `[present/absent]` |

---

## 4. Environment & Secret Inventory (names only)

| Variable | Required By | Environments | Secret? | Rotation | Source of Truth |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DATABASE_URL` | API, Prisma CLI | `[dev/CI/staging/prod]` | Yes | `[policy]` | `[secret store]` |
| `JWT_ACCESS_SECRET` | API boot (fails fast if missing) | `[ ]` | Yes | `[policy]` | `[ ]` |
| `JWT_REFRESH_SECRET` | Auth module | `[ ]` | Yes | `[policy]` | `[ ]` |
| `COOKIE_SECURE` / `COOKIE_DOMAIN` | Auth cookies (`ADR-13`) | `[ ]` | No | — | `[ ]` |
| `CORS_ORIGIN` | API CORS allowlist | `[ ]` | No | — | `[ ]` |
| `SEED_DEMO` / `SEED_ADMIN_*` | Seed only | `[dev only]` | Yes (admin password) | `[policy]` | `[ ]` |

> Never record secret values in this document.

---

## 5. Verified Commands (this audit)

| Command | Result | Evidence |
| :--- | :--- | :--- |
| `git rev-parse HEAD` | `[SHA]` | `[ ]` |
| `docker compose up -d` | `[PASS/FAIL/NOT RUN]` | `[ ]` |
| `pnpm db:deploy` | `[ ]` | `[ ]` |
| `pnpm db:seed` | `[ ]` | `[counts]` |
| `curl /api/v1/health` | `[ ]` | `[response]` |
| `pnpm typecheck && pnpm lint && pnpm build && pnpm test` | `[ ]` | `[ ]` |

---

## 6. Gaps & Remediation Plan

| ID | Gap | Risk | Remediation | Owner | Target |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `INF-01` | `[e.g., no CI workflow]` | `[impact]` | `[action]` | `[DevOps/Dev]` | `[date/wave]` |
| `INF-02` | `[canonical Docker path unverified]` | `[impact]` | `[action]` | `[DevOps]` | `[date/wave]` |

---

## 7. Approval

**DevOps:** `[Name]` — `[Date]`  
**User Approval:** `[pending]`
