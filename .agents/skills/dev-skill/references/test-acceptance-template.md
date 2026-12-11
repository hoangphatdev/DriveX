# Test & Acceptance Plan: DriveX MVP

## 1. Document Control

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Plan Version:** `v1.0`
- **Status:** `DRAFT | APPROVED | EXECUTED`
- **Prepared By:** Full-Stack Developer / Tech Lead
- **Executed On:** `[YYYY-MM-DD]`
- **Environment:** `[Local Docker / Staging]`
- **Upstream Contracts:**
  - `docs/planning/brd.md` (`BR-01`–`BR-12`, `NFR-01`–`NFR-06`)
  - `docs/architecture/api-spec.md` (endpoints, envelopes, error codes)
  - `docs/architecture/database-schema.md` (constraints, indexes, seed)
  - `docs/design/screen-spec.md` (`SCR-01`–`SCR-09`, `MODAL-01`–`MODAL-03`)

---

## 2. Test Strategy & Environments

| Layer | Tool | Scope |
| :--- | :--- | :--- |
| Unit | Jest (API), Vitest (web) | Services, validators, formatters, state transitions |
| Integration | Jest + Supertest | Endpoints, RBAC, validation, DB constraints, transactions |
| E2E | Playwright | Critical user journeys across web + API + DB |
| Performance | PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` | Public search with 10,000 listings |
| Manual/visual | Browser | Responsive (`1440×900`, `375×812`), accessibility, copy/status badges |

### 2.1. Environments

| Environment | Database | Purpose |
| :--- | :--- | :--- |
| Local | PostgreSQL 16 via Docker Compose | Development + automated tests |
| CI | Ephemeral PostgreSQL 16 | Repeatable gates |
| Staging/Demo | Managed PostgreSQL 16 | Release verification (optional) |

---

## 3. Test Data & Seed Accounts

- Seed is idempotent and runs with `pnpm --filter api prisma db seed`.
- Master data mirrors `database-schema.md` §8 (provinces + fees, makes/models/body types).
- Demo account per role:

| Role | Email | Password | Purpose |
| :--- | :--- | :--- | :--- |
| `BUYER` | `buyer@drivex.vn` | `[dev-only]` | Wishlist, booking, cancel |
| `INDIVIDUAL_SELLER` | `seller@drivex.vn` | `[dev-only]` | Listing CRUD, quota, appointments |
| `DEALER` | `dealer@drivex.vn` | `[dev-only]` | Uncapped inventory |
| `ADMIN` | `admin@drivex.vn` | `[dev-only]` | Moderation, master data, fees |

- Include fixtures for: `AVAILABLE`, `RESERVED`, `SOLD`, `PENDING_APPROVAL`, `REJECTED`, `DRAFT` listings; appointments in every valid state; wishlist with a sold item.
- Never use production credentials or real customer data.

---

## 4. Business Rule Acceptance Matrix

| Rule | Acceptance Scenario | Type | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| `BR-01` | Public search/storefront with mixed statuses | Integration | Only `AVAILABLE`/`RESERVED` returned; `SOLD` detail readable with banner; private detail blocked | `[ ]` |
| `BR-02` | Submit listing with each missing/invalid field; 2 or 16 photos; 6 MB file; year 1989 | Integration | `400`/`422` with field errors; valid listing succeeds; draft can be incomplete | `[ ]` |
| `BR-03` | Individual seller with 3 `AVAILABLE` submits/approves a 4th; two concurrent approvals | Integration | `409` quota error; exactly 3 available after race; dealer uncapped | `[ ]` |
| `BR-04` | Edit non-critical fields vs critical fields on `AVAILABLE`; edit `SOLD` | Integration | Non-critical stays `AVAILABLE`; critical resets to `PENDING_APPROVAL`; sold returns `409 LISTING_LOCKED` | `[ ]` |
| `BR-05` | Reject listing / decline appointment with blank, whitespace, valid reason | Integration | Blank/whitespace `400`; valid reason persisted and exposed | `[ ]` |
| `BR-06` | Estimator for each province; missing fee row; compare formula | Unit + integration | Itemized integer VND; `2%` tax; fallback + `fallbackApplied` + disclaimer | `[ ]` |
| `BR-07` | Book `RESERVED`/`SOLD`; past date; invalid phone; duplicate booking; two parallel bookings | Integration | `400`/`403`/`409` as documented; exactly one active booking under race | `[ ]` |
| `BR-08` | Mark `AVAILABLE`/`RESERVED` as `SOLD` with `PENDING` + `CONFIRMED` appointments | Integration | Atomic `SOLD` + all appointments `CANCELLED`, reason `"Vehicle has been sold"`, zero orphans | `[ ]` |
| `BR-09` | Register buyer/seller/dealer; duplicate email/phone; cross-role API calls; password change | Integration | Roles immutable; dealership fields required; duplicate `409`; cross-role `403`; password rules enforced | `[ ]` |
| `BR-10` | Attempt hard delete; deactivate a make/model/body/province/fee | Integration | No delete route; `PATCH isActive=false`; hidden from new forms/filters; historical listing resolves | `[ ]` |
| `BR-11` | Buyer add/remove duplicate; seller/admin attempt; wishlist sold item | Integration | Buyer-only; add idempotent `200`; sold item remains with badge | `[ ]` |
| `BR-12` | Card vs detail vs table formatting; ODO; zero/1B boundaries | Unit + visual | Compact `triệu/tỷ` on cards; exact VND on detail/tables; `vi-VN` ODO; `tabular-nums` | `[ ]` |

---

## 5. Non-Functional Verification Matrix

| NFR | Verification | Pass Criteria | Evidence | Status |
| :--- | :--- | :--- | :--- | :--- |
| `NFR-01` Search performance | Seed 10k listings; run public search with representative filters/sorts; `EXPLAIN (ANALYZE, BUFFERS)` | p95 `< 500 ms`; indexes used; no sequential scan on public listing search | `[query plan + timing]` | `[ ]` |
| `NFR-02` Responsive usability | Playwright/manual at `1440×900` and `375×812` for all screens/modals | Zero horizontal overflow; mobile drawer/sticky CTA usable | `[screenshots]` | `[ ]` |
| `NFR-03` Security & RBAC | Full role × endpoint matrix; token handling; cookie flags; rate limit | `401` unauthenticated; `403` cross-role/owner; no JS-readable token; limits enforced | `[matrix results]` | `[ ]` |
| `NFR-04` Transactional integrity | Concurrency test for sale cascade | `0` `PENDING`/`CONFIRMED` appointments on `SOLD` listings | `[test output]` | `[ ]` |
| `NFR-05` Media hygiene | Malformed, oversized, wrong MIME, wrong count uploads | `100%` rejected with documented codes; no orphan attached asset | `[test output]` | `[ ]` |
| `NFR-06` Localization | VND/ODO formatting and timezone-sensitive booking validation | `100%` formatted consistently; `Asia/Ho_Chi_Minh` future-date logic | `[unit + visual]` | `[ ]` |

---

## 6. API Contract & RBAC Matrix

Complete for every endpoint in `api-spec.md` §2.

| Endpoint | Guest | Buyer | Individual Seller | Dealer | Admin | Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `POST /auth/register` | `201` | `201` | `201` | `201` | `201` | Public |
| `GET /listings` | `200` | `200` | `200` | `200` | `200` | Public visibility |
| `POST /listings` | `401` | `403` | `201` | `201` | `403` | Seller-only |
| `POST /listings/:id/appointments` | `401` | `201` | `403` | `403` | `403` | Buyer-only, `BR-07` |
| `POST /admin/listings/:id/approve` | `401` | `403` | `403` | `403` | `200` | Admin-only |
| `[endpoint]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |

