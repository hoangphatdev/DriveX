# Requirements Traceability Matrix (RTM): DriveX

> **Status:** `LOCKED — BA Signed-Off v1.1 (2026-12-14)` | **Purpose:** Guarantees 100% end-to-end alignment across **PO (`docs/product/`)**, **UI/UX Design & Prototype (`docs/design/`, `apps/prototype/`)**, and **BA / BRD (`docs/planning/`)** as the Single Source of Truth for **System Architecture**. v1.0 rows remain accepted; v1.1 rows are product-locked under `DEC-06`.

---

## 1. End-to-End Traceability Matrix

| RTM ID | Product Goal (`product-goals-scope.md`) | Feature ID (`feature-list.md`) | Backlog ID (`product-backlog.md`) | Business Rules (`brd.md`) | Functional Req & Story (`brd.md` / `user-stories.md`) | Design Screen & Component (`screen-spec.md` / `apps/prototype/`) | MVP Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **RTM-01** | Goal 4: MVP Completeness | `FT-01`: Registration, Auth & RBAC | `BL-01` | `BR-09` | `FR-01` / `US-01` | `SCR-04` (`AuthProfileScreen.jsx`), `COMP-01` (`Navbar.jsx`) | `In-Scope (v1.0)` |
| **RTM-02** | Goal 4: MVP Completeness | `FT-01`: Personal Profile Management | `BL-01` | `BR-09` | `FR-02` / `US-02` | `SCR-04` (`AuthProfileScreen.jsx`) | `In-Scope (v1.0)` |
| **RTM-03** | Goal 2 & 4: Storefront Transparency | `FT-02`: Seller / Dealership Storefront | `BL-03` | `BR-01`, `BR-12` | `FR-03` / `US-03` | `SCR-03` (`SellerStorefrontScreen.jsx`), `COMP-03` (`CarCard.jsx`) | `In-Scope (v1.0)` |
| **RTM-04** | Goal 2: Supply Quality (`100%` Review) | `FT-03`: Standardized Listing Create & Edit | `BL-04` | `BR-02`, `BR-03`, `BR-04` | `FR-04` / `US-04`, `US-05` | `SCR-07` (`CarListingFormScreen.jsx`), `COMP-08` | `In-Scope (v1.0)` |
| **RTM-05** | Goal 2 & 3: Real-Time Status | `FT-04`: Vehicle Status Lifecycle Mgmt | `BL-06` | `BR-01`, `BR-03`, `BR-08` | `FR-05` / `US-06` | `SCR-06` (`SellerDashboardScreen.jsx`), `MODAL-03` (`SoldConfirmModal`), `COMP-04`, `COMP-09` | `In-Scope (v1.0)` |
| **RTM-06** | Goal 1: Discovery `< 3 min` | `FT-05`: Multi-Criteria Search, Filter & Sort | `BL-07` | `BR-01`, `BR-12` | `FR-06` / `US-07` | `SCR-01` (`MarketplaceScreen.jsx`), `COMP-02` (`FilterSidebar.jsx`), `COMP-03` (`CarCard.jsx`) | `In-Scope (v1.0)` |
| **RTM-07** | Goal 1: Transparent Pricing & Specs | `FT-06`: Detail Page & VN On-Road Estimator | `BL-08` | `BR-01`, `BR-06`, `BR-12` | `FR-07` / `US-08`, `US-09` | `SCR-02` (`VehicleDetailScreen.jsx`), `COMP-05`, `COMP-06` (`OnRoadCalculator.jsx`), `COMP-08` | `In-Scope (v1.0)` |
| **RTM-08** | Goal 1 & 4: Buyer Shortlisting | `FT-07`: Saved Vehicles (Wishlist) | `BL-11` | `BR-09`, `BR-11` | `FR-08` / `US-10` | `SCR-01`, `SCR-02`, `SCR-03`, `SCR-05` (`BuyerDashboardScreen.jsx`), `COMP-03` | `In-Scope (v1.0)` |
| **RTM-09** | Goal 1 & 3: Zero Bookings on Non-Available | `FT-10`: Test-Drive Appointment Booking | `BL-09` | `BR-07`, `BR-09` | `FR-09` / `US-11` | `SCR-02`, `SCR-05` (`BuyerDashboardScreen.jsx`), `MODAL-01` (`TestDriveModal`), `COMP-07` | `In-Scope (v1.0)` |
| **RTM-10** | Goal 3: Lead Mgmt & Sale Cascade | `FT-11`: Seller Appointment & Lead Mgmt | `BL-10` | `BR-05`, `BR-08` | `FR-10` / `US-12` | `SCR-06` (`SellerDashboardScreen.jsx`), `MODAL-02` (`ReasonModal`), `COMP-09` | `In-Scope (v1.0)` |
| **RTM-11** | Goal 2: `100%` Admin Moderation | `FT-13`: Admin Listing Moderation Workflow | `BL-05` | `BR-03`, `BR-04`, `BR-05` | `FR-11` / `US-13` | `SCR-08` (`AdminModerationScreen.jsx`), `MODAL-02` (`ReasonModal`), `COMP-10` | `In-Scope (v1.0)` |
| **RTM-12** | Goal 1 & 2: Standardized Catalog & Fees | `FT-14`: Vehicle Master Data & VN Fee Mgmt | `BL-02` | `BR-06`, `BR-10` | `FR-12` / `US-14` | `SCR-09` (`AdminMasterDataScreen.jsx`), `COMP-10` | `In-Scope (v1.0)` |
| **RTM-13** | v1.1 G1: Decision Efficiency | `FT-08`: Side-by-Side Vehicle Comparison | `BL-12` | `BR-01`, `BR-06`, `BR-13` | `FR-13` / `US-15` | Design Skill delta pending (`SCR-TBD`) | `In-Scope (v1.1 — Must)` |
| **RTM-14** | v1.1 G3: Retention | `FT-09`: In-App Price-Drop Alerts | `BL-14` | `BR-04`, `BR-11`, `BR-16` | `FR-16` / `US-18` | Design Skill delta pending (`SCR-05` badge + notification) | `In-Scope (v1.1 — Must)` |
| **RTM-15** | Deferred (`DEC-07`) | `FT-12`: In-App Real-Time Messaging | `BL-15` | `BR-09` | `FT-12` / `US-TBD` | Deferred | `Out-of-Scope (v1.1) → v2.0` |
| **RTM-16** | v1.1 G2: Trust & Freshness | `FT-15`: Listing Fraud / Stale Reporting & Admin Triage | `BL-13` | `BR-05`, `BR-10`, `BR-14`, `BR-15` | `FR-14`, `FR-15` / `US-16`, `US-17` | Design Skill delta pending (`SCR-08` report tab) | `In-Scope (v1.1 — Must)` |
| **RTM-17** | Excluded (`DEC-03`, `DEC-04`) | Online Escrow, Native Apps, New Cars, 3rd-Party Inspection | `BL-16`, `BL-17` | — | Excluded (`v2.0`) | Excluded | `Out-of-Scope (v1.0/v1.1)` |
| **RTM-18** | v1.1 G4: Quality Hardening | `BL-19` (no `FT-ID` by design) | `BL-19` | `BR-01`–`BR-12` (regression guard) | QA hardening items: auth `429`, browser-driven seller/admin journeys, Docker size, full WCAG | `SCR-01`–`SCR-09` + v1.1 delta (`NFR-09`, `NFR-10`) | `In-Scope (v1.1 — Must)` |
| **RTM-19** | v1.1 Stretch: Dealer Insight | `FT-16`: Listing View & Lead Conversion Analytics | `BL-18` | `BR-17` | `FR-17` / `US-19` | Design Skill delta pending | `Could-Have (v1.1 — stretch)` |

