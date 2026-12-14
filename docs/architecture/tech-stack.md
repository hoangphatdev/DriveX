# Technology Stack & Architecture Decisions: DriveX

## 1. Document Control & Overview

- **Project Name:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Architecture Version:** v2.0 (v1.0/v1.1 Accepted + additive Deposit/Escrow, Inspection, Chat, KYC)
- **Document Status:** `LOCKED — Architect Signed-Off 2026-12-14`
- **Upstream References:**
  - Business Requirements: `docs/planning/prd.md` (`BR-01`–`BR-22`, `FR-01`–`FR-23`, `NFR-01`–`NFR-14`), `docs/planning/traceability-matrix.md`
  - UI/UX Design: `docs/design/screen-spec.md` (`SCR-01`–`SCR-14`, `MODAL-01`–`MODAL-06`), `docs/design/design-tokens.md`, `docs/design/component-library.md`
  - Product Decisions: `docs/product/decision-log.md` (`DEC-01`–`DEC-22`), `docs/product/product-goals-scope.md`
- **Scope Guardrail:** v1.0/v1.1 stack choices are **unchanged**; v2.0 adds only additive modules/tables/endpoints for `FT-12`, `FT-16`, `FT-17`, `FT-18`, `FT-19` under `DEC-14`. Forbidden in v2.0: full online purchase payment and real card storage (`DEC-16`), native apps / New Car / EMI (`DEC-15`, v2.1), AI valuation, live auctions, bulk CSV import, 24h reminders, `Rescheduled` workflow, email/push providers.
- **Business Rule Numbering:** All references use the **locked PRD numbering** `BR-01`–`BR-12`:
  - `BR-03` = Individual Seller 3-listing quota · `BR-04` = moderation & critical-edit re-approval
  - `BR-05` = mandatory rejection/decline reasons · `BR-06` = Vietnam on-road cost formula
  - `BR-07` = test-drive eligibility & single active booking · `BR-08` = atomic sale cascade
  - Older draft numbering (`BR-06` = cascade, `BR-05` = booking) is **superseded** and must not be used in code or documentation.

---

## 2. Approved Technology Stack

| Layer | Selected Technology | Version / Spec | Primary Justification |
| :--- | :--- | :--- | :--- |
| **Frontend Web App** | React + Vite + TypeScript (SPA) | React `19.x`, Vite `7.x`, TypeScript `5.x` | Responsive web (`NFR-02`), fast client-side filtering (`NFR-01` UX), direct reuse of `apps/prototype/` and Design Tokens |
| **Routing & Icons** | React Router + Lucide React | Router `7.x`, Lucide `0.5xx` | Route-level RBAC guards on the client (defense in depth), consistent iconography with prototype |
| **Styling & UI** | Tailwind CSS | `4.x` (CSS-first config) | 1:1 mapping to `docs/design/design-tokens.md`; no component library drift |
| **Backend API** | Node.js + NestJS + TypeScript (Modular Monolith) | Node `20 LTS`, NestJS `11.x` | Explicit module boundaries (`auth`, `users`, `catalog`, `listings`, `media`, `bookings`, `wishlist`, `admin`), DI-friendly testing, guards/pipes/interceptors for `NFR-03` |
| **Database Engine** | PostgreSQL | `16.x` | ACID for `BR-08`/`NFR-04`, partial unique index for `BR-07`, composite/partial B-tree + GIN trigram for `NFR-01` |
| **ORM & Migrations** | Prisma ORM | `6.x` | Type-safe schema, migration workflow, interactive transactions; partial indexes added via raw SQL migration |
| **Authentication** | JWT Access + Refresh (rotation) in HTTP-only cookies; `argon2id` | Access `15m`, Refresh `7d`, RFC 7519 | Stateless API auth, revocable refresh tokens, XSS-resistant cookie storage (`NFR-03`); `bcryptjs` fallback only if native `argon2` build is unavailable |
| **Media / File Storage** | `StorageService` abstraction → `LocalDiskStorage` (`/uploads`) | JPG/PNG/WEBP, `3–15` files, `≤ 5 MB` each | Meets `BR-02`/`NFR-05` for dev/demo; adapter swap to Cloudinary/S3/R2 without API change |
| **Validation & Shared Types** | `class-validator` + `class-transformer`; `packages/shared` | — | Single source of truth for enums, DTO contracts, and validation rules between web and api |
| **Repository Structure** | pnpm workspace monorepo | pnpm `9.x` | `apps/web`, `apps/api`, `packages/shared`; no duplicated enums/DTOs |
| **Local Infrastructure** | Docker Compose | PostgreSQL `16-alpine` | Reproducible local database; no external service required for grading/demo |
| **Testing** | Jest + Supertest (API), Vitest + Testing Library (Web), Playwright (critical E2E) | — | Verifies `BR-07`, `BR-08`, `NFR-03`, `NFR-04` at integration level |
| **Code Quality** | ESLint + Prettier + TypeScript strict | — | Consistent style, catches contract drift early |
| **Target Deployment** | Vercel (web) + Render/Railway (api) + Neon/Supabase (Postgres) | — | Free/low-cost tiers suitable for academic delivery; same stack can move to VPS Docker Compose |

