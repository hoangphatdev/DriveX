# Test Strategy: DriveX `[Version / Release Candidate]`

## 1. Document Control

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **QA Mode:** `BASELINE_AUDIT | SLICE_VERIFICATION | REGRESSION | RELEASE_GATE | EXPLORATORY`
- **Target Version:** `[v1.0 / v1.1 / slice]`
- **Target Commit:** `[branch @ SHA]`
- **Status:** `DRAFT | APPROVED | EXECUTED`
- **Prepared By:** Senior QA Engineer & Test Lead
- **Approved By:** `[Name / Role]`
- **Approved On:** `[YYYY-MM-DD]`
- **Upstream Contracts:**
  - `docs/planning/brd.md` (`FR-*`, `BR-01`–`BR-12`, `NFR-01`–`NFR-06`)
  - `docs/planning/traceability-matrix.md`
  - `docs/architecture/api-spec.md`
  - `docs/architecture/database-schema.md`
  - `docs/design/screen-spec.md`
- **QA Traceability:** `docs/quality/test-traceability-matrix.md`

---

## 2. Scope & Risk Assessment

### 2.1. In Scope

| Area | Requirements / IDs | Risk | Why It Matters |
| :--- | :--- | :--- | :--- |
| `[Auth/session]` | `[FR/BR/NFR]` | `[P0]` | `[security/data exposure impact]` |
| `[Listing lifecycle]` | `[FR/BR/NFR]` | `[P0/P1]` | `[impact]` |
| `[Search/estimator]` | `[FR/BR/NFR]` | `[P1]` | `[impact]` |
| `[Responsive/a11y]` | `[NFR-02]` | `[P2]` | `[impact]` |

### 2.2. Explicit Exclusions

- `[Exclusion and reason]`
- `[Approved waiver/change ID, if any]`

### 2.3. Top Risks

| ID | Risk | Likelihood | Impact | Mitigation / Test Focus |
| :--- | :--- | :--- | :--- | :--- |
| `QR-01` | `[race condition / auth bypass / data corruption / perf]` | `[H/M/L]` | `[H/M/L]` | `[strategy]` |

---

## 3. Test Levels & Tools

| Layer | Tool | Scope | Entry Evidence | Exit Evidence |
| :--- | :--- | :--- | :--- | :--- |
| Static/build | TypeScript, ESLint, Vite/Nest builds | Type safety, lint, production build | `[ ]` | `[command + result]` |
| API unit | Jest | Services, validators, formatters, calculations, state logic | `[ ]` | `[suite/count]` |
| Web unit/component | Vitest + Testing Library | Forms, guards, formatting, disabled/empty/error states | `[ ]` | `[suite/count]` |
| API integration/E2E | Jest + Supertest + PostgreSQL 16 | Contracts, RBAC/ownership, validation, DB constraints, transactions | `[ ]` | `[suite/count + DB assertions]` |
| Browser E2E | Playwright | Critical journeys across web/API/DB | `[ ]` | `[scenario/count]` |
| Performance | `EXPLAIN (ANALYZE, BUFFERS)` + query timing | Public search at documented dataset scale | `[ ]` | `[query plan + p95 method]` |
| Manual/visual | Browser | Responsive, accessibility, exploratory UX | `[ ]` | `[viewports + findings]` |

> Integration tests for constraints, transactions, and concurrency must use a real PostgreSQL database. Do not mock away the invariant being verified.

---

## 4. Environments & Test Data

### 4.1. Environments

| Environment | Runtime | Database | Purpose | Evidence/Deviation |
| :--- | :--- | :--- | :--- | :--- |
| Local canonical | `[Node/pnpm/OS]` | PostgreSQL 16 via Docker Compose | `[full verification]` | `[ ]` |
| Local fallback | `[Node/pnpm/OS]` | Embedded PostgreSQL 16 (`pnpm db:local`) | `[approved fallback only]` | `[record deviation]` |
| CI / ephemeral | `[provider]` | PostgreSQL 16 service | `[repeatable gates]` | `[when available]` |

### 4.2. Test Data

