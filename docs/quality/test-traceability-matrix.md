# QA Test Traceability Matrix: DriveX v1.0 Baseline Audit

## 1. Document Control

- **Target Version:** `v1.0 MVP`
- **Release Commit:** `1c96dc5`; **Audit HEAD:** `39c4a90`
- **Status:** `PHASE_3_EXECUTED (2026-12-11)`
- **Prepared By:** Senior QA Engineer & Test Lead
- **Last Updated:** `2026-12-11`
- **Upstream Sources:** `docs/planning/brd.md`, `docs/planning/traceability-matrix.md`, `docs/architecture/api-spec.md`, `docs/architecture/database-schema.md`, `docs/design/screen-spec.md`

> **Reading guide:** Phase 1 audit statuses are retained where Phase 3 did not change them. Phase 3 (2026-12-11) re-executed all suites on HEAD `39c4a90` + QA changes and added `m4-transactions-admin.e2e-spec.ts` and Playwright booking/admin cases; rows updated below reflect that execution. `EVIDENCED — NOT RE-RUN` on untouched rows means historical evidence was inventoried but not re-executed in Phase 3. Defect IDs refer to `docs/quality/defect-log.md` §3.1 for current dispositions.

### Inventory

- Automated test files: **17** (API unit 4, web 3, API e2e 5, Playwright 5)
- Automated test cases: **63** (API unit 11, web 5, API e2e 34, Playwright 13)
- API spec endpoints: **56** (+ `GET /health` implemented outside the catalog)

---

## 2. Functional Requirements

| Requirement | Endpoint / Screen | Test Level | Existing Test File / Case | Audit Status | Evidence / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `FR-01` | `#1–#4` auth, `SCR-04` | API e2e + Playwright | `m1-auth.e2e-spec.ts` (register, duplicates, dealer fields, login, refresh rotation/reuse, logout); `e2e/auth.spec.ts` | `EVIDENCED — NOT RE-RUN` (partial: rate-limit and cookie `Secure` in prod not asserted) | `auth.md` §7 |
| `FR-02` | `#5–#7` `/me`, `SCR-04` | API e2e + Playwright | `m1-auth.e2e-spec.ts` (profile update, role-change block, duplicate phone, password change) | `EVIDENCED — NOT RE-RUN` | `users.md` §7 |
| `FR-03` | `#8–#9` storefront, `SCR-03` | API e2e + Playwright | `m1-auth.e2e-spec.ts` storefront cases; `e2e/auth.spec.ts` dealer storefront | `EVIDENCED — NOT RE-RUN` | `sellers.md` §7 |
| `FR-04` | `#18–#24` media/listings, `SCR-07` | Unit + API e2e + Playwright | `image-validation.spec.ts`; `m2-inventory.e2e-spec.ts`; `e2e/seller.spec.ts` form case | `PARTIAL — NOT RE-RUN` (many DTO boundaries untested; browser upload/create journey untested) | `DEF-002` residual |
| `FR-05` | `#23–#27` lifecycle, `SCR-06`, `MODAL-03` | API e2e + Playwright (read-only) | `m2-inventory.e2e-spec.ts` reserve/unreserve/sold cases; `e2e/seller.spec.ts` dashboard case (no action clicks) | `PARTIAL — NOT RE-RUN` | `DEF-002` |
| `FR-06` | `#15` search, `SCR-01` | API e2e + Playwright | `m3-discovery.e2e-spec.ts` exclusion/keyword case; `e2e/discovery.spec.ts` guest search | `PARTIAL — NOT RE-RUN` (filter/sort/empty-state matrix thin) | — |
| `FR-07` | `#16–#17` detail/estimator, `SCR-02` | Unit + API e2e + Playwright | `on-road-cost.service.spec.ts`; `m3-discovery.e2e-spec.ts`; `e2e/discovery.spec.ts` | `EVIDENCED — NOT RE-RUN` | `discovery.md` |
| `FR-08` | `#28–#30` wishlist, `SCR-01/02/05` | API e2e + Playwright | `m3-discovery.e2e-spec.ts`; `e2e/discovery.spec.ts` wishlist case | `EVIDENCED — NOT RE-RUN` (sold-item persistence not asserted) | `wishlist.md` |
| `FR-09` | `#31–#33` booking, `SCR-02`, `MODAL-01`, `SCR-05` | API e2e + Playwright | `m4-transactions-admin.e2e-spec.ts` (guard/phone/date/duplicate/race/cancel); `e2e/bookings-admin.spec.ts` booking→cancel | `EVIDENCED — Phase 3 PASS` | `DEF-001` verified |
| `FR-10` | `#34–#37` seller appointments, `SCR-06` Tab 2, `MODAL-02` | API e2e + Playwright | `m4-transactions-admin.e2e-spec.ts` seller list/confirm/decline/complete; `SellerDashboardPage` Tab 2 + decline modal; Playwright tab render | `EVIDENCED — Phase 4` (browser action clicks API-verified, not driven) | `DEF-003` verified |
| `FR-11` | `#38–#42` admin moderation, `SCR-08` | API e2e + Playwright | `m4-transactions-admin.e2e-spec.ts` summary/list/detail/approve/reject; drawer UI + Playwright open | `EVIDENCED — Phase 4` | `DEF-004` verified |
| `FR-12` | `#43–#56` master data/fees, `SCR-09` | API e2e + Playwright | `m4-transactions-admin.e2e-spec.ts` makes/models/body-types/provinces/fees; four-tab console + Playwright tab render | `EVIDENCED — Phase 4` | `DEF-004` verified |

