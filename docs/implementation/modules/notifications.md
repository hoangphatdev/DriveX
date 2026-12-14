# Module Delivery: notifications

## 1. Document Control

- **Module:** `notifications`
- **Delivery Wave:** `V3`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-14`
- **Related Requirements:** `FT-09`, `BR-16`, `BR-04`, `BR-11`, `NFR-08`, `FR-16`, `US-18`
- **Related Screens / Components:** `SCR-05` price-drop section, `COMP-12` unread badge in `AppHeader`
- **Upstream Contract:** `docs/architecture/api-spec.md` §10 (`#62`–`#64`), `docs/architecture/database-schema.md` §12, `docs/architecture/tech-stack.md` `ADR-17`, `ADR-18`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `GET /notifications/price-drops`, `GET /notifications/unread-count`, `POST /notifications/price-drops/:id/read` — Buyer-only.
- In-transaction alert generation inside `POST /admin/listings/:id/approve` when an approved price is lower than the saved previous price (`CH-07`/`ADR-18`), with one `approval_event_id` per approval and `ON CONFLICT DO NOTHING` dedupe.
- `COMP-12` badge in the global header and a price-drop section on the buyer dashboard with old → new VND, deep link and "Đã đọc" action.
- Seller edit path stores `previous_asking_price` on critical price changes.

### 2.2. Explicit Non-Goals

- No email, push, WebSocket, Redis, or background worker (`DEC-08`).
- No new notification table — uses V0 `price_drop_alerts`.
- No alert for `Sold`/non-public listings; no duplicate unread alert per approved change.
- No change to v1.0 endpoints `#1`–`#56` response shapes (the new column is internal).
- No prototype edits.

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 62 | `GET` | `/api/v1/notifications/price-drops` | `BUYER` | `200` | `401`, `403` | `{ items, unreadCount }`, max 50 latest |
| 63 | `POST` | `/api/v1/notifications/price-drops/:id/read` | `BUYER` owner | `200` | `401`, `403 ALERT_NOT_OWNED`, `404 NOT_FOUND` | idempotent |
| 64 | `GET` | `/api/v1/notifications/unread-count` | `BUYER` | `200` | `401`, `403` | `{ count }` |

### 3.1. Request / Response Notes

- Money serialized as integer VND (`oldPrice`, `newPrice`); timestamps ISO-8601.
- Ownership checked in the service (not only by role): a Buyer cannot read another Buyer's alert.
- `POST .../read` explicitly returns `200` (not NestJS's default `201`) to match the contract.

---

## 4. Data Model & Migration

- V0 `price_drop_alerts` table + partial unique `uq_alert_unread_per_event`.
- `CH-07` migration `20261214113107_previous_asking_price`: `car_listings.previous_asking_price BIGINT?`.
- Generated migration again contained the recurring raw-index drift line `DROP INDEX idx_listings_search_trgm`; removed before apply (`CH-05` pattern). Index verified present.

### 4.1. Transaction Boundary

- `ListingsService.update`: if a critical price change resets moderation, store current `askingPrice` in `previousAskingPrice`.
- `AdminService.approveListing`: inside the existing `$transaction` with `car_listings FOR UPDATE`, if `previousAskingPrice > askingPrice`, load wishlist buyer IDs, `createMany` alerts with a single `approvalEventId` and `skipDuplicates`, then clear `previousAskingPrice`. Commit is atomic with the approval.
- Rollback of approval rolls back alerts; no post-commit job.

---

## 5. Business Rule Enforcement

| Rule | Trigger / Condition | Enforcement Location | Error Code | Test |
| :--- | :--- | :--- | :--- | :--- |
| `BR-16` | Approved price decrease on wishlisted listing | Admin approve transaction + partial unique | — | API e2e (price edit → approve → alert) |
| `BR-04` | Price edit re-moderation before alert | `ListingsService.update` critical diff | `INVALID_LISTING_STATE` on replay | API e2e |
| `BR-11` | `Sold` wishlist item retained, no alert | Service/query guard in approve | — | schema + e2e |
| Ownership | Read another buyer's alert | Service check | `ALERT_NOT_OWNED` | unit |

---

## 6. Frontend Integration

| Screen / Component | Route / Component | Data Source | States Covered |
| :--- | :--- | :--- | :--- |
| `SCR-05` price-drop section | Buyer dashboard wishlist tab | `GET /notifications/price-drops` | empty / list / unread "Mới" / read / deep link |
| `COMP-12` badge | `AppHeader` buyer nav + profile link | `GET /notifications/unread-count` | hidden at 0, count visible when >0 |

- Uses existing tokens (`bg-primary-50`, `text-emerald-600`, `tabular`, `border-line`) and `formatVndExact`; no new design system.
- Existing Playwright responsive sweep still passes with the new section/badge.

---

## 7. Test Plan & Evidence

### 7.1. Unit Tests

| Test | Expected |
| :--- | :--- |
| maps alerts with integer VND + unread count | `765000000 → 735000000`, count 1 |
| mark read | status `READ`, `readAt` set |
| other buyer's alert | `403 ALERT_NOT_OWNED` |
| already read | idempotent, same `readAt` |

### 7.2. Integration / API Tests

| Scenario | Expected |
| :--- | :--- |
| Seller PATCH price (decrease) | `200`, listing `PENDING_APPROVAL` |
| Admin approve | `200`, alert created for watcher |
| Buyer list/count | alert with correct old/new price; count increased |
| Seller on buyer endpoint | `403` |
| Buyer mark read twice | `200` both times; count returns to baseline |
| Guest | `401` |

### 7.3. Performance (`NFR-08`)

- Measured **43 ms** from Admin approve response to alert being visible in the buyer's list (target ≤ 60 s).

### 7.4. Commands & Results

| Command | Result |
| :--- | :--- |
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS |
| `pnpm build` | PASS (1626 modules, 506.23 kB JS / gzip 140.39 kB — chunk-size warning retained for V4) |
| `pnpm test` | PASS — API 7 suites / 23 tests, web 3 files / 5 tests |
| `pnpm --filter @drivex/api test:e2e` | PASS — 8 suites / 46 tests |
| `pnpm test:e2e` | PASS — 25 Playwright tests incl. 1 new notification test |

---

## 8. Definition of Done

- [x] Endpoints `#62`–`#64` match method/path/status/envelope/error codes.
- [x] RBAC + ownership enforced server-side; non-Buyer `403`.
- [x] `BR-16`, `BR-04`, `BR-11` enforced and tested.
- [x] UI: header badge + buyer dashboard alert list with deep link and read action.
- [x] Additive migration committed; no `db push`; no out-of-scope dependency.
- [x] All quality gates green.

---

## 9. Notes, Blockers & Follow-ups

- **Blockers:** none.
- **Approved deviations:** `CH-07` / `ADR-18` (new nullable price column), recurring raw-index drift line removed from generated migration (`CH-05`).
- **Test fixes:** existing `e2e/discovery.spec.ts` wishlist assertions were scoped to the wishlist card because alert rows now also display listing titles.
- **Follow-ups:** V4 hardening: full WCAG sweep, Docker image-size budget, JS chunk-size warning, final release report and sign-off.

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-14`
