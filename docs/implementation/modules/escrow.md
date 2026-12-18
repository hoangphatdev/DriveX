# Module Delivery: escrow (+ inspections, KYC)

## 1. Document Control

- **Module:** `escrow`, `inspections`, KYC (`sellers`/`admin` extension)
- **Delivery Wave:** `W1`
- **Status:** `DONE`
- **Owner:** Full-Stack Developer / Tech Lead (Dev Skill)
- **Last Updated:** `2026-12-14`
- **Related Requirements:** `FT-17`, `FT-18`, `FT-19`, `BR-18`, `BR-19`, `BR-20`, `BR-22`, `FR-18`–`FR-20`, `FR-22`, `NFR-11`, `NFR-13`, `NFR-14`
- **Related Screens / Modals:** `SCR-11`, `SCR-12`, `SCR-14`, `MODAL-05`, `MODAL-06` (booking form inside `SCR-11`)
- **Upstream Contract:** `docs/architecture/api-spec.md` §12 (`#66`–`#74`, `#78`–`#83`), `docs/architecture/database-schema.md` §13

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- Sandbox deposit hold (`POST /listings/:id/deposits`) with 5% clamp (1M–20M VNĐ), 48h expiry, idempotency by key + DB partial unique.
- Escrow release guard (inspection `COMPLETED` only) and reasoned refund, append-only ledger, exactly-once sandbox webhook.
- Inspection booking after `HELD` + structured result submission (Admin-mediated inspector result).
- Dealer KYC lifecycle: submit (dealer), queue/decide (admin, reason on reject); deposit gate `403 KYC_REQUIRED`.
- Frontend: deposit modal on `SCR-02`, `SCR-11`/`SCR-12` deposit+inspection page, buyer Deposits tab, seller KYC card, admin KYC/escrow console.

### 2.2. Explicit Non-Goals

- No real payment provider, no card data, no full purchase payment (`DEC-16`).
- No chat (W2) and no funnel analytics (W3).
- No new role for inspectors (external actor; Admin mediates result upload in v2.0).

---

## 3. API Contract Matrix

| # | Method | Path | Roles | Success | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 66 | POST | `/listings/:id/deposits` | BUYER | 201 | 403 KYC_REQUIRED, 404 LISTING_NOT_PUBLIC, 409 LISTING_ON_HOLD |
| 67 | GET | `/deposits` | BUYER | 200 | 401/403 |
| 68 | GET | `/deposits/:id` | Buyer/Seller owner, Admin | 200 | 403 NOT_RESOURCE_OWNER, 404 |
| 69 | POST | `/deposits/:id/release` | ADMIN | 200 | 409 ESCROW_RELEASE_BLOCKED / DEPOSIT_ALREADY_DECIDED |
| 70 | POST | `/deposits/:id/refund` | ADMIN | 200 | 400 REASON_REQUIRED, 409 |
| 71 | POST | `/payments/webhook` | Sandbox signature | 200 | 401 WEBHOOK_SIGNATURE_INVALID |
| 72 | POST | `/listings/:id/inspections` | Buyer/Seller/Admin | 201 | 409 INSPECTION_NOT_BOOKABLE |
| 73 | GET | `/inspections/:id` | Participants/Admin | 200 | 403/404 |
| 74 | POST | `/inspections/:id/result` | ADMIN | 200 | 409 INSPECTION_ALREADY_DECIDED |
| 78 | GET | `/seller/kyc` | DEALER | 200 | 401/403 |
| 79 | POST | `/seller/kyc/submit` | DEALER | 200 | 409 INVALID_KYC_STATE |
| 80 | GET | `/admin/kyc` | ADMIN | 200 | 403 |
| 81 | POST | `/admin/kyc/:sellerId/decision` | ADMIN | 200 | 400 REASON_REQUIRED |
| 82 | GET | `/admin/escrow` | ADMIN | 200 | 403 |
| 83 | GET | `/admin/escrow/ledger` | ADMIN | 200 | 403 |

---

## 4. Data Model & Transactions

