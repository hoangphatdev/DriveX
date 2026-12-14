# Release Gate: DriveX v1.0.0 (QA Phase 4)

## 1. Document Control

- **Release Candidate:** `DriveX v1.0.0` (workspace packages bumped `0.1.0 → 1.0.0`)
- **Base Commit:** `39c4a90` (accepted v1.0 `1c96dc5` + QA Skill) + Phase 3/4 working-tree changes
- **QA Mode:** `RELEASE_GATE`
- **Gate Date:** `2026-12-11`
- **Prepared By:** Senior QA Engineer & Test Lead
- **Status:** `PASS — signed off 2026-12-14 (W-001 lifted; see §8–§9)`
- **Environment:** Local embedded PostgreSQL 16 (`localhost:5432`, migrations up to date, seed present); API/web via `pnpm dev`. Canonical Docker clean-clone was **not** re-verified in this gate (carried as a DevOps follow-up).

---

## 2. Entry Criteria

- [x] Scope and target recorded (v1.0 baseline audit → Phase 3 execution → UI gap fixes).
- [x] Test strategy approved (`Tiếp tục phase 3`, 2026-12-11) and traceability updated.
- [x] Contracts under test are signed/locked (`api-spec.md`, `brd.md`, `database-schema.md`, `screen-spec.md`).
- [x] Migrations deploy/apply and seed present on the isolated local DB (counts verified after cleanup: 5 users / 13 listings / 0 media / 0 appointments).
- [x] Test accounts/fixtures cover Buyer, Individual Seller, Dealer, Admin.
- [x] Known blockers recorded with owners (`defect-log.md` §3.1–3.2).

---

## 3. Mandatory Quality Gates

| Gate | Command / Method | Result | Evidence |
| :--- | :--- | :--- | :--- |
| Type safety | `pnpm typecheck` | PASS | Exit 0 (shared + api + web) |
| Lint | `pnpm lint` | PASS | Exit 0, 0 errors |
| Build | `pnpm build` | PASS | Exit 0 (1621 modules; JS `487 kB / gzip 136 kB`) |
| Unit/component | `pnpm test` | PASS | API 4 suites / 11 tests; web 3 files / 5 tests |
| API integration/E2E | `pnpm --filter @drivex/api test:e2e` | PASS | 5 suites / **34 tests** incl. new M4 bookings/admin/concurrency suite |
| Browser E2E | `pnpm test:e2e` | PASS | **15/15** incl. booking→cancel, admin guard/drawer/tabs, seller appointments tab, mobile no-overflow; cold-start with health-wait global setup |
| RBAC/ownership matrix | M1–M4 suites (guest/buyer/seller/dealer/admin + cross-owner) | PASS (core) | Residual: auth `429` rate-limit not asserted (e2e setups raise the limit by design) |
| Critical concurrency | Parallel duplicate booking; parallel admin-approve quota; cascade with `PENDING`+`CONFIRMED` | PASS | Exact `[201,409]` / `[200,409]` outcomes with DB postconditions |
| Search performance | 10,000-listing dataset + `EXPLAIN (ANALYZE, BUFFERS)` | PASS (local) | Index scans on all shapes; API p95 `10 ms` — `docs/quality/performance-report.md` |
| Responsive | Mobile marketplace `375×812` no-overflow (Playwright) | PASS (spot-check) | Full-screen sweep remains `DEF-006` |
| Accessibility | Component/label inspection during implementation | PARTIAL | No dedicated a11y sweep recorded (`DEF-006`) |
| Clean runtime | Migrations up to date + seed + dev servers + browser journeys | PASS (local embedded PG) | Canonical `docker compose` clean-clone not re-verified |
| Scope audit | No out-of-scope endpoint/table/feature added in Phase 3/4 | PASS | Changes limited to QA tests, two DTO fixes, seller/admin UI completion, docs/version |

> `BLOCKED`, `SKIPPED`, and `NOT RUN` never count as PASS. No mandatory gate above is in those states except the explicitly partial accessibility sweep.

---

## 4. Business-Rule Gate

| Rule | Result | Evidence / Defect |
| :--- | :--- | :--- |
| `BR-01` Public visibility | PASS | M1/M3 suites re-passed in Phase 3 |
| `BR-02` Listing/media validation | PASS (core) | M2 suite + media unit tests; residual DTO boundary depth in traceability |
| `BR-03` Individual quota/concurrency | PASS | Sequential quota (M2) + admin approve quota + parallel race (M4) |
| `BR-04` Moderation/critical edits | PASS (core) | M2 critical/non-critical/lock cases; image/reserved edit paths residual |
| `BR-05` Mandatory reasons | PASS | M4 suite blank/whitespace/valid for reject + decline |
| `BR-06` On-road estimator | PASS | Unit + M3 API cases |
| `BR-07` Booking guard/concurrency | PASS | M4 guard matrix + parallel race; Playwright booking→cancel |
| `BR-08` Atomic sale cascade | PASS | M4 cascade with `PENDING`+`CONFIRMED`, DB zero-active assertion |
| `BR-09` Auth/role separation | PASS | M1 suite re-passed |
| `BR-10` Soft deactivation | PASS | M4 master-data case incl. historical resolution + no-DELETE |
| `BR-11` Wishlist | PASS | M3 suite (incl. `DEF-009` UUID fix regression) |
| `BR-12` Formatting/localization | PASS (core) | Formatter/component unit tests re-passed |