### 2.1. Explicitly Rejected Alternatives

| Alternative | Reason for Rejection |
| :--- | :--- |
| Next.js SSR | Adds SSR/runtime complexity during implementation; SEO benefit is not a graded MVP requirement. Mitigated with per-route meta tags, `sitemap.xml`, and optional prerender later (`ADR-01`). |
| Microservices | Distributed transactions would violate the simplicity required by `BR-08`/`NFR-04`; over-engineered for a single-team MVP. |
| MongoDB / NoSQL | Relational integrity, quota counting, partial unique booking index, and atomic multi-row cascade are materially harder. |
| Elasticsearch / Meilisearch | Unnecessary infrastructure for ≤ 10,000 listings; PostgreSQL partial indexes + trigram satisfy `NFR-01`. |
| Bearer token in `localStorage` | Exposes tokens to XSS; conflicts with `NFR-03` security posture. |
| Hard delete of master data | Forbidden by `BR-10`; would break historical listing integrity. |
| Cloudinary/S3 in v1.0 | Requires external credentials and network availability during demo; abstracted behind `StorageService` for later swap (`ADR-05`). |

---

## 3. Architecture Decision Records (ADRs)

### `ADR-01`: React + Vite SPA for the MVP Web Client

- **Context:** The UI/UX phase already produced a working Vite + React prototype (`apps/prototype/`) with Tailwind tokens and screen flows for `SCR-01`–`SCR-09`. The project must ship a complete responsive web app quickly. Public marketplace SEO is desirable but not an MVP acceptance criterion.
- **Decision:** Build `apps/web` as a **React 19 + Vite + TypeScript SPA** using React Router and Tailwind CSS, reusing prototype component structure and `docs/design/design-tokens.md`.
- **Consequences:**
  - Faster delivery, fewer runtime failure modes (no SSR/hydration).
  - Search engines receive a client-rendered shell; mitigated by per-route `<title>`/meta via `react-helmet-async`, semantic HTML, and a generated `sitemap.xml` for public listing URLs.
  - If SEO becomes a hard requirement post-MVP, public routes can be prerendered or migrated to Next.js without changing the API contract.
  - Client-side route guards are **UX only**; all authorization remains server-side (`NFR-03`).

### `ADR-02`: NestJS Modular Monolith

- **Context:** `BR-08` requires a single ACID transaction spanning `car_listings` and `test_drive_appointments`. The domain has clear but tightly coupled modules (listing ownership drives booking permissions and moderation).
- **Decision:** One NestJS deployable with domain modules `auth`, `users`, `catalog`, `listings`, `media`, `bookings`, `wishlist`, `admin`, plus a `common` infrastructure module. Modules communicate through injected services, never by importing another module's repository.
- **Consequences:** No distributed transactions or network hops; module boundaries remain extractable in v2.0 if scale demands it. One deployment unit to operate.

### `ADR-03`: PostgreSQL 16 + Prisma ORM

- **Context:** The schema needs CHECK constraints, partial unique indexes, composite indexes, and multi-row transactions. Prisma provides type safety and a clean migration workflow but does not model partial indexes declaratively.
- **Decision:** Use PostgreSQL 16 with Prisma. All standard tables/indexes are declared in `schema.prisma`; **partial indexes and extensions are added in versioned raw SQL migrations** (`prisma/migrations/*_partial_indexes/migration.sql`).
- **Consequences:** Schema remains type-safe for application code; DB-level guarantees (`uq_appt_active_per_buyer_car`) are preserved. Developers must not run `prisma db push` against shared environments (it would drop raw indexes); `prisma migrate deploy` is mandatory.