---

## 3. Business Rules

| Rule | Existing Verification | Audit Status | Residual Gap |
| :--- | :--- | :--- | :--- |
| `BR-01` | `m1-auth` storefront public-only case; `m3-discovery` search exclusion + detail `canBook`/private `403`; Playwright storefront/discovery | `EVIDENCED — NOT RE-RUN` | Owner/admin private-detail success paths not asserted |
| `BR-02` | `m2-inventory` (draft/submit photo count, year floor, model/make mismatch, media size/type/count); `image-validation.spec.ts` | `PARTIAL — NOT RE-RUN` | Blank title/legal, price `0`, ODO `-1`, year `current+1`, inactive refs, duplicate primary/sortOrder |
| `BR-03` | `m2-inventory` sequential quota on submit + unreserve; `m4-transactions-admin` admin-approve quota (sequential + parallel race → exactly 3 `AVAILABLE`, DB-asserted) | `EVIDENCED — Phase 3 PASS` | Dealer approve-uncapped path not explicitly asserted |
| `BR-04` | `m2-inventory` non-critical stays live, price change resets, under-review `409`, sold `409` | `PARTIAL — NOT RE-RUN` | Image-set critical change, `RESERVED` edit, rejected→resubmit paths |
| `BR-05` | `m4-transactions-admin` decline + reject with blank/whitespace (`400 REASON_REQUIRED`) and valid reasons persisted | `EVIDENCED — Phase 3 PASS` | Seller decline browser modal missing with SCR-06 Tab 2 (`DEF-003`) |
| `BR-06` | `on-road-cost.service.spec.ts` (formula + fallback); `m3-discovery` endpoint case | `EVIDENCED — NOT RE-RUN` | Province-switch fee tiers at API level thin |
| `BR-07` | `m4-transactions-admin` guard matrix (guest/seller/reserved/sold/past-phone), sequential duplicate, parallel race `[201,409]` + DB count `1`; Playwright booking→cancel | `EVIDENCED — Phase 3 PASS` | Exact slot-boundary instant (slot start == now) not asserted |
| `BR-08` | `m2-inventory` `PENDING` cascade; `m4-transactions-admin` cascade with one `CONFIRMED` + one `PENDING` → both `CANCELLED`/`Vehicle has been sold`/`SYSTEM`, DB active count `0` | `EVIDENCED — Phase 3 PASS` | Simultaneous book-vs-sold race not directly raced (lock + separate races covered) |
| `BR-09` | `m1-auth` (duplicates, dealer fields, `ADMIN` self-register, role immutability, password rules); Playwright auth | `EVIDENCED — NOT RE-RUN` | Rate limiting not asserted |
| `BR-10` | `m4-transactions-admin` master-data case: deactivated make/model/body-type hidden from public catalog, historical listing detail still resolves body type, `DELETE` admin routes return `404` | `EVIDENCED — Phase 3 PASS` | — |
| `BR-11` | `m3-discovery` buyer-only/eligible/idempotent wishlist case; Playwright wishlist | `EVIDENCED — NOT RE-RUN` | Sold wishlist item persistence/UI badge not asserted |
| `BR-12` | `formatters.test.ts`, `CarCard.test.tsx`, `StatusBadge.test.tsx` | `EVIDENCED — NOT RE-RUN` | Visual/table contexts only spot-checked historically |

---

## 4. Non-Functional Requirements

