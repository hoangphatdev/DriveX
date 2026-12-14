# Product Roadmap & Product Validation: DriveX

## 1. Product Roadmap

### Phase 1: MVP — v1.0 (ACCEPTED — 2026-12-14)
* **Core Objective:** Validate the end-to-end Vietnam used-car marketplace loop: Sellers publish standardized listings → Admins moderate 100% of them → Buyers search, estimate on-road costs, save favorites, and book test drives in `< 3 minutes` → Sellers confirm appointments and maintain `Available / Reserved / Sold` status.
* **Included Features (`Must-Have`):** `BL-01`–`BL-11` (`FT-01`–`FT-07`, `FT-10`, `FT-11`, `FT-13`, `FT-14`).
* **Delivery Milestones:** M1 product artifacts → M2 design system & prototype → M3 architecture → M4/M5 implementation → QA Phase 1–4 → DevOps CI/CD.
* **Release status:** QA verdict `PASS`, release tag `v1.0.0`, hosted CI run #9 green on all 4 jobs.

### Phase 2: Post-MVP — v1.1 (ACCEPTED — tag `v1.1.0`)
* **Core Objective:** Improve buyer decision speed, marketplace trust, and retention without adding heavy infrastructure (`DEC-06`): comparison, stale/fraud reporting with 24h triage, in-app price-drop alerts, and hardening of the QA residuals left after v1.0.
* **Included Features (`Must-Have`):**
  * `BL-12` / `FT-08` / `US-15`: Side-by-side comparison of 2–3 public vehicles.
  * `BL-13` / `FT-15` / `US-16`, `US-17`: Buyer stale/fraud reporting and Admin triage with audit trail.
  * `BL-14` / `FT-09` / `US-18`: In-app price-drop alerts on wishlisted vehicles.
  * `BL-19`: Quality hardening — auth `429` e2e assertion, browser-driven seller/admin journeys, Docker image-size tuning, full WCAG sweep.
* **Stretch (`Could-Have`):** `BL-18` / `FT-16` / `US-19` — Dealer listing-view & lead-conversion metrics.
* **Explicitly Excluded from v1.1 (historical):** `FT-12` real-time messaging (`DEC-07`, promoted to v2.0 by `DEC-14`), email/push integrations (`DEC-08`), deposit/escrow and third-party inspection (promoted to v2.0 by `DEC-14`).
* **Release status:** all v1.1 gates green; release tag `v1.1.0` created 2026-12-14.
* **Delivery Milestones (planned):**
  * *P1:* Lock product artifacts (`docs/product/`) — **complete, signed off 2026-12-14**.
  * *P2:* BA reconciliation & business rules (`docs/planning/`).
  * *P3:* Design system & screens delta (`docs/design/`, prototype).
  * *P4:* Architecture delta (`docs/architecture/`) — additive API/contract surface only.
  * *P5:* Implementation slices, QA gates, DevOps verification, v1.1 release tag.

### Phase 3: Future Expansion — v2.0 (CURRENT — SCOPE LOCKED)
* **Core Objective:** Close the transaction and trust gap on top of the accepted v1.1 core: protected deposits, independent verification, real-time coordination and dealer conversion insight (`DEC-14`, Option A).
* **Included Features (`Must-Have`):**
  * `BL-20` / `FT-17` / `US-20, US-21`: Refundable reservation deposit & escrow (sandbox gateway, ledger).
  * `BL-21` / `FT-18` / `US-22`: Third-party inspection booking & structured result.
  * `BL-22` / `FT-19` / `US-21, US-24`: Dealer KYC, escrow release/refund & dispute console.
  * `BL-23` / `FT-12` / `US-23`: Real-time WebSocket messaging scoped to a listing.
* **Should-Have:** `BL-24` / `FT-16` / `US-19` — dealer view → booking → deposit funnel analytics.
* **Explicitly Excluded from v2.0:** native iOS/Android apps, New Car inventory (`FT-20`), EMI calculator (`FT-21`) (`DEC-15`, target v2.1); full online purchase payment and real card-data storage (`DEC-16`).
* **Delivery Milestones (planned):**
  * *P1:* Lock product artifacts (`docs/product/`) — **complete, PO sign-off 2026-12-14**.
  * *P2:* BA reconciliation & business rules (`docs/planning/`) — `BR-18`–`BR-22`.
  * *P3:* Design system & screens delta (`docs/design/`).
  * *P4:* Architecture delta (`docs/architecture/`) — additive API/state surface only.
  * *P5:* Implementation slices, QA gates, DevOps verification, v2.0 release tag.

### Phase 4: Future Expansion — v2.1 (Planned)
* Native iOS/Android applications, New Car inventory (`FT-20`) and auto-loan EMI calculator (`FT-21`) (`BL-25`, `DEC-15`).

---

## 2. Product Validation Plan

