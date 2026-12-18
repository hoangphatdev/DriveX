# DriveX Sprint History (Retrospective Reconstruction)

> **Source material:** Git history, `docs/implementation/implementation-report.md`, `docs/product/roadmap.md`, `docs/quality/release-gate.md`, `docs/quality/defect-log.md`, and the module reports.
>
> **Important note:** DriveX was actually delivered in **milestone/wave** form (M0–M5, V0–V4, W0–W3) across three releases (v1.0 → v1.1 → v2.0), **not** as formal Scrum with sprint logs, Daily Scrums, or recorded velocity. The six sprints below are an honest mapping of the real phases onto a Scrum-style lifecycle so the project can be reviewed and retrospected. No real story points exist. Each Develop sprint ended with a working, shippable increment; release activities are consolidated into Sprint 6.

---

## 1. Operating Framework

### 1.1 Roles (mapped from the real project)

| Scrum role | Who filled it in DriveX |
| :--- | :--- |
| Product Owner | Repository owner (the user) — scope decisions and sign-off on every release |
| Scrum Master / facilitator | No dedicated role; the AI agent orchestrated each phase through specialized skills |
| Development Team | Specialized AI skills: PO → BA → Design → Architect → Dev → QA → DevOps |

### 1.2 Definition of Done (per increment)

Derived from the actual release gate (`docs/quality/release-gate.md`):

- [ ] `pnpm typecheck` + `pnpm lint` + `pnpm build` PASS
- [ ] Unit/component tests PASS
- [ ] API e2e PASS on a fresh database
- [ ] Playwright browser e2e PASS
- [ ] Related Business Rules asserted (BR-01…BR-22)
- [ ] Negative RBAC/ownership paths tested
- [ ] No open Blocker/Critical/High defect, or a PO-approved waiver
- [ ] Module docs + evidence updated
- [ ] PO sign-off

### 1.3 Epic-level Backlog

| Epic | Release | Final status |
| :--- | :--- | :--- |
| Identity, catalog, inventory, discovery, booking, admin | v1.0 | ACCEPTED (`v1.0.0`) |
| Comparison, reports/trust, price-drop alerts, hardening | v1.1 | ACCEPTED (`v1.1.0`) |
| KYC + escrow/deposit, inspections, realtime chat, dealer funnel | v2.0 | ACCEPTED (`v2.0.0`) |
| Native apps, New Car, EMI calculator | v2.1 | PLANNED |

---

## 2. The Six Sprints

### Sprint 1 — Discovery
- **Sprint Goal:** Understand the market and users, and lock the v1.0 MVP scope.
- **Increment:**
  - `docs/product/`: product vision, goals & scope, opportunity canvas/backlog, problem validation, personas, feature list, product backlog, user stories, roadmap.
  - PO skill established as the first stage of the delivery pipeline.
- **Review:** PO sign-off on MVP scope.
- **Retrospective:**
  - Keep: all product artifacts were produced up front, so every later phase had a single source of truth.
  - Improve: there was no explicit Go/No-Go checklist for phase transitions yet (added from v1.1 onward).

### Sprint 2 — Define, Design
- **Sprint Goal:** Turn product intent into formal requirements, an interface design, and a technical blueprint.
- **Increment:**
  - **Define (BA):** `docs/planning/` — PRD, user journey map, 2D user story map, traceability matrix, formal Business Rules.
  - **Design (UI/UX):** `docs/design/` — design tokens, component library, screen specifications, user flows, plus an interactive prototype.
  - **Design (Architecture):** `docs/architecture/` — tech stack, system architecture, relational database schema (ERD), REST API specification.
- **Review:** BA/Design/Architect sign-off on each artifact layer.
- **Retrospective:**
  - Keep: the traceability matrix created here became the backbone of QA for all releases.
  - Keep: locking the API/database contract early meant every later release was strictly additive.
  - Improve: design and architecture were separate hand-offs; a joint review would have caught contract mismatches earlier.

### Sprint 3 — Develop 1 (v1.0: Foundation, Identity, Inventory)
- **Sprint Goal:** A monorepo that runs end-to-end, users who can authenticate, and sellers who can publish listings with media.
- **Increment:**
  - `M0` Foundation: pnpm workspace, Docker Compose + embedded PostgreSQL 16 fallback, Prisma schema + SQL migrations, idempotent seed, NestJS pipeline, React shell.
  - `M1` Identity & Catalog: AuthModule, UsersModule, SellersModule, CatalogModule; SCR-03, SCR-04.
  - `M2` Inventory & Media: MediaModule, ListingsModule (seller CRUD, submit, reserve, unreserve, sold cascade); SCR-06, SCR-07.
- **Evidence:** build/typecheck/lint PASS; API e2e for M1/M2; sequential quota checks.
- **Retrospective:**
  - Keep: migrations and seeding were done very early, so later waves only had to add on.
  - Improve: no race tests for quota/booking yet (later became DEF-002).

### Sprint 4 — Develop 2 (v1.0 completion + v1.1)
- **Sprint Goal:** Close the v1.0 marketplace loop, then deliver the v1.1 conversion/trust/retention slice.
- **Increment:**
  - **v1.0 completion:** `M3` Discovery & Estimator (search, on-road cost, wishlist; SCR-01/02/05); `M4` Transactions & Admin (bookings, moderation, master data, fee schedules; MODAL-01, SCR-08, SCR-09); `M5` packaging and release sign-off.
  - **v1.1 "Conversion, Trust & Retention"** (DEC-06, no heavy infrastructure):
    - Planning/architecture/design deltas: BR-13…17, FR-13…17, NFR-07…10, SCR-10, MODAL-04, COMP-11…15, 2 tables, 9 endpoints, ADR-14…17.
    - `V0` additive schema, shared contracts, seed fixtures.
    - `V1` Comparison (`#57`) + SCR-10.
    - `V2` Stale/fraud reports (`#58–61`) + admin queue/drawer.
    - `V3` In-app price-drop alerts (`#62–64`).
    - `V4` Hardening: auth `429`, browser journeys, a11y sweep, chunk split.