| Requirement | Verification Found | Audit Status | Evidence / Defect |
| :--- | :--- | :--- | :--- |
| `NFR-01` | 10,000-listing dataset + `EXPLAIN (ANALYZE, BUFFERS)` + live API timings | `EVIDENCED — Phase 3 PASS (local)` | `docs/quality/performance-report.md` (`DEF-005` verified) |
| `NFR-02` | Mobile-viewport (`375×812`) marketplace no-overflow Playwright case | `PARTIAL` | Full screen/a11y sweep still missing (`DEF-006`) |
| `NFR-03` | RBAC/ownership denials across M1–M4 suites incl. bookings/admin | `PARTIAL — Phase 3 PASS (core)` | Residual: `GET /admin/body-types`, `PATCH /admin/provinces/:id` not directly asserted; rate limiting not asserted |
| `NFR-04` | `BR-08` cascade with `PENDING`+`CONFIRMED`, DB zero-active assertion | `EVIDENCED — Phase 3 PASS` | See `BR-08` residual |
| `NFR-05` | `image-validation.spec.ts` + `m2-inventory` upload cases (magic bytes, `>5MB`, `>15` files, attached-delete) | `EVIDENCED — NOT RE-RUN` | `media.md` §7 |
| `NFR-06` | Formatter unit tests; `search-text.spec.ts` diacritics; `BR-07` future/past slot tests (`Asia/Ho_Chi_Minh` conversion in service) | `PARTIAL — Phase 3 PASS (core)` | Exact slot-start boundary instant not asserted |

---

## 5. Endpoint Traceability (Summary by Catalog Range)

| Endpoints | Surface | API Test Evidence | Audit Status |
| :--- | :--- | :--- | :--- |
| #1–#4 | Auth register/login/refresh/logout | `m1-auth.e2e-spec.ts` | `EVIDENCED — NOT RE-RUN` |
| #5–#7 | `/me` profile/password | `m1-auth.e2e-spec.ts` | `EVIDENCED — NOT RE-RUN` |
| #8–#9 | Seller storefront + inventory | `m1-auth.e2e-spec.ts` | `EVIDENCED — NOT RE-RUN` |
| #10–#14 | Public catalog | `smoke.e2e-spec.ts`, `m1-auth.e2e-spec.ts` | `EVIDENCED — NOT RE-RUN` |
| #15–#17 | Public search/detail/estimator | `m3-discovery.e2e-spec.ts`, `on-road-cost.service.spec.ts` | `EVIDENCED — NOT RE-RUN` |
| #18–#19 | Media upload/delete | `m2-inventory.e2e-spec.ts`, `image-validation.spec.ts` | `EVIDENCED — NOT RE-RUN` |
| #20–#27 | Seller inventory lifecycle | `m2-inventory.e2e-spec.ts` | `PARTIAL — NOT RE-RUN` (no races) |
| #28–#30 | Wishlist | `m3-discovery.e2e-spec.ts` | `EVIDENCED — NOT RE-RUN` |
| #31–#33 | Buyer appointments | `m4-transactions-admin.e2e-spec.ts`; `e2e/bookings-admin.spec.ts` | `EVIDENCED — Phase 3 PASS` |
| #34–#37 | Seller appointments | `m4-transactions-admin.e2e-spec.ts` (API) | `EVIDENCED (API)`; UI missing (`DEF-003`) |
| #38–#42 | Admin moderation | `m4-transactions-admin.e2e-spec.ts`; `e2e/bookings-admin.spec.ts` (load/guard) | `EVIDENCED (API)`; drawer UI gap (`DEF-004`) |
| #43–#56 | Admin master data & fees | `m4-transactions-admin.e2e-spec.ts` (incl. #49 GET body-types, #54 PATCH province); Playwright master tabs | `EVIDENCED — Phase 4` |
| Health | `GET /health` | `smoke.e2e-spec.ts` | `EVIDENCED — NOT RE-RUN` |

**Endpoint coverage after Phase 3 + UI fix:** **56 / 56** catalog endpoints are exercised by API e2e and/or Playwright (**100%**), including direct assertions for #49 and #54 added in Phase 4. Negative role/state depth is included for bookings/admin core paths in the M4 suite.

---

## 6. Screen & Modal Traceability

