# Test Strategy: DriveX v1.0 Baseline Audit

## 1. Document Control

- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **QA Mode:** `BASELINE_AUDIT`
- **Target Version:** `v1.0 MVP` (release commit `1c96dc5`; audit HEAD `39c4a90`)
- **Status:** `APPROVED & EXECUTED (Phase 3, 2026-12-11)`
- **Prepared By:** Senior QA Engineer & Test Lead
- **Prepared On:** `2026-12-11`
- **Approved By:** User — `Tiếp tục phase 3` (2026-12-11)
- **Upstream Contracts:**
  - `docs/planning/brd.md` (`FR-01`–`FR-12`, `BR-01`–`BR-12`, `NFR-01`–`NFR-06`)
  - `docs/planning/traceability-matrix.md`
  - `docs/architecture/api-spec.md`
  - `docs/architecture/database-schema.md`
  - `docs/design/screen-spec.md` (`SCR-01`–`SCR-09`, `MODAL-01`–`MODAL-03`)
- **QA Traceability:** `docs/quality/test-traceability-matrix.md`
- **Baseline Audit:** `docs/quality/baseline-audit-v1.0.md`

> This strategy was approved by the user on 2026-12-11 (`Tiếp tục phase 3`) and executed as QA Phase 3 on the same date. See §9 for executed results.

---

## 2. Scope & Risk Assessment

### 2.1. In Scope

| Area | Requirements | Risk | Rationale |
| :--- | :--- | :--- | :--- |
| Auth, session & RBAC | `FR-01`, `FR-02`, `BR-09`, `NFR-03` | `P0` | Account takeover, role escalation, cross-owner access |
| Public visibility & discovery | `FR-03`, `FR-06`, `FR-07`, `BR-01`, `BR-12` | `P0/P1` | Private listings leaking; wrong prices/fees |
| Listing validation, media & moderation lifecycle | `FR-04`, `FR-05`, `BR-02`–`BR-05`, `NFR-05` | `P0/P1` | Invalid inventory published; stale-media handling |
| Booking & sale cascade | `FR-09`, `FR-10`, `BR-07`, `BR-08`, `NFR-04` | `P0` | Double bookings, orphaned appointments, timezone errors |
| Admin moderation & master data/fees | `FR-11`, `FR-12`, `BR-03`–`BR-06`, `BR-10` | `P0/P1` | Unreviewed listings published; wrong fee catalog |
| Estimator & wishlist | `FR-07`, `FR-08`, `BR-06`, `BR-11` | `P1` | Incorrect money display/calculation |
| Performance | `NFR-01` | `P1` | Search degradation at 10,000 listings |
| Responsive & accessibility | `NFR-02`, `NFR-06` | `P2` | Mobile usability on `375px` viewports |

### 2.2. Explicit Exclusions

- No production-data testing; all verification uses isolated local/CI PostgreSQL with seeded or generated data.
- No new product features. Missing UI discovered in the audit (`OBS-01`–`OBS-03`) requires a PO/Dev disposition before it becomes fix scope.
- Deployment mechanics (CI hosting, Docker image publication, backups) belong to the future DevOps Skill; QA owns the verification criteria and smoke evidence.

### 2.3. Top Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| :--- | :--- | :--- | :--- | :--- |
| `QR-01` | Booking race or eligibility bypass (`BR-07`) | Medium | High | Parallel duplicate-booking test; status/phone/future-slot matrix; DB unique-index assertion |
| `QR-02` | Admin approve quota race (`BR-03`) publishes a 4th available listing | Medium | High | Concurrent approve/submit test with final count assertion |
| `QR-03` | Sale cascade misses `CONFIRMED` appointments or races a new booking (`BR-08`) | Medium | High | Cascade test with both active states; concurrent sale/booking scenario |
| `QR-04` | No automated coverage for endpoints #31–#56 | High | High | Add `m4-bookings` and `m4-admin` API suites plus Playwright journeys before verdict |
| `QR-05` | Search sequential scan at 10k rows | Medium | Medium | Dataset generation + `EXPLAIN (ANALYZE, BUFFERS)` record |

---

## 3. Test Levels & Tools

| Layer | Tool | Scope | Current State |
| :--- | :--- | :--- | :--- |
| Static/build | TypeScript, ESLint, Vite/Nest builds | Typecheck, lint, production build | Claimed PASS historically; must re-run in Phase 3 |
| API unit | Jest | Slugify, search text, image validation, on-road cost | 4 suites / 11 tests exist |
| Web unit/component | Vitest + Testing Library | Formatters (`BR-12`), `CarCard`, `StatusBadge` | 3 files / 5 tests exist |
| API integration/E2E | Jest + Supertest + PostgreSQL 16 | Endpoints #1–#30 currently; must extend to #31–#56 | 4 suites / 27 tests exist; M4 suites missing |
| Browser E2E | Playwright (Chromium) | Foundation, auth, seller, discovery journeys | 4 files / 9 tests exist; booking/admin/responsive journeys missing |
| Performance | `EXPLAIN (ANALYZE, BUFFERS)` | Public search at 10,000 listings | No evidence artifact exists |
| Manual/visual | Browser + exploratory | `1440×900`, `375×812`, a11y, seller-lead and admin drawer checks | Not recorded |