- **Evidence:** v1.1 gates green — typecheck/lint/build PASS (max chunk 312 kB), API 23 tests, API e2e 47 tests, Playwright 29 tests, NFR-07/08 met. v1.0 released as `v1.0.0`.
- **Retrospective:**
  - Keep: the P1→P5 cycle repeated faster because the baseline was stable.
  - Keep: `FT-16` dealer analytics was deferred exactly as agreed (Could-Have) — no scope creep.
  - Improve: v1.0 M4/M5 were marked DONE without e2e or module docs, which QA later had to backfill.

### Sprint 5 — Develop 3 (v2.0: Transactions, Trust, Communication)
- **Sprint Goal:** Close the transaction and trust gap on top of the accepted v1.1 core (DEC-14, Option A).
- **Increment:**
  - Planning/architecture/design deltas: BR-18…22, FR-18…23, NFR-11…14, SCR-11…14, COMP-16…22, 5 tables, endpoints 66–83, ADR-19…22.
  - `W0` Additive schema (6 enums, 5 tables, KYC columns), shared contracts, seed fixtures.
  - `W1` KYC gate, escrow/deposit + sandbox webhook + append-only ledger, inspections.
  - `W2` Real-time listing chat via Socket.IO (`#75–77` + WS `/chat`).
  - `W3` Dealer funnel `#65`, view tracking, extended a11y sweep, release gates.
- **Evidence:** typecheck/lint/build PASS; API 26 tests; API e2e 56 tests / 12 suites; Playwright 32 tests; NFR-11/12/13 PASS. Released as `v2.0.0`.
- **Retrospective:**
  - Keep: additive architecture preserved v1.0/v1.1 contracts (12 → 14 → 19 tables; 56 → 65 → 83 endpoints).
  - Keep: explicit ADRs for hard choices (single-instance chat `ADR-21`, sandbox payment `DEC-16`).
  - Improve: new features still shipped without negative/concurrency tests (DEF-011…014) and QA had to add them.

### Sprint 6 — Verify, Release
- **Sprint Goal:** Independently verify the product, make quality gates reproducible, and release.
- **Increment:**
  - **QA v1.0 (Phase 1–4):** `docs/quality/` test strategy, traceability, defect log, performance report, release gate. 8 baseline defects (2 Critical: missing booking/admin and concurrency tests; 2 High UI gaps; 1 High missing performance evidence; 3 Medium), plus 2 real bugs found during execution: DEF-009 (`@IsUUID('4')` rejected UUIDv5 seed IDs) and DEF-010 (province code DTO longer than the DB column → 500 instead of 400). Verdict `CONDITIONAL PASS` → UI fixes and evidence added → `PASS`.
  - **DevOps:** GitHub Actions with 4 jobs (Quality, API E2E, Browser E2E, Docker Deploy Drill), CI fixes, `docs/devops/` (runbook, environment matrix, backup/restore, incident response). Hosted CI run #9 green on all jobs.
  - **QA v2.0 baseline audit:** closed evidence gaps DEF-011…015 (parallel deposit holds → exactly one `HELD`; KYC reject/resubmit/approve; WS no-cookie/non-participant; inspection without deposit / second result; raw view counting accepted as a limitation). Verdict `PASS`.
  - **Release:** tags `v1.0.0`, `v1.1.0`, `v2.0.0`, all with PO sign-off.
  - **Post-release polish (current):** seller cannot edit vehicle info, navbar sizing/style for seller/admin roles, Comparison → homepage navigation, smooth scroll (lenis), removal of the test-drive section from the navbar.
- **Review:** PO accepted QA sign-offs for every release.
- **Retrospective:**
  - Keep: independent QA caught real bugs that static review missed; the gate is strict (`BLOCKED`/`SKIPPED` never count as PASS).
  - Keep: every release had an explicit PO decision and a waiver register.
  - Improve: the same class of gap (missing negative/concurrency tests) recurred in all three releases → move it into the Dev Definition of Done.
  - Improve: CI was built late, producing many `fix(ci)` commits.
  - Improve: no real sprint log (goal, review, retro) was recorded in the repo.

---

## 3. Project-Wide Summary & Retrospective

### 3.1 What worked (Keep)
- **Additive-first:** no release broke an earlier contract; table and endpoint growth stayed controlled.
- **End-to-end traceability:** BR/FR/US/SCR/endpoint/test were linked from PO to QA.
- **Strict gates:** `BLOCKED`/`SKIPPED` never counted as PASS.
- **Genuinely independent QA:** baseline audits repeatedly found evidence gaps and two real bugs (DEF-009, DEF-010).
- **PO as final decision-maker:** every release had explicit sign-off.

### 3.2 What to improve
- **Tests not shipped with the feature:** DEF-001, DEF-002, DEF-011, DEF-012… recurred in all three releases → negative and concurrency tests belong in the Dev Definition of Done, not in QA's backlog.
- **Docs trailing code:** M4/M5 module docs were backfilled late (DEF-008).
- **CI built late:** many `fix(ci)` commits after implementation was done.
- **No real sprint log:** velocity, burndown, daily and retro notes were never recorded → if Scrum is wanted, log it from day one.

### 3.3 Proposed action items
1. Add a negative-test + race-test checklist to the Dev module template.
2. Stand up a CI skeleton right after M0.
3. Record a sprint log (goal, increment, review, retro) in `docs/scrum/`.
4. Keep the waiver register with an approver and an expiry date at all times.