| Screen / Modal | Route / Component | Automated Evidence | Audit Status |
| :--- | :--- | :--- | :--- |
| `SCR-01` | `/` `MarketplacePage` | `e2e/discovery.spec.ts` guest search/detail | `PARTIAL` (no filter/sort/empty-state journey) |
| `SCR-02` | `/listings/:id` `ListingDetailPage` | `e2e/discovery.spec.ts` detail/estimator; `e2e/bookings-admin.spec.ts` booking modal submit | `PARTIAL` (Sold/Reserved CTA browser states untested) |
| `SCR-03` | `/sellers/:sellerId` `StorefrontPage` | `e2e/auth.spec.ts` dealer storefront | `EVIDENCED — NOT RE-RUN` |
| `SCR-04` | `/auth`, `/profile` | `e2e/auth.spec.ts` (3 cases) | `EVIDENCED — NOT RE-RUN` |
| `SCR-05` | `/buyer` `BuyerDashboardPage` | `e2e/discovery.spec.ts` wishlist; `e2e/bookings-admin.spec.ts` appointments tab + cancel | `EVIDENCED — Phase 3 PASS` |
| `SCR-06` | `/seller` `SellerDashboardPage` | `e2e/seller.spec.ts` KPI/inventory; `e2e/bookings-admin.spec.ts` appointments tab | `EVIDENCED — Phase 4` (Tab 2 implemented; action clicks API-verified) |
| `SCR-07` | `/seller/listings/new`, `/:id/edit` | `e2e/seller.spec.ts` validation/model-filter case | `PARTIAL` (upload + create/submit browser journey untested) |
| `SCR-08` | `/admin` `AdminModerationPage` | `e2e/bookings-admin.spec.ts` guard/load + drawer open | `EVIDENCED — Phase 4` (drawer implemented) |
| `SCR-09` | `/admin/master-data` `AdminMasterDataPage` | `e2e/bookings-admin.spec.ts` four-tab render | `EVIDENCED — Phase 4` (console implemented) |
| `MODAL-01` | Booking modal in `ListingDetailPage` | `e2e/bookings-admin.spec.ts` submit success | `EVIDENCED — Phase 3 PASS` |
| `MODAL-02` | Admin reject modal; seller decline modal in `SellerDashboardPage` | API covered in M4 suite; both modals implemented | `PARTIAL` (not browser-driven with generated data) |
| `MODAL-03` | Sold-confirm in `SellerDashboardPage` | API-side covered in `m2-inventory`; modal not clicked in Playwright | `PARTIAL` |

---

## 7. Coverage Summary

| Inventory | Total | Evidenced (historical) | Partial | Missing |
| :--- | ---: | ---: | ---: | ---: |
| Functional requirements | 12 | 9 (`FR-01/02/03/07/08/09/10/11/12`) | 3 (`FR-04/05/06`) | 0 |
| Business rules | 12 | 10 (`BR-01/03/05/06/07/08/09/10/11/12`) | 2 (`BR-02/04`) | 0 |
| Non-functional | 6 | 3 (`NFR-01/04/05`) | 3 (`NFR-02/03/06`) | 0 |
| Catalog endpoints | 56 | 56 exercised (API and/or Playwright) | — | 0 |
| Screens/modals | 12 | 7 (`SCR-03/04/05/06/08/09`, `MODAL-01`) | 5 (`SCR-01/02/07`, `MODAL-02/03`) | 0 |

**Unresolved gaps:** see `docs/quality/defect-log.md` §3.2 (`DEF-006` responsive/a11y sweep open; all other defects verified/fixed).

---
---

# Part II — QA Traceability Matrix: DriveX v2.0 (2026-12-15)

- **Target Version:** `v2.0.0` · **Target Commit:** `main @ 0cebb65`
- **Status:** `EXECUTED — Phase 3 executed 2026-12-15 on fresh DB (see release-gate Part II)`
- **Prepared By:** Senior QA Engineer & Test Lead

> Status values: `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `N/A`. Rows below are `NOT RUN` until Phase 3 executes them on a fresh DB. QA-added cases are marked `QA+`.

## 2. v2.0 Functional & Business-Rule Traceability

| Requirement | Summary | Endpoint / Screen | Test Level | Case / Test File | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FR-18` / `BR-18` | Deposit hold 5% clamp, 48h, idempotent | `#66`–`#68`, `MODAL-05`, `SCR-11` | Unit + API + E2E | `escrow.service.spec`, `w1-escrow-inspection`, `escrow.spec` | Clamp maths; one `HELD`; retry returns same | PASS |
| `FR-19` / `BR-19` | Release guard + ledger + refund | `#69`–`#71`, `#82`–`#83`, `SCR-14` | API + E2E | `w1-escrow-inspection` | Blocked → released after PASS; replay `409`; webhook duplicate no-op | PASS |
| `FR-20` / `BR-20` | Inspection booking/result | `#72`–`#74`, `SCR-12`, `MODAL-06` | API + E2E | `w1-escrow-inspection`; `QA+` negative cases | Book needs `HELD`; result terminal once | PASS |
| `FR-21` / `BR-21` | Real-time listing chat | `#75`–`#77` + WS, `SCR-13` | Unit + API + E2E | `chat.service.spec`, `w2-chat`, `chat.spec` | Participant-only; persist-before-broadcast; closed on Sold | PASS |
| `FR-22` / `BR-22` | Dealer KYC gate | `#78`–`#81`, `SCR-14`, `SCR-06` card | API + E2E | `w1` (gate/queue); `QA+` submit/decide cases | Unverified → `403`; reject needs reason | PASS |
| `FR-23` / `BR-17` ext. | Funnel analytics | `#65`, `SCR-06` Analytics | API + E2E | `w3-metrics` | Owner-only; views increment on public detail | PASS |
| `BR-01`–`BR-17` (regression) | v1.0/v1.1 rules unchanged | `#1`–`#64` | Unit + API + E2E | m1–m4, v1–v4 suites | No regression on fresh DB | PASS |

