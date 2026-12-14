# Module Delivery: v2.0 Funnel Analytics & Hardening (W3)

## 1. Document Control

- **Module:** `hardening-v2` (+ funnel metrics in `sellers`)
- **Delivery Wave:** `W3`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-15`
- **Related Requirements:** `FT-16`, `BR-17` (extended), `FR-23`, `BL-24`
- **Related Screens:** Seller dashboard **Analytics** tab (`SCR-06` extension, `COMP-22`)
- **Upstream Contract:** `docs/architecture/api-spec.md` §12.3 (`#65`), §12 (`#66`–`#83`)

---

## 2. Scope & Changes

### 2.1. In Scope

- `GET /seller/listings/:id/metrics` (`#65`, contracted in v1.1, implemented now): views, bookings, deposits held/released/refunded, booking/deposit conversion ratios. Owner-only (`404` otherwise), guest `401`.
- Lightweight view recording on public listing detail (`CH-10`): `listing_views` table; counts non-owner/non-admin public views; viewer key = user id or `anonymous`.
- Seller dashboard Analytics tab rendering the funnel table (no PII).
- Accessibility/overflow sweep extended to `/chat` (buyer) and `/admin/kyc-escrow` (admin) at `375×812`.
- Deterministic Playwright escrow/chat specs (select the verified dealer's listing via API instead of assuming marketplace card order).

### 2.2. Explicit Non-Goals

- No unique-viewer deduplication window (raw event counts in v2.0).
- No chart library; tabular funnel only.
- No change to v1.x metric definitions.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 65 | GET | `/seller/listings/:id/metrics` | INDIVIDUAL_SELLER / DEALER owner | 200 | 401, 404 NOT_FOUND (non-owner) |

Response: `{ listingId, views, bookings, depositsHeld, depositsReleased, depositsRefunded, bookingConversion, depositConversion }` (ratios rounded to 4dp, `0` when views = 0).

---

## 4. Data Model & Migration

- `20261214173846_listing_views`: `listing_views(id, listing_id FK, viewer_key, created_at)`.
- `20261214174616_listing_views_cascade`: FK changed `RESTRICT → CASCADE` (views are ephemeral analytics; the v1.x m4 cleanup deletes test listings). Generated migrations again contained the recurring `DROP INDEX idx_listings_search_trgm` drift line — removed (`CH-09` pattern).
- Deviation recorded as **`CH-10`**: the v2.0 blueprint (§13) defines no view source for the contracted `views` field; this additive table is the minimal source. No v1.x table/enum/endpoint altered.

---

## 5. Test Plan & Evidence (fresh DB per job, as in CI)

| Gate | Result |
| :--- | :--- |
| `pnpm typecheck` / `lint` / `build` | PASS — max JS chunk 312.26 kB |
| `pnpm test` | PASS — API 26 tests, web 5 tests |
| `pnpm --filter @drivex/api test:e2e` (after `migrate reset`) | PASS — 12 suites / 56 tests |
| `pnpm test:e2e` (fresh DB) | PASS — 32 Playwright tests incl. metrics-free escrow/chat journeys and extended sweeps |

**Local-state note:** re-running API e2e against a DB already mutated by previous runs can fail legacy suites (seed-state assumptions, e.g. province counts, `RESERVED` fixtures). CI/CI-equivalent verification uses a fresh DB per job (`migrate reset` locally); this is a pre-existing suite property, not a v2.0 regression.

**Bug found & fixed during W3:** `listing_views` FK `RESTRICT` blocked the legacy m4 cleanup (`carListing.deleteMany`). Switched to `CASCADE` (above); full API suite then passes 56/56 on a fresh DB.

---

## 6. Definition of Done

- [x] `#65` implemented per contract; owner-only visibility tested.
- [x] Views recorded only for public, non-owner/non-admin detail reads.
- [x] Analytics tab renders funnel without PII.
- [x] Sweep covers `/chat` and `/admin/kyc-escrow`.
- [x] All gates green on fresh DBs.

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-15`