### A. Success Metrics (KPIs)
| Release | Metric Category | Specific KPI | Target Benchmark | Measurement Method |
| :--- | :--- | :--- | :--- | :--- |
| v1.0 (accepted) | Core Flow Efficiency | Buyer filters, reviews on-road cost, submits a test drive | `< 3 minutes` | Usability test / E2E flow audit |
| v1.0 (accepted) | Moderation Integrity | Publicly visible listings approved by Admin | `100%` | State-transition verification |
| v1.0 (accepted) | Inventory & Booking Stability | Bookings on `Sold` cars / critical transition defects | `0%` / `0` | Acceptance criteria verification |
| v1.1 (G1) | Decision Efficiency | Compare 2–3 vehicles incl. shared-province on-road cost | `< 2 minutes` | Usability test / Playwright journey |
| v1.1 (G2) | Trust & Freshness | Stale/fraud reports triaged within 24h; resolutions with audit trail | `≥80%` / `100%` | Admin queue timestamps + DB audit assertions |
| v1.1 (G3) | Retention | Wishlist price-drop alerts opened within 7 days | `≥30%` | In-app notification events |
| v1.1 (G4) | Quality Hardening | New critical BR regressions; WCAG/responsive sweep | `0` / PASS | QA gates + e2e + `docs/quality/` evidence |
| v2.0 (G1) | Transaction Safety | Confirmed test drives converted to a held deposit; escrow released before inspection completes | `≥30%` / `0` | Deposit ledger + inspection state assertions |
| v2.0 (G2) | Financial Integrity | Deposit/escrow movements reconciled; disputes unresolved >7 days; card data stored | `100%` / `0` / `0` | Ledger reconciliation job + dispute queue timestamps |
| v2.0 (G3) | Vehicle Trust | Deposit-paid listings with completed inspection within 48h | `≥80%` | Inspection timestamps vs deposit `HELD` timestamp |
| v2.0 (G4) | Engagement | Median first seller reply; dealer funnel visibility | `< 5 minutes` | Chat event timestamps; analytics audit |

### B. v1.1 Go / No-Go Checklist
* [x] **100% Traceability:** Every v1.1 goal maps to at least one feature — `G1 → FT-08`, `G2 → FT-15`, `G3 → FT-09`, `G4 → BL-19` (`FT-16` maps to the stretch goal).
* [x] **100% Coverage:** Every `Must-Have` backlog item has acceptance criteria — `BL-12 → US-15`, `BL-13 → US-16/US-17`, `BL-14 → US-18`; `BL-19` has four explicit, testable hardening items.
* [x] **Zero Scope Creep:** `FT-12`, `BL-16`, `BL-17` and email/push integrations are absent from v1.1 scope.
* [x] **Role Integrity:** Buyers submit reports and view alerts; only Admins triage; only Sellers edit price, which still re-enters `Pending Approval` before an alert can fire.
* [x] **Business-Rule Continuity:** `BR-01`–`BR-12` unchanged; comparison uses public listings (`BR-01`), reports require reasons (`BR-05`), price edits re-moderate (`BR-04`), no hard deletes (`BR-10`), wishlist `Sold` labeling preserved (`BR-11`).
* [ ] **Implementation & QA gates:** Pending downstream — typecheck/lint/build/unit, API e2e, Playwright journeys, security/concurrency checks, release evidence.

### C. Internal Consistency Audit (Phase 5, 2026-12-14)
* All 8 `docs/product/` artifacts regenerated from the locked v1.1 decisions; v1.0 IDs and acceptance criteria preserved verbatim where unchanged.
* No `Won't-Have` item appears in the v1.1 roadmap; `FT-12` status changed consistently in `feature-list.md`, `product-goals-scope.md`, `product-backlog.md`, `decision-log.md`, and this roadmap.
* Every new story uses `As a / I want to / so that` plus testable `Given / When / Then` criteria.

## 3. PO Sign-off
| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| Product Owner / Release Approver | Repository owner (user) | **Approved — v1.1 scope locked** | 2026-12-14 |
| AI Product Owner (facilitator) | Senior PO Skill | Artifacts generated and consistency-checked | 2026-12-14 |

> With this sign-off, `docs/product/` is the **Single Source of Truth** for downstream BA, UI/UX Design, System Architect, Developer, and QA skills. Any change to v1.1 scope requires a new entry in `decision-log.md`.

---

# Part III — v2.0 Validation & PO Sign-off (Phase 5, 2026-12-14)

### D. v2.0 Go / No-Go Checklist
* [x] **100% Traceability:** G1→`FT-17`/`BL-20`, G2→`FT-17`/`FT-19`/`BL-22`, G3→`FT-18`/`BL-21`, G4→`FT-12`/`FT-16` (`BL-23`/`BL-24`).
* [x] **100% Coverage:** every v2.0 Must-Have (`BL-20`–`BL-23`) has stories with testable AC (`US-20`–`US-24` below).
* [x] **Zero Scope Creep:** native apps, New Car (`FT-20`) and EMI (`FT-21`) are absent from v2.0 Must-Haves (`BL-25`/`DEC-15`).
* [x] **Role Integrity:** only Buyers deposit; only KYC-verified Dealers receive; only Admins release/refund; external inspectors hold no user role.
* [x] **Rule Continuity:** `BR-01`–`BR-17` retained; `BR-18`–`BR-22` are additive; no v1.x listing/appointment state is renamed.
* [ ] **Implementation & QA gates:** pending downstream (typecheck/lint/build/unit, API e2e, payment sandbox reconciliation, chat RBAC, Playwright journeys).

### E. Internal Consistency Audit (v2.0, Phase 5)
* v1.0/v1.1 features, stories and decisions preserved verbatim where unchanged; `FT-12`/`FT-16` promotions applied consistently across feature list, backlog, goals/scope, vision, personas, roadmap and decision log.
* `BL-15`/`BL-16`/`BL-17` retained only as superseded tracking rows pointing to `BL-23`/`BL-20`/`BL-25` to avoid breaking historical references.
* No `Won't-Have (v2.0)` item (`FT-20`, `FT-21`, native apps) appears in the v2.0 Must-Have set.

## 4. v2.0 PO Sign-off
| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| Product Owner / Release Approver | Repository owner (user) | **Approved — v2.0 Option A scope locked** | 2026-12-14 |
| AI Product Owner (facilitator) | Senior PO Skill | Artifacts generated and consistency-checked | 2026-12-14 |

> With this sign-off, `docs/product/` (including Part III) is the **Single Source of Truth** for downstream BA, UI/UX Design, System Architect, Developer and QA skills. Any change to v2.0 scope requires a new entry in `decision-log.md`.