### `ADR-04`: JWT Access + Refresh Rotation in HTTP-only Cookies

- **Context:** `NFR-03` requires strict server-side RBAC and secure credential handling. The SPA and API may be deployed on different hosts.
- **Decision:** Issue a short-lived **access token (15 minutes)** and a **refresh token (7 days)** as `HttpOnly`, `Secure` (production), `SameSite=Lax` cookies. Refresh tokens are stored **hashed (SHA-256)** in `refresh_tokens` with rotation and revocation on reuse. Passwords are hashed with **argon2id** (`bcryptjs` fallback for environments without native build tools).
- **Consequences:**
  - JavaScript cannot read tokens → reduced XSS impact.
  - Refresh rotation detects token replay; reuse revokes all active refresh tokens for that user (family-wide revocation).
  - Cross-site deployment requires either a shared parent domain (`app.drivex.vn` + `api.drivex.vn`) or `SameSite=None; Secure` plus a CSRF double-submit token. See `ADR-13`.
  - Logout revokes the refresh token and clears both cookies.

### `ADR-05`: Storage Abstraction with Local Disk for MVP

- **Context:** `BR-02`/`NFR-05` require server-side validation of `3–15` photos, MIME type, and `≤ 5 MB`. The demo must run without paid cloud credentials, but production may need a CDN.
- **Decision:** Define `StorageService` (`put`, `delete`, `getUrl`) with `LocalDiskStorage` writing to `UPLOAD_DIR` and serving `/uploads/*` through NestJS static hosting. Persist only `storage_key` in `media_assets`; URLs are derived at response time.
- **Consequences:** Zero external dependency in dev/demo; swapping to `CloudinaryStorage` or `S3Storage` is a provider change only. Local disk is not suitable for multi-instance production without shared/object storage — documented as a deployment constraint.

### `ADR-06`: pnpm Workspace Monorepo with Shared Contracts

- **Context:** Frontend and backend must agree on listing statuses, appointment slots, roles, fee formulas, and validation limits.
- **Decision:** Single repository with `apps/web`, `apps/api`, `packages/shared`. `packages/shared` exports TypeScript enums, DTO interfaces, constants (`MIN_PHOTOS = 3`, `MAX_PHOTOS = 15`, `MAX_IMAGE_BYTES = 5 * 1024 * 1024`, `INDIVIDUAL_SELLER_AVAILABLE_CAP = 3`), and validation schemas.
- **Consequences:** Compile-time detection of contract drift; one `pnpm install` at root; CI runs typecheck/build for both apps.

### `ADR-07`: Database-Backed Regional Fee Schedules (`BR-06`)

- **Context:** Vietnam on-road cost depends on a 2% transfer tax plus province-specific plate, road maintenance, inspection, and civil insurance fees. Admins must update these without redeploying (`FR-12`).
- **Decision:** Store one row per province in `regional_fee_schedules`, managed through `PATCH /api/v1/admin/provinces/:id/fee-schedule`. The estimator endpoint computes the breakdown server-side from the listing's `asking_price`; the client never supplies the price used for calculation.
- **Consequences:** Fee updates propagate immediately to `SCR-02`/`COMP-06`; no hardcoded constants in the frontend. If a fee row is missing, the API returns documented fallback defaults with `fallbackApplied: true` and still displays the mandatory disclaimer.

### `ADR-08`: Partial Composite Indexes + Trigram for Sub-500ms Search (`NFR-01`)

- **Context:** Public search always filters `status IN ('AVAILABLE','RESERVED')`, then applies up to 9 filters and 4 sort orders. Only ~2 of 6 listing states are publicly visible.
- **Decision:** Create **partial B-tree indexes** scoped to the two public statuses for each high-selectivity filter/sort path (price, ODO, make/model, province, body type, year, published date) plus a **GIN trigram index** on a normalized `search_text` column for keyword matching. No external search engine.
- **Consequences:** Index size stays small because drafts/sold/pending rows are excluded; query plans remain stable. `search_text` must be refreshed when a listing changes or when Admin renames a referenced Make/Model/Body Type/Province (done inside the same transaction).

