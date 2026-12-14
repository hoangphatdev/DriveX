# Product Backlog & Prioritization: DriveX

## 1. Prioritization Scoring Rules
* **MoSCoW:** `Must-Have` (Critical for the target release), `Should-Have` (Important, next in line), `Could-Have` (Nice-to-have / stretch), `Won't-Have` (Excluded from the current release).
* **Business Value & Effort:** Rated on a `High / Medium / Low` scale.
* **Release status:** v1.0 accepted (`v1.0.0`); v1.1 accepted (`v1.1.0`, `BL-12`–`BL-15`/`BL-19` delivered); v2.0 scope locked under `DEC-14`. Item IDs are stable across releases; `BL-15`/`BL-16` are re-targeted below and `BL-17` is superseded by `BL-25`.

## 2. Prioritized Product Backlog

| Backlog ID | Story / Feature ID | Backlog Item | MoSCoW | Business Value | Effort | Priority Rank | Target Release |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **BL-01** | `FT-01` / `US-01, US-02` | User registration, login, RBAC & personal profile | **Must-Have** | High | Medium | 1 | v1.0 (Accepted) |
| **BL-02** | `FT-14` / `US-14` | Master Data for Makes, Models, Body Types, Provinces & fee rates | **Must-Have** | High | Low | 2 | v1.0 (Accepted) |
| **BL-03** | `FT-02` / `US-03` | Seller / Dealership public profile & active inventory storefront | **Must-Have** | Medium | Low | 3 | v1.0 (Accepted) |
| **BL-04** | `FT-03` / `US-04, US-05` | Standardized listing creation, photo validation & edit rules | **Must-Have** | High | High | 4 | v1.0 (Accepted) |
| **BL-05** | `FT-13` / `US-13` | Admin moderation (Approve / Reject with mandatory feedback) | **Must-Have** | High | Medium | 5 | v1.0 (Accepted) |
| **BL-06** | `FT-04` / `US-06` | Vehicle lifecycle status management | **Must-Have** | High | Low | 6 | v1.0 (Accepted) |
| **BL-07** | `FT-05` / `US-07` | Multi-criteria search, filtering & sorting | **Must-Have** | High | High | 7 | v1.0 (Accepted) |
| **BL-08** | `FT-06` / `US-08, US-09` | Vehicle detail page & VN On-Road Cost Estimator | **Must-Have** | High | Medium | 8 | v1.0 (Accepted) |
| **BL-09** | `FT-10` / `US-11` | Test-drive booking (`Sold` lock & duplicate guard) | **Must-Have** | High | Medium | 9 | v1.0 (Accepted) |
| **BL-10** | `FT-11` / `US-12` | Seller appointment dashboard & auto-cancel on `Sold` | **Must-Have** | High | Medium | 10 | v1.0 (Accepted) |
| **BL-11** | `FT-07` / `US-10` | Saved vehicles (Wishlist) | **Must-Have** | Medium | Low | 11 | v1.0 (Accepted) |
| **BL-12** | `FT-08` / `US-15` | Side-by-side comparison of 2–3 public vehicles | **Must-Have** | High | Medium | 12 | v1.1 (Accepted) |
| **BL-13** | `FT-15` / `US-16, US-17` | Buyer stale/fraud reporting & Admin triage with audit trail | **Must-Have** | High | Medium | 13 | v1.1 (Accepted) |
| **BL-14** | `FT-09` / `US-18` | In-app price-drop alerts for wishlisted vehicles | **Must-Have** | Medium | Low | 14 | v1.1 (Accepted) |
| **BL-19** | `—` (release quality) | QA hardening: auth `429` assertion, browser-driven seller/admin journeys, Docker image-size tuning, full WCAG sweep | **Must-Have** | Medium | Medium | 15 | v1.1 (Accepted) |
| **BL-18** | `FT-16` / `US-19` | Dealer listing-view & lead-conversion metrics (no viewer PII) | **Should-Have** | Medium | Medium | 16 | v2.0 (promoted; supersedes v1.1 stretch) |
| **BL-15** | `FT-12` / `US-23` | _(superseded — see `BL-23`)_ | — | — | — | — | v2.0 |
| **BL-16** | `FT-17` / `US-20, US-21` | _(superseded — see `BL-20`)_ | — | — | — | — | v2.0 |
| **BL-17** | `—` | _(superseded — see `BL-25`)_ | — | — | — | — | v2.1 |
| **BL-20** | `FT-17` / `US-20, US-21` | Deposit hold/release/refund ledger & escrow state machine | **Must-Have** | High | High | 17 | v2.0 |
| **BL-21** | `FT-18` / `US-22` | Third-party inspection booking & structured result | **Must-Have** | High | Medium | 18 | v2.0 |
| **BL-22** | `FT-19` / `US-21, US-24` | Dealer KYC, escrow release/refund & dispute console | **Must-Have** | High | High | 20 | v2.0 |
| **BL-23** | `FT-12` / `US-23` | Real-time WebSocket messaging (listing-scoped) | **Must-Have** | Medium | High | 21 | v2.0 |
| **BL-24** | `FT-16` / `US-19` (extends) | Dealer view → booking → deposit funnel analytics | **Should-Have** | Medium | Medium | 22 | v2.0 |
| **BL-25** | `—` | Native iOS/Android apps, New Car inventory (`FT-20`), EMI calculator (`FT-21`) | **Won't-Have (v2.0)** | High | High | — | v2.1 (`DEC-15`) |

## 3. Release Boundaries
* **v1.1 (historical, accepted):** shipped `BL-12`, `BL-13`, `BL-14`, `BL-19`; `BL-18` was stretch and is now promoted to v2.0.
* **v2.0 Must ship:** `BL-20`, `BL-21`, `BL-22`, `BL-23` — each with complete acceptance criteria and QA evidence. (`BL-15`/`BL-16`/`BL-17` are superseded tracking rows retained for traceability.)
* **v2.0 Should ship if Must-Haves pass:** `BL-24` (extends `BL-18`).
* **Must NOT ship in v2.0:** `BL-25` (`FT-20`, `FT-21`, native apps) — deferred to v2.1; downstream Agents are forbidden from reintroducing them without a new PO decision.
