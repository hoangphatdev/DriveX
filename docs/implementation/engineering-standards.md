# Engineering Standards: DriveX

## 1. Purpose & Scope

These standards define how DriveX source code is structured, written, reviewed, and verified. They are binding for `apps/api`, `apps/web`, `packages/shared`, and all infrastructure files. When this document conflicts with `docs/architecture/`, the architecture contract wins; raise a change request instead of silently diverging.

- **Stack:** Node.js 20 LTS, pnpm 9 workspace, NestJS 11, PostgreSQL 16, Prisma 6, React 19, Vite 7, TypeScript 5, Tailwind CSS 4.
- **Source of truth:** `docs/architecture/api-spec.md`, `docs/architecture/database-schema.md`, `docs/planning/brd.md`, `docs/design/design-tokens.md`.
- **Language:** Code, identifiers, comments, commits, and engineering docs in English; UI copy follows `docs/design/`.

---

## 2. Workspace & Package Conventions

```text
apps/api        @drivex/api
apps/web        @drivex/web
packages/shared @drivex/shared
```

- One lockfile at the repository root; no nested lockfiles.
- `packages/shared` must not import from either app.
- `apps/api` and `apps/web` import shared enums, constants, contracts, and validators; never duplicate status strings, limits, or role names.
- Keep `apps/prototype` isolated and read-only; do not wire it into the workspace build.
- Root scripts must provide `dev`, `build`, `lint`, `test`, and `typecheck`.
- Pin Node/pnpm versions in `package.json` (`engines`) and document them in `.env.example`/README.

---

## 3. TypeScript & Code Style

- `strict: true`; no implicit `any`; no `@ts-ignore` without a written justification and a linked issue.
- Prefer explicit domain types and discriminated unions over `any`/`unknown` casts.
- Use `const` by default; avoid `let` unless reassignment is required.
- Use `async/await`; never mix callback APIs with promises.
- Keep functions small and intention-revealing; extract pure business logic into testable services/helpers.
- Naming:
  - Files: `kebab-case.ts` (`listing-lifecycle.service.ts`).
  - Types/classes/enums: `PascalCase`.
  - Variables/functions: `camelCase`.
  - Constants: `UPPER_SNAKE_CASE`.
  - Prisma models: `PascalCase`; DB tables/columns: `snake_case` via `@@map`/`@map`.
- Imports ordered: Node built-ins → external packages → workspace packages → local modules; no barrel-file cycles.
- ESLint + Prettier are authoritative; do not reformat unrelated files in feature commits.

---

## 4. Backend Conventions (`apps/api`)

### 4.1. Module Boundaries

- Follow `system-architecture.md` §4: `auth`, `users`, `catalog`, `listings`, `media`, `bookings`, `wishlist`, `admin`, `common`.
- Controllers are thin: auth decorators, DTO validation, one service call, response DTO.
- Services own business rules, ownership checks, and transactions.
- Cross-module reads go through the other module's service. Never import another module's Prisma repository.
- `common` has no dependency on domain modules.
- No business logic in `main.ts`, interceptors, or guards.

### 4.2. Request Pipeline

Implement the documented order:

```text
Helmet → CORS → rate limit → cookie parser → global JwtAuthGuard →
RolesGuard → ValidationPipe (whitelist + transform) → controller →
service → Prisma → response interceptor / exception filter
```

- `@Public()` is explicit; the global guard is deny-by-default.
- Ownership checks are separate from role checks: a valid `INDIVIDUAL_SELLER` still cannot edit another seller's listing.
- Throw domain exceptions with stable error codes; never return ad-hoc `{ error: "..." }` shapes.

### 4.3. API Contract