### `ADR-09`: Database-Enforced Single Active Booking (`BR-07`)

- **Context:** Application-only duplicate checks race under concurrent requests.
- **Decision:** Enforce with a **partial unique index**:
  `UNIQUE (buyer_id, listing_id) WHERE status IN ('PENDING','CONFIRMED')`.
  The service catches PostgreSQL `23505` and maps it to `409 DUPLICATE_ACTIVE_BOOKING`.
- **Consequences:** Guarantees at most one active appointment per buyer per vehicle regardless of concurrency. Declined/completed/cancelled rows do not block re-booking. The index is created in a raw SQL migration (`ADR-03`).

### `ADR-10`: Row-Level Locking for Quota and Sale Cascade (`BR-03`, `BR-08`, `NFR-04`)

- **Context:** Two concurrent requests can both observe "2 Available listings" and both approve a third/fourth listing; booking can race with `Mark Sold`.
- **Decision:**
  - Quota: `SELECT ... FROM users WHERE id = seller_id FOR UPDATE` before counting `Available` listings at submit, unreserve, and approve.
  - Sale cascade: `SELECT ... FROM car_listings WHERE id = :id FOR UPDATE` before updating status and cancelling appointments. Booking uses the same listing row lock.
- **Consequences:** Operations serialize per seller/listing without global locks. `NFR-04` (zero orphaned active appointments on sold cars) is guaranteed by the transaction, not by best-effort cleanup.

### `ADR-11`: Non-Critical Field Whitelist for Re-Approval (`BR-04`)

- **Context:** `BR-04` mandates re-moderation on critical edits but only explicitly exempts descriptive text. Allowing arbitrary spec changes (body type, transmission, fuel, province) without review would create a moderation loophole.
- **Decision:** Define `NON_CRITICAL_FIELDS = { description, exterior_color }`. Any change to any other mutable field — including `title`, `province_id`, `body_type_id`, `transmission`, `fuel_type`, `origin`, `legal_status`, and the ordered image set — is **critical** and resets an `AVAILABLE`/`RESERVED` listing to `PENDING_APPROVAL`.
- **Consequences:** Strong moderation integrity. Sellers editing a title will trigger re-review; this is intentional and must be communicated in UI copy.

### `ADR-12`: Non-Destructive Master Data (`BR-10`)

- **Context:** Historical listings reference Makes, Models, Body Types, and Provinces. Hard deletion would orphan or corrupt history.
- **Decision:** Master data has `is_active`; Admin may only toggle it via `PATCH`. No `DELETE` endpoint exists. Foreign keys use `ON DELETE RESTRICT`. Inactive records are excluded from new listing forms and public filters but remain resolvable for historical listings.
- **Consequences:** Historical integrity preserved. Admin UI must communicate "deactivate" rather than "delete". `POST`/`PATCH` only.

### `ADR-13`: Cookie Domain & CSRF Strategy

- **Context:** `SameSite=Lax` cookies are not sent on cross-site XHR between unrelated domains (e.g., `*.vercel.app` → `*.onrender.com`).
- **Decision:**
  - **Preferred:** deploy web and API on sibling subdomains of one parent (`app.drivex.vn`, `api.drivex.vn`) so `SameSite=Lax` works with `COOKIE_DOMAIN=.drivex.vn`.
  - **Fallback:** if hosts must be unrelated, use `SameSite=None; Secure` and enable a CSRF double-submit token (`XSRF-TOKEN` cookie + `X-XSRF-TOKEN` header) on all state-changing requests.
  - **Local dev:** Vite dev server proxies `/api` to `http://localhost:3000`, keeping the browser origin same-site.
- **Consequences:** Auth works in both topologies. The fallback adds a CSRF guard that must be enabled by configuration, not code changes.

### `ADR-14`: Additive Module Boundaries for v1.1
- **Context:** Comparison, stale/fraud reporting and price-drop alerts introduce new responsibilities but must not destabilise the accepted v1.0 transaction paths.
- **Decision:** Add three NestJS modules — `comparison` (read-only aggregate), `reports` (buyer submit + admin triage), `notifications` (in-app price-drop alerts) — alongside the unchanged v1.0 modules. Cross-module writes reuse existing listing/admin services rather than duplicating state transitions.
- **Consequences:** No new deployable, no new runtime infrastructure; module boundaries remain extractable later.