Checks:

- [ ] `401` for missing/expired access token.
- [ ] `403 FORBIDDEN_ROLE` for authenticated wrong role.
- [ ] `403 NOT_RESOURCE_OWNER` for cross-owner access.
- [ ] Success only for documented roles.
- [ ] Response envelope, `meta`, `requestId`, and error codes match exactly.
- [ ] Refresh rotation/reuse revocation and logout tested.

---

## 7. Critical Concurrency & Transaction Tests

| ID | Scenario | Expected |
| :--- | :--- | :--- |
| `C-01` | Two concurrent `SUBMIT`/`APPROVE` requests for an individual seller at the 3-listing boundary | Exactly 3 `AVAILABLE`; loser receives `409` (`BR-03`) |
| `C-02` | Two concurrent bookings for the same buyer + listing | Exactly 1 success; 1 × `409 DUPLICATE_ACTIVE_BOOKING` (`BR-07`) |
| `C-03` | Mark `SOLD` while a booking request is in flight | No booking remains `PENDING`/`CONFIRMED` on `SOLD`; cascade atomic (`BR-08`) |
| `C-04` | Refresh token reuse | `401 REFRESH_TOKEN_REUSED`; token family revoked |
| `C-05` | Duplicate wishlist add | `200` idempotent; one row |

