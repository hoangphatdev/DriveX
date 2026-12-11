# Environment Matrix: DriveX

## 1. Document Control

- **Status:** `DRAFT | APPROVED`
- **Owner:** DevOps
- **Last Reviewed:** `[YYYY-MM-DD]`
- **Topology References:** `ADR-05` (storage), `ADR-13` (cookies/CSRF), `engineering-standards.md` §13/§15

---

## 2. Environment Overview

| Environment | Purpose | Database | Media | Seed/Demo | Promotion Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Local dev | Daily development | Docker Compose PG16 (canonical) or embedded fallback (`CH-01`, dev only) | Local disk `UPLOAD_DIR` | Demo accounts allowed | n/a |
| CI | Gate execution | Ephemeral PG16 service per run | Ephemeral disk | Seed for suites only | n/a |
| Staging | Release drill / smoke | Managed or compose PG16 with real migrations | Persistent disk or object storage | No demo passwords | QA-verified commits only |
| Production | Live users | Managed PG16, backup + PITR/snapshots | Object storage via `StorageService` (or persistent disk, single-instance only) | **Demo seed disabled**; admin via secret-managed bootstrap | Explicit user approval per release |

---

## 3. Variable Matrix

| Variable | Local | CI | Staging | Production | Secret? | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | `development` | `test` | `staging` | `production` | No | Drives cookie `Secure` behavior |
| `DATABASE_URL` | localhost compose/embedded | service container | managed PG | managed PG + pooler | **Yes** | Prisma CLI reads `apps/api/.env` locally (`ENV-03`); CI/prod inject via env |
| `JWT_ACCESS_SECRET` | placeholder in `.env.example` | ephemeral CI value | secret store | secret store, rotated | **Yes** | API fails fast if missing |
| `JWT_REFRESH_SECRET` | placeholder | ephemeral CI value | secret store | secret store, rotated | **Yes** | Refresh tokens hashed in DB |
| `ACCESS_TOKEN_TTL` / `REFRESH_TOKEN_TTL` | `15m` / `7d` | defaults | defaults | defaults | No | Locked product/security values |
| `COOKIE_SECURE` | `false` (http localhost) | `false` | `true` | `true` | No | With `SameSite=Lax` on shared parent domain |
| `COOKIE_DOMAIN` | empty | empty | `.example.com` if applicable | parent domain | No | `ADR-13` |
| `CSRF_ENABLED` | `false` (same-site dev) | `false` | per topology | `true` only in cross-site mode | No | Cross-site requires double-submit (`ADR-13`) |
| `CORS_ORIGIN` | `http://localhost:5173` | n/a (proxy) | staging origin | production origin(s) | No | Explicit allowlist; never `*` with credentials |
| `UPLOAD_DIR` | `./uploads` | ephemeral | persistent/object | object storage | No | `ADR-05` |
| `PUBLIC_UPLOAD_BASE_URL` | `/uploads` | `/uploads` | CDN/object origin | CDN/object origin | No | URLs derived from `storage_key` |
| `AUTH_RATE_LIMIT` | default `10` | `1000` (harness only) | default | default | No | Playwright/API e2e raise it locally; prod keeps lock |
| `SEED_DEMO` | `true` (dev) | `true` (suites) | `false` | `false` | No | Demo passwords are dev-only |
| `SEED_ADMIN_EMAIL/PASSWORD` | demo defaults | CI values | secret-managed | secret-managed | **Yes** | Never commit real values |
| `TZ` | `Asia/Ho_Chi_Minh` | UTC host + app TZ | `Asia/Ho_Chi_Minh` | `Asia/Ho_Chi_Minh` | No | Booking slots computed at `+07:00` in service code |

---

## 4. Topology Rules

- **Cookies/CORS (`ADR-13`):** Web and API share a parent domain in staging/production (`SameSite=Lax`, `Secure`). Cross-site deployments require `SameSite=None; Secure` **and** CSRF double-submit — enabling one without the other is a release blocker.
- **Media (`ADR-05`):** Local disk is single-instance only. Multi-instance production must swap `StorageService` to object storage or attach durable shared storage; `/uploads` on ephemeral disks loses files on redeploy.
- **Ports:** API `3000`, web `5173` (dev), PostgreSQL `5432`. Production terminates TLS at the platform edge; containers bind the app ports internally.

---

## 5. Secret Handling

- Inventory by **name only** in this document; values live in the platform secret store / CI secrets.
- Rotation: JWT secrets rotate with a planned re-login window (existing access tokens invalidate; refresh families should be revoked on rotation day). DB credentials rotate with the managed provider workflow.
- Leaked secret ⇒ treat as incident (see `incident-response-template.md`): revoke, rotate, audit logs, then post-mortem.

---

## 6. Validation Checklist

- [ ] API boots with production env and fails fast when `JWT_ACCESS_SECRET` is absent.
- [ ] `GET /api/v1/health` returns `200 {status: ok, database: up}`.
- [ ] Login sets `HttpOnly` cookies with correct `Secure`/`SameSite` for the topology.
- [ ] CORS rejects non-allowlisted origins with credentials.
- [ ] Seed creates no demo accounts when `SEED_DEMO=false`.
- [ ] Uploaded image is retrievable after an API restart (persistent/object storage proof).