### `ADR-15`: Report & Alert Persistence with Partial Unique Dedupe
- **Context:** `BR-14` needs one open report per buyer+listing; `BR-16` needs one unread alert per approved price change.
- **Decision:** Add `listing_reports` and `price_drop_alerts` tables with enum status columns and **partial unique indexes** scoped to `OPEN` / `UNREAD` states; resolution and read events keep historical rows instead of deleting them (`BR-10`).
- **Consequences:** Race-safe duplicate guards at the database layer; audit trail preserved; no message broker or external notification service.

### `ADR-16`: Comparison as Read-Only Aggregation
- **Context:** `BR-13` requires 2–3 aligned spec/cost rows without any persistence or new entity.
- **Decision:** Implement `GET /comparisons` as a read-only aggregation over public listings, reusing `regional_fee_schedules` and the v1.0 partial search indexes; no `comparisons` table.
- **Consequences:** `NFR-07 < 500ms` achieved with existing index strategy; no schema migration beyond the two additive tables.

### `ADR-17`: In-Transaction Alert Generation on Approval
- **Context:** `BR-16` requires alerts only after an Admin-approved price decrease returns the listing to `AVAILABLE`; a post-commit job could miss approvals or emit duplicates.
- **Decision:** Inside the existing `PENDING_APPROVAL → AVAILABLE` Prisma interactive transaction, insert `price_drop_alerts` for wishlisting buyers using `approval_event_id` as idempotency key and `ON CONFLICT DO NOTHING` dedupe.
- **Consequences:** Alert visible well within `NFR-08 ≤60s`; no background worker, Redis, or email/push dependency; rollback of approval also rolls back alerts.

### `ADR-18`: Preserve Previous Asking Price for Price-Drop Detection (`CH-07`)
- **Context:** The v1.0 schema overwrites `asking_price` on a critical edit, so the pre-edit price is lost before Admin approval; `BR-16` requires an `old_price → new_price` alert and the blueprint defines no price-history table.
- **Decision:** Add nullable `car_listings.previous_asking_price BIGINT` via an additive migration. `PATCH /listings/:id` stores the old price when the change resets `AVAILABLE`/`RESERVED` to `PENDING_APPROVAL`; `POST /admin/listings/:id/approve` creates wishlist alerts when `previous_asking_price > asking_price` and clears the column in the same transaction.
- **Consequences:** First and subsequent price drops are detected without a new event table or broker; no v1.0 enum/endpoint/contract changes; the column is internal and never exposed in response DTOs.

### `ADR-19`: Additive v2.0 Modules & Sandbox Payment Abstraction
- **Context:** v2.0 adds money movement (deposit/escrow), inspections, KYC gating and chat without breaking any v1.x contract (`DEC-14`, `DEC-16`).
- **Decision:** Add NestJS modules `escrow`, `inspections`, `chat`; extend `admin` (KYC/escrow console endpoints) and `sellers` (`kyc_status`). Introduce `PaymentGatewayService` with a **sandbox adapter only** (signed webhook, token reference, no PAN); a real provider is a future adapter swap behind the same interface.
- **Consequences:** No new deployable or infrastructure credential in dev/demo; escrow logic is testable against the sandbox; real-money go-live requires a new PO/Architect decision.

### `ADR-20`: Append-Only Escrow Ledger & Exactly-Once Webhooks
- **Context:** `BR-19`/`NFR-11`/`NFR-13` require auditable, race-safe money state transitions.
- **Decision:** Persist every hold/release/refund as an immutable `escrow_ledger_entries` row; `gateway_event_id` is unique and inserted in the same transaction as the state change; deposit row is locked `FOR UPDATE` on decision; no UPDATE/DELETE API exists for ledger rows.
- **Consequences:** Duplicate webhooks and double-release are structurally impossible to double-apply; reconciliation is a pure ledger scan.

### `ADR-21`: Single-Instance Socket.IO Chat (Redis Deferred)
- **Context:** `BR-21`/`NFR-12` need real-time delivery, but v2.0 scope excludes new infrastructure (`DEC-18`); the current topology is one API instance.
- **Decision:** Use `@nestjs/websockets` + Socket.IO with cookie-JWT handshake auth; persist messages in PostgreSQL **before** broadcast; clients refetch history on reconnect. The gateway sits behind the `chat` module boundary so a Redis adapter can be added in v2.1 without contract changes.
- **Consequences:** p95 <1s and no-loss-on-reconnect within one instance; horizontal scaling is explicitly deferred (documented constraint, not silent).