---

## 4. Environments & Test Data

| Environment | Runtime | Database | Status at Audit |
| :--- | :--- | :--- | :--- |
| Local (observed) | Node `v20.20.2`, pnpm `9.15.9` | Embedded PostgreSQL 16 on `5432`; migrations up to date; seed present (`5` users, `13` listings) | API/web not running; Phase 3 must start them |
| Canonical Docker | `docker compose up -d` | PostgreSQL 16 service | Not yet verified for this baseline |
| CI ephemeral | `[DevOps Skill to define]` | PostgreSQL 16 service | Does not exist yet |

Test-data rules for execution:

- Use `pnpm db:deploy` + `pnpm db:seed` on an isolated database; never `prisma db push` on shared data.
- Keep seeded role accounts (`BUYER`, `INDIVIDUAL_SELLER`, `DEALER`, `ADMIN`) for journeys; generate unique users for mutating API tests.
- Seed/generate listings in all six statuses, appointments in all valid v1.0 states, and a wishlist containing a `SOLD` item.
- Generate a separate 10,000-listing performance dataset; do not contaminate functional assertions with it.
- Clean up created users/listings/media/appointments/wishlist rows after each suite (existing M1–M3 suites already follow this pattern).

---

## 5. Entry & Exit Criteria

### Entry (for Phase 3 execution)

- [ ] User approves this strategy and the baseline-audit severities/dispositions.
- [ ] Missing M4 suites are added (or explicitly waived with expiry).
- [ ] Isolated PostgreSQL 16 is migrated/seeded; API/web start cleanly.
- [ ] Target commit is frozen and recorded.

### Exit (for a QA verdict)

- [ ] All mandatory gates executed: typecheck, lint, build, unit, API e2e, Playwright, RBAC matrix, concurrency, performance, responsive/a11y.
- [ ] No open `Blocker`/`Critical`; no unwaived `High`.
- [ ] Every `FR/BR/NFR` has current-commit evidence or an approved waiver.
- [ ] `docs/quality/release-gate.md` completed and `docs/quality/acceptance-report.md` drafted for sign-off.

---

## 6. Defect Management

Severity and release effects follow the QA Skill §3.5. Evidence-gap defects from the baseline audit are tracked in `docs/quality/defect-log.md` (`DEF-001`–`DEF-008`). Missing automated coverage for P0 rules (`BR-07`, admin approval quota, `CONFIRMED` cascade) blocks a `PASS` verdict until tests are added and pass, or a written waiver is accepted.

---

## 7. Execution Order (Proposed)

1. Static/build gates: `pnpm typecheck`, `pnpm lint`, `pnpm build`.
2. Existing unit/component suites: `pnpm test`.
3. Add and run M4 API suites (bookings/admin) plus concurrency extensions; then `pnpm --filter @drivex/api test:e2e`.
4. Add/run Playwright booking and admin journeys; then `pnpm test:e2e` at desktop and mobile viewports.
5. Performance record at 10,000 listings.
6. Release gate + acceptance report.

---

## 8. Approvals

**QA Approval:** Senior QA Engineer & Test Lead — `2026-12-11`  
**Product/Release Approval:** User — `Tiếp tục phase 3` (`2026-12-11`)

---

## 9. Phase 3 Execution Results (2026-12-11)

Executed on audit HEAD `39c4a90` plus Phase 3 QA changes (new M4 suites, Playwright
booking/admin/mobile cases, global-setup health wait, and DTO fixes `DEF-009`/`DEF-010`).
Full details: `docs/quality/defect-log.md` §3.1 and `docs/quality/performance-report.md`.

| Gate | Command | Result |
| :--- | :--- | :--- |
| Type safety | `pnpm typecheck` | PASS |
| Lint | `pnpm lint` | PASS (0 errors) |
| Build | `pnpm build` | PASS |
| Unit/component | `pnpm test` | PASS (API 11, web 5) |
| API e2e | `pnpm --filter @drivex/api test:e2e` | PASS — 5 suites / 34 tests (incl. new `m4-transactions-admin` 7 tests: BR-05/07/08/10, quota + booking races) |
| Browser e2e | `pnpm test:e2e` | PASS — 13 tests (incl. new booking→cancel, admin guard/load, mobile no-overflow) |
| Performance | 10k dataset + `EXPLAIN (ANALYZE, BUFFERS)` | PASS (local) — index scans; API p95 `10 ms` |
| Defects found & fixed | `DEF-009` UUIDv4-only DTOs; `DEF-010` province code length | FIXED & VERIFIED (regression suites pass) |
| Still open | `DEF-003` seller-leads UI, `DEF-004` admin UI gaps, `DEF-006` full responsive/a11y sweep, `DEF-007/008` doc reconciliation | Require Dev/PO disposition before a release verdict |

Phase 4 (regression + release gate) has **not** been executed; no release verdict is issued by Phase 3.