- Base path: `/api/v1`.
- Success envelope: `{ success: true, data, meta? }`; `meta` only for paginated responses.
- Error envelope: `{ success: false, error: { code, message, details, requestId } }`.
- Use only documented HTTP statuses: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`.
- DTOs use `class-validator`/`class-transformer`; whitelist unknown properties; validate enums, ranges, and cross-field rules.
- Pagination: `page >= 1`, `limit <= 50`; sort accepts an explicit enum only.
- Do not expose Prisma models directly; map to response DTOs.
- `BigInt` money must be converted to `number` in the response interceptor; never serialize as a string or lose precision.
- Idempotency: wishlist add/remove and logout are idempotent; state transitions are guarded and return `409` on replay.
- Add a request ID to every request/error; log it with the error.

---

## 5. Database & Prisma Standards

- PostgreSQL 16 only; schema lives in `apps/api/prisma/schema.prisma`.
- Use enums exactly as documented: `BUYER`, `INDIVIDUAL_SELLER`, `DEALER`, `ADMIN`; `DRAFT`, `PENDING_APPROVAL`, `REJECTED`, `AVAILABLE`, `RESERVED`, `SOLD`; appointment states without `RESCHEDULED`.
- Money columns are `BigInt` (integer VND); timestamps are UTC; business calculations use `Asia/Ho_Chi_Minh`.
- All foreign keys define `ON DELETE RESTRICT` (or the documented behavior); master data is soft-deactivated, never hard-deleted.
- Standard tables/indexes are declared in Prisma. **Partial unique indexes and `pg_trgm`/`unaccent` are created in versioned raw SQL migrations.**
- Migration rules:
  - `prisma migrate dev` locally; `prisma migrate deploy` in shared/production environments.
  - **Never** run `prisma db push` against a shared database.
  - Every migration is committed and reversible/documented.
- Seed (`prisma/seed.ts`) is idempotent and covers provinces/fees, makes/models/body types, and one account per role. Demo secrets are development-only.
- Keep `search_text` synchronized when a listing or referenced master-data name changes, inside the same transaction.
- Queries:
  - Avoid N+1; use `select`/`include` intentionally.
  - Public search always filters `status IN ('AVAILABLE','RESERVED')`.
  - Use the documented index-leading predicates and stable pagination.
  - Add `EXPLAIN (ANALYZE, BUFFERS)` evidence for search changes.

---

## 6. Authentication & Security Standards

- JWT access token `15m` + refresh token `7d`, both in `HttpOnly` cookies; `Secure` in production; `SameSite=Lax` for sibling domains, or `None; Secure` + CSRF double-submit when cross-site (`ADR-13`).
- Never store tokens in `localStorage`/`sessionStorage`; never return them in JSON.
- Refresh tokens are hashed (SHA-256) in `refresh_tokens`; rotate on refresh; detect reuse and revoke the token family.
- Passwords: argon2id (bcryptjs fallback only if native build is unavailable); minimum 8 characters; password change requires current password.
- Role is immutable after registration; dealership registration requires showroom name/address.
- Rate-limit login and sensitive endpoints; return `429` with the documented code.
- Validate uploaded files server-side by magic bytes, MIME, size, and count; never trust file extensions.
- CORS uses an explicit allowlist with credentials; never `*`.
- Do not log passwords, tokens, cookies, or full PII. Log request IDs, route, status, and safe domain identifiers.
- No secrets in git. `.env.example` only contains placeholders.

---

## 7. Transactions & Concurrency

- One transaction per business decision, using `prisma.$transaction`.
- **`BR-03` quota:** `SELECT ... FROM users WHERE id = seller_id FOR UPDATE` before counting `AVAILABLE` listings at submit/unreserve/approve.
- **`BR-07` booking:** service pre-check + partial unique index `(buyer_id, listing_id) WHERE status IN ('PENDING','CONFIRMED')`; map PostgreSQL `23505` to `409 DUPLICATE_ACTIVE_BOOKING`.
- **`BR-08` sale cascade:** lock the listing `FOR UPDATE`, set `SOLD`, cancel all `PENDING`/`CONFIRMED` appointments with `cancelled_by = SYSTEM` and reason `"Vehicle has been sold"`, commit together.
- Do not perform file I/O, network calls, or slow external work inside a database transaction.
- Do not use application-only "check then write" for invariants that concurrent requests can break.

---

## 8. Media & Storage Standards

- All media access goes through `StorageService` (`put`, `delete`, `getUrl`).
- Persist `storage_key` only; derive URLs at response time from `PUBLIC_UPLOAD_BASE_URL`.
- Validate: `3–15` images on listing submission, `<= 5 MB` each, JPEG/PNG/WEBP only.
- Unattached `PENDING` assets older than the documented threshold may be cleaned up; attached assets cannot be deleted.
- Local disk is for dev/demo; document the production object-storage swap without changing API contracts.

---

## 9. Frontend Conventions (`apps/web`)

- Feature folders: `features/{auth,catalog,listings,bookings,wishlist,admin,seller}`; shared UI in `components/{ui,layout,domain}`; utilities in `lib/`.
- Router guards improve UX only; every protected action must be enforced by the API.
- API access through one `api-client` with `credentials: 'include'`, typed shared contracts, and centralized error mapping.
- Use design tokens/utility classes from `docs/design/design-tokens.md`; no hardcoded colors, spacing, or shadows.
- Reuse `docs/design/component-library.md` components; do not invent a parallel component system.
- Every data view implements loading, empty, error, and unauthorized states.
- Disable booking CTAs for `RESERVED`, `SOLD`, and non-public statuses; show a clear sold banner on `SOLD` detail.
- Forms validate inline against shared rules; server errors map to field/message locations.
- Formatting:
  - Card price: compact Vietnamese notation (`685 triệu ₫`, `1,15 tỷ ₫`).
  - Detail/tables: exact VND (`685.000.000 ₫`) and `vi-VN` ODO (`34.500 km`).
  - Use `tabular-nums`; never display raw unformatted integers.
- Responsive: test `1440px` and `375px`; mobile drawers and sticky CTAs; no horizontal overflow.
- Accessibility: semantic HTML, labels tied to inputs, visible focus, keyboard-operable modals, and appropriate ARIA only where native semantics are insufficient.
- No business rules only in the UI. No mock data in production paths.

---

## 10. Logging, Errors & Observability

- Structured logs with `requestId`, route, method, status, duration, and safe actor ID.
- Log server errors with stack traces; return a stable, non-leaky error message to clients.
- Never log sensitive fields.
- Health endpoint checks DB connectivity; readiness must fail if the database is unavailable.
- Keep the error-code catalog in one shared place; do not scatter string literals.

---

## 11. Testing Standards

| Layer | Tool | Expectations |
| :--- | :--- | :--- |
| API unit | Jest | Services, validators, formatters, state transitions |
| API integration | Jest + Supertest | Endpoint contract, RBAC, error codes, DB constraints |
| Web unit/component | Vitest + Testing Library | Forms, guards, formatting, disabled/empty/error states |
| E2E | Playwright | Guest search → detail → estimator; buyer wishlist/booking; seller lifecycle; admin moderation; sold cascade |
| Performance | `EXPLAIN (ANALYZE, BUFFERS)` | 10k listings, public search p95 `< 500 ms` |

- Coverage target: `>= 70%` on services/utilities; critical invariants require explicit tests regardless of coverage.
- Tests must be deterministic, isolated, and use factories/fixtures; no shared mutable state or dependence on execution order.
- Do not mock the database for integration tests of constraints/transactions.
- Every bug fix adds a regression test.

---

## 12. Git, Review & Change Control

- Branch names: `feat/<scope>`, `fix/<scope>`, `chore/<scope>`, `docs/<scope>`.
- Commits: Conventional Commits (`feat(api): implement booking guard`).
- A change is reviewable only if it includes tests and evidence; avoid mixing refactors with feature work.
- Do not commit `.env`, uploads, build output, coverage, or `node_modules`.
- Any contract/schema/BR change requires an approved architecture change note before merge.
- Keep the working tree free of unrelated formatting changes.

---

## 13. Environment & Configuration

- `.env.example` lists every variable from `tech-stack.md` §4 with safe placeholders.
- Validate environment variables at boot; fail fast on missing secrets.
- Local dev: Vite proxies `/api` to `http://localhost:3000`.
- Production: web and API share a parent domain when possible; otherwise enable the documented CSRF mode.
- Document all commands in `README.md` and `docs/implementation/implementation-plan.md`; keep them runnable from a clean clone.

