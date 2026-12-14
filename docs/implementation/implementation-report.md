# Implementation Report: DriveX v1.0 MVP

- **Date:** `2026-12-11`
- **Status:** `Accepted — Release Signed Off (2026-12-11)`

## 1. Delivered Scope

All 5 implementation waves (`M0`–`M5`) have been delivered in the `pnpm` monorepo (`packages/shared`, `apps/api`, `apps/web`):

- **M0 Foundation:** Workspace, Docker Compose + embedded PostgreSQL 16 fallback, Prisma schema + SQL migrations (`pg_trgm`, `unaccent`, partial unique indexes), idempotent seed, NestJS pipeline, React shell.
- **M1 Identity & Catalog:** `AuthModule`, `UsersModule`, `SellersModule`, `CatalogModule`, `SCR-03`, `SCR-04`.
- **M2 Inventory & Media:** `MediaModule`, `ListingsModule` (seller CRUD, submit, reserve, unreserve, sold cascade), `SCR-06`, `SCR-07`.
- **M3 Discovery & Estimator:** `ListingSearchService`, `OnRoadCostService`, `WishlistModule`, `SCR-01`, `SCR-02`, `SCR-05` (wishlist).
- **M4 Transactions & Admin:** `BookingsModule`, `AdminModule` (moderation + master data + fee schedules), `MODAL-01`, `SCR-05` (appointments), `SCR-08`, `SCR-09`.

## 2. Quality Gate Evidence

- **Build (`shared`, `api`, `web`):** PASS (exit 0)
- **Typecheck (`api`, `web`):** PASS (0 errors)
- **Lint (`eslint .`):** PASS (0 errors, 0 warnings)
- **Unit tests:** API 4 suites / 11 tests PASS; Web 3 files / 5 tests PASS.

## 3. Seeded Demo Accounts (Password: `DriveX@12345`)

- **Buyer:** `tuan.nguyen@drivex.vn`
- **Dealer:** `contact@saigonpremiumauto.vn`
- **Individual Seller / Admin:** seeded in `apps/api/prisma/seed.ts`.

## 4. Run Instructions

```bash
pnpm install
pnpm db:local          # or: docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev               # API :3000, Web :5173
```

---
---

# Part II — DriveX v1.1 Implementation Report (2026-12-14)

- **Release:** `v1.1 — Conversion, Trust & Retention` (additive on accepted `v1.0.0`)
- **Status:** `READY FOR SIGN-OFF`
- **Prepared By:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Upstream:** locked `docs/architecture/` (Architect sign-off 2026-12-14), `docs/planning/brd.md` `BR-13`–`BR-17`

## II.1 Delivered Scope

| Wave | Scope | Status | Evidence |
| :--- | :--- | :--- | :--- |
| `V0` | Additive schema (4 enums, 2 tables, 4 indexes, 3 CHECKs), shared contracts, seed fixtures | DONE | `modules/v1-1-foundation.md` |
| `V1` | `GET /comparisons` #57 + `SCR-10`/`COMP-11` | DONE | `modules/comparison.md` |
| `V2` | `#58`–`#61`, `MODAL-04`, admin report queue/drawer, seller outcome banner | DONE | `modules/reports.md` |
| `V3` | `#62`–`#64`, in-transaction price-drop alerts, `COMP-12` badge, buyer alert list | DONE | `modules/notifications.md` |
| `V4` | Auth `429`, browser journeys, a11y sweep, image budget, chunk split, release gates | DONE | `modules/hardening.md` |

- **Functional requirements:** `FR-13`–`FR-16` delivered; `FR-17` (`FT-16` dealer analytics) intentionally deferred (`Could-Have`).
- **Business rules:** `BR-13`–`BR-16` enforced and tested; `BR-17` deferred with stretch item.
- **API surface:** 65 business endpoints total (`#1`–`#56` unchanged + `#57`–`#65` additive) + health probe.
- **Database:** 14 tables total (12 v1.0 + `listing_reports`, `price_drop_alerts`), plus `CH-07` nullable `previous_asking_price` column; 4 new indexes (2 partial unique + 2 queue/read) and 3 CHECKs.
- **New modules:** `comparison`, `reports`, `notifications`; no new deployable, no Redis/WebSocket/email.

## II.2 Architecture Conformance

| Area | Result |
| :--- | :--- |
| pnpm workspace / NestJS modular monolith / React SPA | Conform |
| Additive API contract, envelopes and error codes | Conform |
| Prisma migrations only; no `db push`; `ON DELETE RESTRICT` | Conform |
| JWT cookies/argon2id/RBAC unchanged; no new role | Conform |
| Design tokens/components (`COMP-11`–`COMP-15`, `SCR-10`, `MODAL-04`) | Conform |
| Scope guard: no chat/payment/escrow/native/inspection/AI/CSV/reminders | Conform |

**Approved deviations:** `CH-03` Dev Skill scope text, `CH-04` local Node 20, `CH-05` recurring raw-index drift line removed, `CH-06` embedded PostgreSQL fallback, `CH-07` / `ADR-18` previous-price column.

## II.3 Quality Gate Results