- Uses W0 tables; no new migration in W1.
- **Hold:** listing row locked `FOR UPDATE`; verified-dealer + no-other-HELD checks; deposit + ledger `HOLD` in one tx; P2002 race maps to existing hold / `LISTING_ON_HOLD`.
- **Release:** deposit row locked; requires `COMPLETED` inspection; `RELEASED` + ledger `RELEASE` atomic.
- **Refund/expiry:** reason required (admin) or system reason (expiry, lazy-expired on read/decide paths); ledger `REFUND`.
- **Webhook:** HMAC-SHA256 signature (`PAYMENT_WEBHOOK_SECRET`), unique `gateway_event_id`; duplicate returns `{processed:false, duplicate:true}` without re-applying.

---

## 5. Business Rule Enforcement

| Rule | Enforcement | Test |
| :--- | :--- | :--- |
| `BR-18` | Clamp compute unit-tested; partial unique + row lock; idempotent retry | unit (3) + e2e |
| `BR-19` | Release guard + terminal guard + ledger | e2e (blocked → release → replay 409) |
| `BR-20` | HELD required, future slot, one SCHEDULED (partial unique + pre-check) | e2e |
| `BR-22` | KYC gate in hold tx; decision reason | e2e (PENDING dealer → 403 KYC_REQUIRED) |
| `NFR-11` | Signed webhook exactly-once | e2e (duplicate event no-op) |
| `NFR-13` | Row locks + terminal checks | e2e replay cases |

---

## 6. Frontend Integration

| Screen | Route / Component | Data Source | States |
| :--- | :--- | :--- | :--- |
| `SCR-02` deposit CTA + `MODAL-05` | Listing detail | `POST /listings/:id/deposits` | sandbox copy, KYC error, navigating to deposit page |
| `SCR-11`/`SCR-12` | `/deposits/:id` (`DepositDetailPage`) | deposit + inspection APIs | stepper, booking form, admin result form, errors |
| `SCR-05` Deposits tab | Buyer dashboard | `GET /deposits` | empty/list |
| `SCR-06` KYC card | Seller dashboard | `GET/POST /seller/kyc*` | verified/pending/rejected + resubmit |
| `SCR-14` | `/admin/kyc-escrow` | KYC + escrow admin APIs | queues, reasoned decisions, release/refund |

---

## 7. Test Plan & Evidence

| Command | Result |
| :--- | :--- |
| `pnpm typecheck` | PASS |
| `pnpm lint` | PASS (after removing an unused import) |
| `pnpm build` | PASS — 1629 modules, max JS chunk still ≤312 kB |
| `pnpm test` | PASS — API 8 suites / 26 tests, web 5 tests |
| `pnpm --filter @drivex/api test:e2e` | PASS — 10 suites / 51 tests |
| `pnpm test:e2e` | PASS — 31 Playwright tests (incl. 2 new escrow tests; seller KPI selector scoped to the KPI strip after adding the KYC card) |

**Known warning:** Jest reports a worker force-exit notice from pre-existing open handles; suites still pass.

---

## 8. Definition of Done

- [x] Endpoints `#66`–`#74`, `#78`–`#83` match contract (status/envelope/error codes).
- [x] RBAC + ownership enforced server-side.
- [x] `BR-18`–`BR-20`, `BR-22` implemented and tested.
- [x] UI maps to `SCR-11`/`SCR-12`/`SCR-14` + extensions, responsive sweep green.
- [x] No out-of-scope surface; sandbox-only payments.

---

## 9. Notes & Follow-ups

- **Blockers:** none.
- **Follow-ups:** W2 chat WS; W3 funnel `#65` + release gates.
- **2026-12-19 UI enhancement (`SCR-14` escrow console):** `AdminConsolePage.tsx` now renders one card per deposit with listing title/link, buyer/seller, exact VND amount vs asking-price snapshot, hold countdown with urgency colors, inspection state chip, deposit status, gateway ref and decision reason. Added `HELD`/`RELEASED`/`REFUNDED` filter tabs, a separate two-step reasoned Refund flow, a Release action disabled until the inspection is `COMPLETED` (with the blocking reason shown inline), and a read-only ledger timeline per deposit. Evidence: `pnpm --filter @drivex/web typecheck` PASS, ESLint PASS, `pnpm --filter @drivex/web build` PASS, `pnpm --filter @drivex/web test` PASS (8 tests).

**Completed by:** Senior Full-Stack Engineer / Tech Lead (Dev Skill) — `2026-12-14`
