# Module Delivery: `[Module Name]`

## 1. Document Control

- **Module:** `[auth | users | catalog | listings | media | bookings | wishlist | admin]`
- **Delivery Wave:** `[M1 | M2 | M3 | M4 | M5]`
- **Status:** `DRAFT | IN PROGRESS | BLOCKED | DONE`
- **Owner:** `[Developer]`
- **Last Updated:** `[YYYY-MM-DD]`
- **Related Requirements:** `[FR-XX, BR-XX, NFR-XX]`
- **Related Screens / Modals:** `[SCR-XX, MODAL-XX, COMP-XX]`
- **Upstream Contract:** `docs/architecture/api-spec.md` §`[section]`, `docs/architecture/database-schema.md` §`[section]`

---

## 2. Scope & Non-Goals

### 2.1. In Scope

- `[Endpoint or behavior 1]`
- `[Endpoint or behavior 2]`

### 2.2. Explicit Non-Goals

- `[Not implementing X because it belongs to another module / out of scope]`
- `[Not changing Y contract without an approved ADR]`

---

## 3. API Contract Matrix

> Copy the contract from `api-spec.md`; do not redesign it here.

| # | Method | Path | Roles | Success | Documented Errors | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/api/v1/[path]` | `[BUYER]` | `201` | `400`, `401`, `403`, `409` | `[BR-XX]` |
| 2 | `GET` | `/api/v1/[path]` | `[Public]` | `200` | `400`, `404` | Pagination `meta` |

### 3.1. Request / Response Notes

- **Validation:** `[field constraints, cross-field rules]`
- **Pagination / sorting:** `[allowed values, defaults, max limit]`
- **Idempotency / replay:** `[behavior and status]`
- **Serialization:** `[BigInt money → JSON number, date format, nullability]`

---

## 4. Data Model & Migration

### 4.1. Tables / Enums Used

| Object | Operation | Notes |
| :--- | :--- | :--- |
| `[table]` | `[read/write/insert]` | `[constraints, ownership]` |
| `[enum]` | `[use]` | `[allowed values]` |

### 4.2. Migration

- Migration file: `apps/api/prisma/migrations/[timestamp]_[name]/migration.sql`
- [ ] Schema changes included.
- [ ] Raw partial/composite indexes included if required.
- [ ] `ON DELETE RESTRICT` / soft-delete behavior preserved.
- [ ] Seed updated if master data is affected.
- [ ] No `db push` used.

### 4.3. Transactions & Concurrency

- **Transaction boundary:** `[service method]`
- **Rows locked:** `[table + FOR UPDATE condition]`
- **Constraints relied on:** `[unique/partial index/check]`
- **Failure mapping:** `[PostgreSQL code → API error code]`

---

## 5. Business Rule Enforcement

| Rule | Trigger / Condition | Enforcement Location | Error Code | Test |
| :--- | :--- | :--- | :--- | :--- |
| `BR-XX` | `[condition]` | `[service / DB constraint / both]` | `[CODE]` | `[test name]` |

> If this module does not enforce a rule, write `N/A` and link the owning module. Do not leave the table ambiguous.

---

## 6. Frontend Integration

### 6.1. Screens / Components

| Screen / Modal | Route / Component | Data Source | States Covered |
| :--- | :--- | :--- | :--- |
| `[SCR-XX]` | `[feature/page.tsx]` | `[endpoint]` | loading / empty / error / unauthorized / success |
| `[MODAL-XX]` | `[component]` | `[endpoint]` | validation / submitting / error / success |

### 6.2. UI Rules

- [ ] Uses `docs/design/design-tokens.md` and `component-library.md`.
- [ ] `SOLD` / `RESERVED` / non-public statuses disable booking CTAs.
- [ ] Role-aware actions are hidden or disabled, but the API remains authoritative.
- [ ] VND/ODO formatting follows `BR-12`.
- [ ] Responsive at `1440px` and `375px`; no horizontal overflow.
- [ ] Loading, empty, error, and unauthorized states are implemented.
- [ ] Forms mirror shared validation and map server errors to fields.

---

## 7. Test Plan & Evidence

### 7.1. Unit Tests

| Test | Expected |
| :--- | :--- |
| `[service/helper test]` | `[result]` |

### 7.2. Integration / API Tests

| Scenario | Actor | Request | Expected Status / Code | Expected Data |
| :--- | :--- | :--- | :--- | :--- |
| `[success path]` | `[role]` | `[method path]` | `200/201` | `[fields]` |
| `[wrong role]` | `[role]` | `[method path]` | `403` | `[code]` |
| `[unauthenticated]` | Guest | `[method path]` | `401` | `[code]` |
| `[validation failure]` | `[role]` | `[invalid payload]` | `400` | `[code]` |
| `[state conflict]` | `[role]` | `[invalid transition]` | `409` | `[code]` |

### 7.3. Critical / Concurrency Tests

- [ ] `BR-03` quota race (if applicable).
- [ ] `BR-07` duplicate booking race (if applicable).
- [ ] `BR-08` sold cascade atomicity (if applicable).
- [ ] Search index/performance evidence (if applicable).

### 7.4. Commands & Results

```bash
pnpm --filter @drivex/api test
pnpm --filter @drivex/web test
pnpm typecheck
pnpm lint
pnpm build
```

| Command | Result | Evidence / Notes |
| :--- | :--- | :--- |
| `[command]` | `[PASS/FAIL]` | `[summary or link]` |

---

## 8. Definition of Done

- [ ] All endpoints match `api-spec.md` exactly.
- [ ] DTO validation and documented error codes implemented.
- [ ] RBAC + ownership enforced server-side and tested.
- [ ] Migration/constraints committed; seed updated if needed.
- [ ] Unit + integration tests added and passing.
- [ ] Frontend screens/modals implemented, responsive, and state-complete.
- [ ] No out-of-scope behavior or contract drift.
- [ ] Module doc, traceability, and evidence updated.
- [ ] `tsc`, lint, build, and tests green.

---

## 9. Notes, Blockers & Follow-ups

- **Blockers:** `[none / describe and link]`
- **Approved deviations:** `[none / change ID and approver]`
- **Follow-ups:** `[item, owner, target wave]`

**Completed by:** `[Name]` — `[Date]`