| Gate | Result |
| :--- | :--- |
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS |
| `pnpm build` | PASS — max JS chunk 312.26 kB / gzip 99.44 kB |
| `pnpm test` | PASS — API 23 tests, web 5 tests |
| API e2e | PASS — 47 tests / 9 suites |
| Playwright | PASS — 29 tests (2 consecutive runs) |
| `NFR-07` / `NFR-08` | 21 ms / 41 ms |
| Docker image budget | CI-enforced (hosted run required); local daemon unavailable |

## II.4 Known Limitations

- Full WCAG 2.2 AA manual audit deferred; automated sweep covers names, alt text and overflow only.
- Docker image-size step enforced in CI but not locally verified (no daemon).
- `ts-jest` emits non-fatal `allowJs` warnings for compiled shared `dist` files.
- `FT-16` dealer analytics remains `Could-Have`; no endpoint `#65` shipped.

## II.5 Run & Demo

```bash
export PATH=/tmp/opencode/node-v20.20.2-linux-x64/bin:$PATH   # Node 20 when host default differs
pnpm install
pnpm db:local            # or docker compose up -d on a Docker host
pnpm db:deploy && pnpm db:seed
pnpm dev
```

Demo accounts unchanged from v1.0; v1.1 flows: `/compare`, report button on vehicle detail, `/admin/reports`, price-drop alerts on `/buyer`.

## II.6 Sign-off

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| Developer / Tech Lead | Senior Dev Skill | v1.1 implementation complete, gates green | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — DriveX v1.1 release signed off** | 2026-12-14 |

---
---

# Part III — DriveX v2.0 Implementation Report (2026-12-15)

- **Release:** `v2.0 — Transaction, Trust & Communication` (additive on accepted `v1.1.0`)
- **Status:** `READY FOR SIGN-OFF`
- **Prepared By:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Upstream:** locked `docs/architecture/` (Architect sign-off 2026-12-14), `docs/planning/brd.md` `BR-18`–`BR-22`

## III.1 Delivered Scope

| Wave | Scope | Status | Evidence |
| :--- | :--- | :--- | :--- |
| `W0` | Additive schema (6 enums, 5 tables, KYC columns), shared contracts, seed fixtures | DONE | `modules/v2-foundation.md` |
| `W1` | KYC gate, escrow/deposit + sandbox webhook + ledger, inspections (`#66`–`#74`, `#78`–`#83`) | DONE | `modules/escrow.md` |
| `W2` | Real-time listing chat (`#75`–`#77` + WS `/chat`) | DONE | `modules/chat.md` |
| `W3` | Dealer funnel `#65`, view tracking (`CH-10`), a11y sweep extensions, release gates | DONE | `modules/hardening-v2.md` |

- **API surface:** 83 business endpoints (`#1`–`#83`, `#65` metrics now implemented) + health + WS `/chat`.
- **Database:** 19 tables (14 v1.1 + 5 v2.0) + `listing_views`; `escrow_ledger_entries` append-only.
- **New modules:** `escrow`, `inspections`, `chat`; Socket.IO single-instance (`ADR-21`).

## III.2 Architecture Conformance

| Area | Result |
| :--- | :--- |
| Additive contracts/envelopes/error codes | Conform |
| Sandbox payment only; no PAN stored | Conform (`DEC-16`) |
| Prisma migrations only; no `db push` | Conform |
| JWT cookie auth incl. WS handshake; no new role | Conform |
| Design tokens/components `SCR-11`…`SCR-14`, `COMP-16`…`COMP-22` | Conform |
| Scope guard (no native/New Car/EMI/full payment) | Conform |

**Approved deviations:** `CH-08` Dev Skill scope, `CH-09` recurring drift-line removal, `CH-10` additive `listing_views` table for funnel `views` (FK cascade).

## III.3 Quality Gate Results

| Gate | Result |
| :--- | :--- |
| `pnpm typecheck` / `lint` / `build` | PASS |
| `pnpm test` | PASS — API 26, web 5 |
| API e2e (fresh DB) | PASS — 56 tests / 12 suites |
| Playwright (fresh DB) | PASS — 32 tests |
| `NFR-11`/`NFR-12`/`NFR-13` | exactly-once webhook, two-context chat, terminal-guard replay — PASS |

## III.4 Known Limitations

- Sandbox payment adapter only; no real provider or card handling.
- Chat is single-instance (no Redis); horizontal scaling deferred to v2.1 (`ADR-21`).
- Inspector result upload is Admin-mediated (no inspector accounts in v2.0).
- Manual WCAG 2.2 AA audit remains a pre-launch follow-up.

## III.5 Run & Demo

```bash
export PATH=/tmp/opencode/node-v20.20.2-linux-x64/bin:$PATH
pnpm install
pnpm db:local            # or docker compose up -d
pnpm db:deploy && pnpm db:seed
pnpm dev
```

Demo: buyer deposits from listing detail (`/deposits/:id`), books inspection there, chats via header **Nhắn tin**; admin uses `/admin/kyc-escrow`; dealer views funnel in seller dashboard **Hiệu quả tin đăng**.

## III.6 Sign-off

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| Developer / Tech Lead | Senior Dev Skill | v2.0 implementation complete, gates green | 2026-12-15 |
| Product Owner / Approver | Repository owner (user) | **Approved — DriveX v2.0 release signed off** | 2026-12-15 |