---

## 8. End-to-End Scenarios

| ID | Scenario | Steps | Expected |
| :--- | :--- | :--- | :--- |
| `E2E-01` | Guest discovery | Open home → filter by make/price/year/ODO → sort → open detail → estimate on-road cost | Results correct; estimator breakdown + disclaimer; no login required |
| `E2E-02` | Buyer wishlist & booking | Login buyer → save vehicle → open wishlist → book future slot → view appointment | Wishlist persists; booking `PENDING`; invalid/reserved/sold bookings blocked |
| `E2E-03` | Seller listing lifecycle | Login seller → create draft → upload 3–15 photos → submit → edit critical field → view status | Validation works; submission `PENDING_APPROVAL`; critical edit returns to review |
| `E2E-04` | Admin moderation | Login admin → open queue → inspect → approve one / reject one with reason | Approved becomes `AVAILABLE`; rejected shows reason; quota respected |
| `E2E-05` | Atomic sale cascade | Seller marks `SOLD`; buyer checks appointment | Listing gone from default search; appointments `CANCELLED` with system reason |
| `E2E-06` | Master data & fees | Admin deactivates a make/province fee update; seller/buyer refresh | Inactive hidden from new forms/filters; estimator uses updated fee |

---

## 9. UI, Responsive & Accessibility Checks

- [ ] All `SCR-01`–`SCR-09` and `MODAL-01`–`MODAL-03` implemented.
- [ ] Status badges: `DRAFT`, `PENDING_APPROVAL`, `REJECTED`, `AVAILABLE`, `RESERVED`, `SOLD`.
- [ ] `RESERVED`/`SOLD` booking CTAs disabled with clear copy.
- [ ] Loading, empty, error, and unauthorized states.
- [ ] Keyboard navigation and visible focus; modals trap/restore focus.
- [ ] Form labels/errors associated; images have alt text.
- [ ] No horizontal overflow at `1440×900` and `375×812`.
- [ ] Design tokens/components match `docs/design/`.

---

## 10. Performance Test Record

| Test | Setup | Query / Scenario | p95 | Index Used | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Public search | 10,000 listings | keyword + make + price + year + province + sort | `[ ] ms` | `[ ]` | `[ ]` |
| Listing detail | 10,000 listings | by id + images | `[ ] ms` | `[ ]` | `[ ]` |
| On-road estimator | 63 provinces | fee lookup + formula | `[ ] ms` | `[ ]` | `[ ]` |

---

## 11. Release Gate

- [ ] `pnpm install` from clean clone succeeds.
- [ ] `docker compose up -d` + migrate + seed succeed.
- [ ] `pnpm lint`, `pnpm build`, `pnpm test` green.
- [ ] API contract tests + RBAC matrix green.
- [ ] Critical concurrency tests green (`BR-03`, `BR-07`, `BR-08`).
- [ ] Search p95 `< 500 ms` evidence recorded.
- [ ] E2E critical paths green.
- [ ] Responsive/a11y spot-check complete.
- [ ] No `Out-of-Scope` surface area.
- [ ] `docs/implementation/implementation-report.md` complete.
- [ ] User/Developer sign-off recorded.

---

## 12. Defect Log

| ID | Severity | Description | Affected Rule/Screen | Status | Resolution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `D-01` | `[Blocker/High/Medium/Low]` | `[description]` | `[BR/SCR]` | `[Open/Fixed/Deferred]` | `[notes]` |

---

**Executed By:** `[Name]` — `[Date]`
**Approved By:** `[Name]` — `[Date]`