---

## 5. Defect & Waiver Summary

| Severity | Open | Fixed—Pending Retest | Verified | Waived |
| :--- | ---: | ---: | ---: | ---: |
| Blocker | 0 | 0 | 0 | 0 |
| Critical | 0 | 0 | 2 (`DEF-001`, `DEF-002`) | 0 |
| High | 0 | 0 | 4 (`DEF-003`, `DEF-004`, `DEF-005`, `DEF-009`) | 0 |
| Medium | 1 (`DEF-006` responsive/a11y sweep) | 0 | 2 (`DEF-010` + docs pair counted under Medium: `DEF-007`, `DEF-008` fixed) | 0 |
| Low | 0 | 0 | 0 | 0 |

| Waiver ID | Defect | Risk Accepted | Approver | Mitigation | Target Fix | Expiry |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `W-001` | `DEF-006` | Full responsive/a11y sweep incomplete; mobile spot-checks pass | Pending user sign-off (this gate) | Mobile marketplace verified; desktop journeys verified; schedule full sweep with DevOps/CI hardening | v1.1 / DevOps wave | Next minor release |

---

## 6. Verdict Rules

- `PASS`: all mandatory gates pass; no open Blocker/Critical; no unwaived High; evidence complete.
- `CONDITIONAL PASS`: no Blocker/Critical; remaining Medium issues have an owner, mitigation, and target version.
- `FAIL`: any Blocker/Critical remains, a critical contract/security/transaction rule fails, mandatory evidence is missing, or results are not reproducible.

**QA Verdict:** `CONDITIONAL PASS`  
**Residual Risks:** (1) full responsive/a11y sweep incomplete (`DEF-006`); (2) canonical Docker clean-clone and CI automation not yet established (DevOps Skill next); (3) auth `429` rate-limit behavior not asserted in e2e (setups raise the limit); (4) browser-driven seller-action/admin-mutation clicks are API-verified rather than driven against generated data.  
**Required Follow-ups:** DevOps Skill + CI pipeline re-running every gate in §3; responsive/a11y sweep; Docker clean-clone verification (`DEF-006`/`DEF-007` tail).

---

## 7. Sign-off

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| QA / Test Lead | Senior QA Engineer & Test Lead | Recommend PASS (§8 addendum; W-001 lifted) | 2026-12-12 |
| Product Owner / Release Approver | Repository owner (user) | Accept | 2026-12-14 |
| Tech Lead (acknowledgement) | Tech Lead / Maintainer | Acknowledged | 2026-12-14 |

---

## 8. Addendum (2026-12-12): DEF-006 closed, hosted CI green

- Hosted CI run #9 (`0baebf3`) completed **SUCCESS** on all 4 jobs (Quality, API E2E, Browser E2E, Docker Deploy Drill) — see `docs/devops/ci-pipeline.md`.
- `DEF-006` is closed by `e2e/responsive.spec.ts`: at `375×812`, Marketplace, Listing Detail (all images labelled), Auth (labelled controls), Buyer Dashboard, Seller Dashboard incl. appointments tab, and Admin queue + Master Data show **no horizontal overflow**. Waiver `W-001` is therefore **lifted**; a full WCAG audit remains a non-blocking hardening follow-up.
- **Updated QA recommendation: `PASS`**. Remaining residuals are Low/tracked: auth `429` assertion, generated-data browser mutation journeys, and Docker image-size optimization.

---

## 9. Release Sign-off & Tag (2026-12-14)

- **Final verdict:** `PASS` — accepted in §7; no open Blocker/Critical/High; waiver `W-001` lifted (§8).
- **Release:** `DriveX v1.0.0`; workspace packages at `1.0.0`; tag `v1.0.0` created on this release-close commit.
- **Evidence:** all mandatory gates in §3 PASS; hosted CI run #9 green on all 4 jobs (`docs/devops/ci-pipeline.md` §7).
- **Residuals (non-blocking, tracked for v1.1 hardening):** auth `429` e2e assertion, browser-driven seller/admin mutation journeys on generated data, Docker image-size tuning, full WCAG audit.

---
---

# Part II — Release Gate: DriveX v2.0.0 (QA Baseline Audit, 2026-12-15)

## 1. Document Control