### `ADR-22`: KYC State on Seller Profile (No New Role)
- **Context:** `BR-22` gates deposit receiving on verification without adding a sixth user role or breaking `BR-09`.
- **Decision:** Add `kyc_status` lifecycle columns to `seller_profiles` for `DEALER` accounts; `VERIFIED` is a precondition checked in the escrow service at hold creation. Individual sellers keep `NOT_SUBMITTED` and cannot receive deposits in v2.0.
- **Consequences:** RBAC matrix and role enum are unchanged; verification is an attribute of the dealership, auditable per decision.

---

## 4. Environment Configuration

| Variable | Example | Purpose |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Runtime mode |
| `PORT` | `3000` | API port |
| `DATABASE_URL` | `postgresql://drivex:drivex@localhost:5432/drivex?schema=public` | Prisma connection |
| `JWT_ACCESS_SECRET` | 64-char random | Access token signing |
| `JWT_REFRESH_SECRET` | 64-char random | Refresh token signing |
| `ACCESS_TOKEN_TTL` | `15m` | Access token lifetime |
| `REFRESH_TOKEN_TTL` | `7d` | Refresh token lifetime |
| `COOKIE_DOMAIN` | `.drivex.vn` (prod) / empty (dev) | Cookie scope |
| `COOKIE_SECURE` | `true` (prod) / `false` (dev) | Secure flag |
| `CSRF_ENABLED` | `false` (sibling domains) / `true` (cross-site) | CSRF double-submit guard |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed web origin |
| `UPLOAD_DIR` | `./uploads` | Local storage root |
| `PUBLIC_UPLOAD_BASE_URL` | `/uploads` | URL prefix returned to clients |
| `MAX_IMAGE_BYTES` | `5242880` | 5 MB limit (`BR-02`) |
| `TZ` | `Asia/Ho_Chi_Minh` | Business date/time calculations (`BR-07`) |
| `SEED_ADMIN_EMAIL` | `admin@drivex.vn` | Seeded Platform Admin |
| `SEED_ADMIN_PASSWORD` | strong password | Seeded Admin password (dev only) |
| `PAYMENT_GATEWAY_MODE` | `sandbox` | Sandbox adapter only in v2.0 (`DEC-16`) |
| `PAYMENT_WEBHOOK_SECRET` | 64-char random | Sandbox webhook signature verification |
| `DEPOSIT_PERCENT` | `5` | Deposit share of asking price (`BR-18`) |
| `DEPOSIT_MIN_VND` | `1000000` | Clamp lower bound |
| `DEPOSIT_MAX_VND` | `20000000` | Clamp upper bound |
| `DEPOSIT_HOLD_HOURS` | `48` | Hold duration before auto-refund |

> Secrets must never be committed. Provide `.env.example` with placeholders only.

---

## 5. Local Development & Build

### 5.1. `docker-compose.yml` (local PostgreSQL)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: drivex-postgres
    environment:
      POSTGRES_USER: drivex
      POSTGRES_PASSWORD: drivex
      POSTGRES_DB: drivex
      TZ: Asia/Ho_Chi_Minh
    ports:
      - "5432:5432"
    volumes:
      - drivex_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U drivex -d drivex"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  drivex_pgdata:
```

### 5.2. Root scripts

| Command | Action |
| :--- | :--- |
| `pnpm install` | Install all workspace dependencies |
| `docker compose up -d` | Start PostgreSQL 16 |
| `pnpm --filter api prisma migrate dev` | Apply migrations (including raw partial-index SQL) |
| `pnpm --filter api prisma db seed` | Seed master data + admin account |
| `pnpm dev` | Run web (`5173`) and api (`3000`) concurrently |
| `pnpm build` | Typecheck + build both apps |
| `pnpm test` | Unit + integration tests |
| `pnpm lint` | ESLint across workspace |

### 5.3. Deployment Notes

- **Web (Vercel):** static build `apps/web/dist`; set `VITE_API_BASE_URL`.
- **API (Render/Railway):** Node 20, build `apps/api`, start `node dist/main.js`; persistent disk required for `/uploads` in the local-storage topology, otherwise switch `StorageService` to S3/R2.
- **Database (Neon/Supabase):** run `prisma migrate deploy`; enable `pg_trgm` and `unaccent` (migration does this).
- **CORS/Cookies:** follow `ADR-13`; never enable `credentials: true` with wildcard origin.

---

## 6. Quality Gates & Verification

| Gate | Tool | Pass Criteria |
| :--- | :--- | :--- |
| Type safety | `tsc --noEmit` (both apps + shared) | 0 errors |
| Lint | ESLint | 0 errors, 0 warnings in CI |
| Unit tests | Jest (api), Vitest (web) | Coverage ≥ 70% on services/utils |
| RBAC integration | Supertest matrix (4 roles × protected endpoints) | 100% unauthorized → `401/403` (`NFR-03`) |
| Booking concurrency | Parallel request test on same buyer+car | Exactly 1 success, 1 × `409` (`BR-07`) |
| Sale cascade | Transaction test | 0 `PENDING`/`CONFIRMED` rows on `SOLD` listing (`BR-08`, `NFR-04`) |
| Search performance | Seed 10,000 listings + `EXPLAIN (ANALYZE, BUFFERS)` | p95 < 500 ms (`NFR-01`) |
| Media validation | Upload malformed/oversized/wrong-count files | 100% rejected (`NFR-05`) |
| Responsive smoke | Playwright at `1440×900` and `375×812` | No horizontal overflow on `SCR-01`–`SCR-09` (`NFR-02`) |

---

## 7. Traceability to Non-Functional Requirements

| NFR | Stack mechanism |
| :--- | :--- |
| `NFR-01` Search < 500 ms | PostgreSQL partial composite indexes + GIN trigram on `search_text`; single-query pagination; no N+1 |
| `NFR-02` Responsive | React + Tailwind breakpoints from `design-tokens.md`; mobile drawer & sticky CTA implemented in `apps/web` |
| `NFR-03` Security & RBAC | Global `JwtAuthGuard` + `RolesGuard` + ownership checks; argon2id; HTTP-only cookies; rate limiting; `403` contract |
| `NFR-04` Transactional integrity | Prisma interactive transaction + `SELECT ... FOR UPDATE`; partial unique booking index |
| `NFR-05` Media hygiene | Magic-byte MIME sniffing, size/count validation, `StorageService` abstraction |
| `NFR-06` Localization | Integer VND in DB/API; `vi-VN` formatting in web; `Asia/Ho_Chi_Minh` business timezone |
| `NFR-07` Comparison `< 500ms` | Reuse partial public-listing indexes + fee schedule in read-only `comparison` module |
| `NFR-08` Alert `≤60s` | In-transaction insert in `price_drop_alerts` (`ADR-17`) |
| `NFR-09` WCAG/responsive sweep | Tailwind tokens + Playwright `375×812` / `1440×900` sweep (QA evidence) |
| `NFR-10` Build footprint | Docker image-size budget + deploy drill (`docs/devops/`) |
| `NFR-11` Payment integrity | Unique `gateway_event_id` ledger insert; exactly-once webhook processing |
| `NFR-12` Chat reliability | Socket.IO single-instance gateway; persist-before-broadcast; refetch on reconnect |
| `NFR-13` Escrow concurrency | Row lock on deposit + terminal-state guard; losers `409` |
| `NFR-14` Audit & data protection | Append-only ledger/KYC history; sandbox tokens only, never PAN/CVV |

---

## 8. Scope Compliance Statement

v1.0 introduced no table, endpoint, or dependency for comparison, price alerts, or reporting. **v1.1 adds** those three product-locked capabilities (`DEC-06`, `DEC-10`) through additive modules/tables/endpoints only. **v2.0 supersedes the v1.1 exclusions for deposit/escrow, inspection and chat** (`DEC-14`) via additive modules/tables/endpoints and ADR-19–ADR-22. Still forbidden in v2.0: full online purchase payment and real card storage (`DEC-16`), native mobile applications, new-car inventory, live bidding, AI valuation, email/push providers, bulk CSV import, 24h reminders and `Rescheduled` (`DEC-13`, `DEC-15`). Any such request must be rejected and referred to `docs/product/decision-log.md`.