---

## 2. Prototype Screen & Component Coverage Audit

| Screen / Modal ID | Prototype Source File (`apps/prototype/src/`) | Linked Functional Req(s) | Linked Business Rule(s) | Coverage Status |
| :--- | :--- | :--- | :--- | :---: |
| **`SCR-01`** | `screens/MarketplaceScreen.jsx`, `components/FilterSidebar.jsx`, `components/CarCard.jsx` | `FR-06`, `FR-08` | `BR-01`, `BR-11`, `BR-12` | `100% Covered` |
| **`SCR-02`** | `screens/VehicleDetailScreen.jsx`, `components/OnRoadCalculator.jsx` | `FR-07`, `FR-08`, `FR-09` | `BR-01`, `BR-06`, `BR-07`, `BR-11`, `BR-12` | `100% Covered` |
| **`SCR-03`** | `screens/SellerStorefrontScreen.jsx` | `FR-03`, `FR-08` | `BR-01`, `BR-12` | `100% Covered` |
| **`SCR-04`** | `screens/AuthProfileScreen.jsx` | `FR-01`, `FR-02` | `BR-09` | `100% Covered` |
| **`SCR-05`** | `screens/BuyerDashboardScreen.jsx` | `FR-08`, `FR-09` | `BR-07`, `BR-08`, `BR-11`, `BR-12` | `100% Covered` |
| **`SCR-06`** | `screens/SellerDashboardScreen.jsx` | `FR-05`, `FR-10` | `BR-01`, `BR-03`, `BR-05`, `BR-08`, `BR-12` | `100% Covered` |
| **`SCR-07`** | `screens/CarListingFormScreen.jsx` | `FR-04` | `BR-02`, `BR-03`, `BR-04` | `100% Covered` |
| **`SCR-08`** | `screens/AdminModerationScreen.jsx` | `FR-11` | `BR-03`, `BR-04`, `BR-05`, `BR-12` | `100% Covered` |
| **`SCR-09`** | `screens/AdminMasterDataScreen.jsx` | `FR-12` | `BR-06`, `BR-10` | `100% Covered` |
| **`MODAL-01`** | `components/Modals.jsx` (`TestDriveModal`) | `FR-09` | `BR-07` | `100% Covered` |
| **`MODAL-02`** | `components/Modals.jsx` (`ReasonModal`) | `FR-10`, `FR-11` | `BR-05` | `100% Covered` |
| **`MODAL-03`** | `components/Modals.jsx` (`SoldConfirmModal`) | `FR-05`, `FR-10` | `BR-08` | `100% Covered` |