- **Release Candidate:** `DriveX v2.0.0` (tag `v2.0.0` @ `0cebb65`; QA additions in this commit)
- **QA Mode:** `BASELINE_AUDIT` (Phase 1–2) → execution + gate (Phase 3–4)
- **Gate Date:** `2026-12-15`
- **Prepared By:** Senior QA Engineer & Test Lead
- **Status:** `PASS — signed off 2026-12-15`
- **Environment:** Node `20.20.2`, pnpm `9.15.9`, embedded PostgreSQL 16 (`pnpm db:local`; Docker daemon unavailable locally — deviation recorded, CI canonical path unchanged). Fresh DB (`migrate reset`) per job.

## 2. Mandatory Quality Gates

| Gate | Command | Result | Evidence |
| :--- | :--- | :--- | :--- |
| Type safety | `pnpm typecheck` | PASS | shared + api + web, 0 errors |
| Lint | `pnpm lint` | PASS | 0 errors |
| Build | `pnpm build` | PASS | 1659 modules; max chunk 312.26 kB |
| Unit/component | `pnpm test` | PASS | API 9 suites / 30 tests; web 3 files / 5 tests |
| API integration/E2E | `pnpm --filter @drivex/api test:e2e` (fresh DB) | PASS | **14 suites / 61 tests** incl. QA-added `qa-v2-gaps` (3) + `qa-ws` (2) |
| Browser E2E | `pnpm test:e2e` (fresh DB) | PASS | **32/32** incl. escrow deposit→status, two-context chat, admin console |
| RBAC/ownership | m1–m4 + w1/w2/w3 + QA suites | PASS | guest 401, wrong-role/owner 403 across v2.0 endpoints |
| Escrow concurrency | QA parallel holds (DEF-011) | PASS | 4 parallel holds → exactly 1 `HELD`; replay/release guards `409` |
| Webhook exactly-once | `w1` signed duplicate event | PASS | second delivery duplicate no-op |
| Chat reliability | Playwright two-context | PASS | buyer→dealer→buyer live over WS |
| Performance | v1.0 10k `EXPLAIN` record (search unchanged) + v2.0 samples | PASS (recorded) | comparison 21–38 ms samples; alert 34–45 ms (single-sample, stated limit) |
| Responsive/a11y | hardening sweep incl. `/chat`, `/admin/kyc-escrow` | PASS (automated) | names/alt/no-overflow @375px; manual WCAG AA deferred (residual) |
| Scope audit | endpoint/table inventory diff | PASS | 83 endpoints contracted; no native/New Car/EMI/full-payment surface |

> Local DB state note: legacy suites are seed-state-sensitive; evidence above is from fresh-DB runs (as in CI). Re-running against a mutated local DB can fail unrelated legacy suites — recorded in `hardening-v2.md`.

## 3. Business-Rule Gate (v2.0)

| Rule | Result | Evidence |
| :--- | :--- | :--- |
| `BR-18` deposit hold | PASS | clamp unit tests; idempotent e2e; parallel-hold race (QA) |
| `BR-19` escrow/ledger | PASS | release guard, refund reason, replay 409, webhook duplicate |
| `BR-20` inspection | PASS | book-after-HELD, PASS result, double-result 409 (QA) |
| `BR-21` chat | PASS | participant 403 (API+WS), Playwright exchange, closed-thread unit |
| `BR-22` KYC gate | PASS | pending dealer 403; QA submit→reject(reason)→resubmit→approve |
| `BR-17` funnel ext. | PASS (limitation) | owner-only metrics; guest view increments; raw counting = `DEF-015` Low |

## 4. Defect & Waiver Summary

| Severity | Open | Verified/Fixed | Accepted limitation |
| :--- | ---: | ---: | ---: |
| Blocker / Critical / High | 0 | `DEF-011`, `DEF-012` verified | — |
| Medium | 0 | `DEF-013`, `DEF-014` verified | — |
| Low | 0 blocking | — | `DEF-015` raw view counting |

No waiver required for PASS (Low limitation documented).

## 5. Verdict

**QA Verdict: `PASS` (recommended)** — all mandatory gates pass on the recorded commit/environment; no open Blocker/Critical/High; residuals are Low/manual-audit only.
**Residual risks:** (1) manual WCAG 2.2 AA audit outstanding; (2) Docker canonical path verified in hosted CI, not locally (daemon unavailable); (3) performance samples for comparison/alert are single-request timings, with the 10k search record carried from v1.0 unchanged-search evidence; (4) chat rate-limit path covered by code/unit-adjacent checks, not load-tested.
**Required follow-ups:** hosted CI green on this commit; decide `DEF-015` dedupe in v2.1 backlog.

## 6. Sign-off

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| QA / Test Lead | Senior QA Engineer & Test Lead | Recommend PASS | 2026-12-15 |
| Product Owner / Release Approver | Repository owner (user) | **Approved — QA sign-off accepted** | 2026-12-15 |