## 3. v2.0 Non-Functional Traceability

| Requirement | Verification | Pass Criteria | Status |
| :--- | :--- | :--- | :--- |
| `NFR-07` comparison `<500ms` | API e2e timing sample | <500ms (sample limits recorded) | PASS |
| `NFR-08` alert `≤60s` | Approve→list timing in e2e | ≤60s | PASS |
| `NFR-09` responsive/a11y | Playwright sweep incl. `/chat`, `/admin/kyc-escrow` | names/alt/no-overflow at 375px | PASS |
| `NFR-11` webhook exactly-once | Duplicate signed event | second = duplicate no-op | PASS |
| `NFR-12` chat reliability | Two-context Playwright exchange | both directions visible live | PASS |
| `NFR-13` escrow concurrency | `QA+` parallel hold/release race | exactly 1 terminal outcome | PASS |
| `NFR-14` audit/no-PAN | Schema/API inspection + tests | append-only ledger; no PAN fields | PASS |

## 4. v2.0 Endpoint Traceability (summary)

| # | Method & Path | Roles | Success | Negative | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 65 | `GET /seller/listings/:id/metrics` | Owner seller | funnel counts | non-owner 404, guest 401 | PASS |
| 66 | `POST /listings/:id/deposits` | Buyer | `HELD` | KYC 403, on-hold 409, unauth 401 | PASS |
| 67–68 | `GET /deposits[/:id]` | Buyer; participants/Admin | list/detail | cross-owner 403 | PASS |
| 69–70 | `POST /deposits/:id/release|refund` | Admin | RELEASED/REFUNDED | guard 409, reason 400 | PASS |
| 71 | `POST /payments/webhook` | Sandbox signature | processed once | bad signature 401, duplicate no-op | PASS |
| 72–74 | Inspections | Participants/Admin | booked/completed | not-bookable 409, decided 409 (`QA+`) | PASS |
| 75–77 | Chat REST | Buyer/participants | thread/messages | non-participant 403, unauth 401 | PASS |
| WS | `/chat` namespace | cookie JWT | send/read broadcast | bad token disconnect (`QA+`) | PASS |
| 78–81 | KYC | Dealer/Admin | submit/decide | reason 400 (`QA+`) | PASS |
| 82–83 | Admin escrow/ledger | Admin | queue/ledger | buyer 403 | PASS |

## 5. v2.0 Screen Traceability

| Screen | Route | States to Verify | Status |
| :--- | :--- | :--- | :--- |
| `SCR-11` Deposit & Escrow | `/deposits/:id` | held countdown, stepper, sandbox copy | PASS |
| `SCR-12` Inspection | section of `/deposits/:id` | booking form, result, trust badge gate | PASS |
| `SCR-13` Chat | `/chat`, `/chat/:id` | list/thread, closed banner, error | PASS |
| `SCR-14` KYC & Escrow | `/admin/kyc-escrow` | queues, reasoned decisions | PASS |
| `MODAL-05/06` | deposit/inspection modals/flows | validation, submitting, error | PASS |

## 6. Coverage Summary (executed 2026-12-15)

| Inventory | Total | PASS | FAIL | NOT RUN | Gaps |
| :--- | ---: | ---: | ---: | ---: | :--- |
| Requirements v2.0 (`FR-18…23`, `BR-18…22`, `NFR-11…14`) | 19 | 19 | 0 | 0 | `DEF-015` limitation only |
| Endpoints v2.0 (`#65`–`#83` + WS) | 20 | 20 | 0 | 0 | — |
| Screens/modals v2.0 | 6 | 6 | 0 | 0 | — |

**Executed totals:** unit API 30 tests + web 5; API e2e **61 tests / 14 suites** (incl. QA-added `qa-v2-gaps` 3 + `qa-ws` 2); Playwright **32 tests**. Evidence: `release-gate.md` Part II.

**Unresolved gaps:** `DEF-015` raw view counting (Low, accepted limitation).