---

## 3. Non-Functional Requirements Traceability (`NFR-01`–`NFR-10`)

| NFR ID | Attribute | Applicable Screens / Modules | Verification Method |
| :--- | :--- | :--- | :--- |
| **`NFR-01`** | Performance (`< 500ms` search/filter) | `SCR-01`, `FR-06` | API latency & query benchmark on indexed search |
| **`NFR-02`** | Responsive Web (`1440px` / `375px`) | `SCR-01`–`SCR-09`, `MODAL-01`–`MODAL-03` | Viewport layout QA (0 overflow, mobile filter drawer, sticky CTA) |
| **`NFR-03`** | Backend RBAC (`403 Forbidden`) | All authenticated endpoints (`FR-01`–`FR-12`) | Integration authz tests across `Guest`, `Buyer`, `Seller`, `Admin` |
| **`NFR-04`** | Atomic Sale Cascade | `FR-05`, `FR-10`, `BR-08` | Transaction test verifying 0 orphaned `Pending`/`Confirmed` bookings |
| **`NFR-05`** | Media Validation Hygiene | `SCR-07`, `FR-04`, `BR-02` | File type (`JPG/PNG/WEBP`), size (`<= 5MB`), count (`3–15`) checks |
| **`NFR-06`** | Vietnam Localization & VND Format | `SCR-01`–`SCR-09`, `BR-12` | UI formatting inspection (`685 triệu ₫`, `685.000.000 ₫`, `tabular-nums`) |
| **`NFR-07`** | Comparison Performance (`< 500ms`) | `FR-13`, `BR-13` | API latency benchmark on comparison queries |
| **`NFR-08`** | Alert Latency (`≤60s`) | `FR-16`, `BR-16` | Timestamp diff: Admin approval → alert creation |
| **`NFR-09`** | Responsive/WCAG Full Sweep | `SCR-01`–`SCR-09` + v1.1 delta | Playwright `375×812` + `1440×900` sweep; labels/overflow/WCAG findings |
| **`NFR-10`** | Build & Deploy Footprint | Docker images, `docker-compose.prod.yml` | Image-size budget record + Docker deploy drill |

---

## 4. Self-Check & BA Sign-off (2026-12-14)

* [x] **100% Traceability:** v1.1 goals G1→`FT-08`/`BR-13`/`FR-13`/`US-15`, G2→`FT-15`/`BR-14`+`BR-15`/`FR-14`+`FR-15`/`US-16`+`US-17`, G3→`FT-09`/`BR-16`/`FR-16`/`US-18`, G4→`BL-19`/`NFR-09`+`NFR-10`.
* [x] **Prototype coverage:** all `SCR-01`–`SCR-09` / `MODAL-01`–`MODAL-03` from `apps/prototype/` are accounted for in `brd.md`; v1.1 delta screens are explicitly marked as a Design Skill follow-up.
* [x] **Zero Scope Creep:** no `Won't-Have` item (`FT-12`, `BL-16`, `BL-17`, email/push, CSV import, reminders, `Rescheduled`) appears in v1.1 functional requirements.
* [x] **Rule Continuity:** `BR-01`–`BR-12` unchanged; `BR-13`–`BR-17` are additive; no new listing/appointment state introduced.
* [ ] **Design delta:** design/prototype screens for `BR-13`–`BR-16` not yet created — next skill, non-blocking for BA lock.

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| Business Analyst | Senior BA Skill | Self-check passed; recommend lock | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — `docs/planning/` locked as Architect input** | 2026-12-14 |