---

## 14. Definition of Done Checklist

- [ ] Contract matched: method, path, status, envelope, error code, validation, RBAC.
- [ ] Ownership and role checks tested for every protected endpoint.
- [ ] Migration committed; constraints/indexes present; seed idempotent.
- [ ] Unit + integration tests added and passing; critical concurrency tests where applicable.
- [ ] `tsc --noEmit`, lint, and build green.
- [ ] UI maps to `SCR-*`/`MODAL-*`, uses design tokens, and handles responsive/disabled/error states.
- [ ] No out-of-scope feature, table, endpoint, or dependency.
- [ ] No secrets, mock persistence, or prototype code in production paths.
- [ ] Module doc and traceability updated with evidence.

---

## 15. M0 Environment Decisions & Local Runbook

The architecture remains the source of truth. The following local-only accommodations were required by the execution environment and are recorded for review at the Phase 2 gate.

| ID | Observation | Local decision | Production / clean-clone rule |
| :--- | :--- | :--- | :--- |
| `ENV-01` | System Node was `v26.15.0`; architecture requires Node 20 LTS. `sudo` is unavailable. | Node `v20.20.2` is installed under `~/.local/node20` for this workspace and used through `PATH`. | Install Node 20 LTS via the normal system/CI toolchain; `package.json#engines` enforces `>=20 <21`. |
| `ENV-02` | Docker, Docker Compose, and a system PostgreSQL 16 are unavailable; no passwordless `sudo`. | `scripts/dev-db.mjs` starts an embedded PostgreSQL 16 (`embedded-postgres@16.16.0-beta.19`) on port `5432` with data in `.data/postgres` (gitignored). | `docker compose up -d` remains the canonical path and is committed. The embedded script is a dev fallback only. |
| `ENV-03` | Prisma CLI resolves `.env` from `apps/api`. | `.env` lives at the repo root for runtime and at `apps/api/.env` for Prisma/seed. Both are gitignored; `.env.example` is committed. | A clean clone copies `.env.example` to both locations (README documents this). |

### 15.1. Canonical Commands (Docker path)

```bash
pnpm install
docker compose up -d
pnpm --filter @drivex/api exec prisma migrate deploy
pnpm --filter @drivex/api exec prisma db seed
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
```

### 15.2. Approved Local Fallback (no Docker)

```bash
pnpm install
pnpm db:local            # embedded PostgreSQL 16, foreground process
pnpm db:migrate          # or: pnpm --filter @drivex/api exec prisma migrate deploy
pnpm db:seed
pnpm dev
```

- The fallback does not weaken any rule: the schema, constraints, and seed data are identical.
- Never use `prisma db push`; migrations are versioned in `apps/api/prisma/migrations`.
- Do not commit `.data/`, `uploads/`, `.env`, or build output.