- [ ] Isolated test database; no production data.
- [ ] Migrations applied with `pnpm db:deploy`.
- [ ] Idempotent seed completed and version recorded.
- [ ] Seeded accounts for `BUYER`, `INDIVIDUAL_SELLER`, `DEALER`, and `ADMIN`.
- [ ] Listing fixtures cover `DRAFT`, `PENDING_APPROVAL`, `REJECTED`, `AVAILABLE`, `RESERVED`, and `SOLD`.
- [ ] Appointment/wishlist fixtures cover every valid v1.0 state needed by scope.
- [ ] Mutating tests generate unique users/data and clean up in dependency order.
- [ ] Cleanup confirmed after execution: `[counts/query]`。

### 4.3. Ports & Services

| Service | Port | Required For |
| :--- | :--- | :--- |
| API | `3000` | API integration and browser E2E |
| Web | `5173` | Browser E2E |
| PostgreSQL | `5432` | API integration, concurrency, performance |

---

## 5. Test Design Methods

| Method | Applied To | Examples |
| :--- | :--- | :--- |
| Boundary-value analysis | Numeric/range/length/date limits | Year, price, ODO, photos, file size, pagination |
| Equivalence partitioning | Enums, roles, statuses, payload classes | Valid/invalid role/status/media type |
| State-transition testing | Listing and appointment lifecycles | Valid, invalid, terminal, replay transitions |
| Decision-table testing | RBAC + ownership + status | Guest/owner/wrong-owner/admin outcomes |
| Concurrency testing | Quota, booking uniqueness, sale cascade | Exact success counts and final DB state |
| Error-path testing | Validation/security/contract failures | Status, envelope, stable error code, `requestId` |
| Exploratory testing | High-risk or ambiguous journeys | Session charter and findings linked to defects |

---

## 6. Entry & Exit Criteria

### 6.1. Entry Criteria

- [ ] Target commit and scope are frozen/recorded.
- [ ] Contracts and traceability matrix are approved.
- [ ] Build/typecheck/lint baseline is known.
- [ ] Database migrations and seed succeed on the isolated test DB.
- [ ] Required test accounts/fixtures are available.
- [ ] Known blockers are recorded with owners.

### 6.2. Exit Criteria

- [ ] All mandatory gates executed or formally waived.
- [ ] No open `Blocker` or `Critical` defect.
- [ ] No unwaived `High` defect for a PASS verdict.
- [ ] Fixed defects retested with regression evidence.
- [ ] Performance and responsive evidence complete for release gates.
- [ ] Acceptance report and verdict issued.

---

## 7. Defect Management

| Severity | Release Rule |
| :--- | :--- |
| `Blocker` | Automatic FAIL |
| `Critical` | Automatic FAIL unless formally waived |
| `High` | PASS only with written waiver, owner, mitigation, and target version |
| `Medium` | May be accepted conditionally when tracked |
| `Low` | Does not block alone |

- Defect log: `docs/quality/defect-log.md`.
- Every defect requires reproduction evidence and a regression test when the failure is automatable.
- `BLOCKED`, `SKIPPED`, and `NOT RUN` are not PASS outcomes.

---

## 8. Execution & Reporting Plan

| Order | Activity | Command / Artifact | Owner |
| :--- | :--- | :--- | :--- |
| 1 | Static/build gates | `pnpm typecheck`, `pnpm lint`, `pnpm build` | QA |
| 2 | Unit/component | `pnpm test` | QA |
| 3 | API integration/E2E | `pnpm --filter @drivex/api test:e2e` | QA |
| 4 | Browser E2E | `pnpm test:e2e` | QA |
| 5 | Performance | `EXPLAIN (ANALYZE, BUFFERS)` evidence | QA |
| 6 | Release gate | `docs/quality/release-gate.md` | QA |
| 7 | Acceptance | `docs/quality/acceptance-report.md` | QA |

---

## 9. Assumptions, Dependencies & Approvals

| ID | Item | Owner | Status |
| :--- | :--- | :--- | :--- |
| `QA-A-01` | `[assumption/dependency]` | `[name/role]` | `[open/approved]` |

**QA Approval:** `[Name]` — `[Date]`  
**Product/Release Approval:** `[Name]` — `[Date]`
