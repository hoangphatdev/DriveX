# MVP, Product Roadmap & Product Validation: DriveX

## 1. Product Roadmap

### Phase 1: MVP — v1.0 (Current Focus)
* **Core Objective:** Validate the end-to-end Vietnam used-car marketplace loop: Sellers publish standardized car listings $\rightarrow$ Admins moderate `100%` of listings $\rightarrow$ Buyers search, estimate Vietnam on-road costs, save favorites, and book test drives in `< 3 minutes` $\rightarrow$ Sellers confirm appointments and maintain real-time `Available / Reserved / Sold` status.
* **Included Features (`Must-Have`):**
  * `BL-01` (`FT-01`): User Registration, Login, RBAC & Profile
  * `BL-02` (`FT-14`): Vehicle Master Data & Vietnam Fee Configuration
  * `BL-03` (`FT-02`): Seller / Dealership Public Profile & Inventory Storefront
  * `BL-04` (`FT-03`): Standardized Used-Car Listing Creation & Editing
  * `BL-05` (`FT-13`): Admin Listing Moderation Workflow
  * `BL-06` (`FT-04`): Vehicle Lifecycle Status Management
  * `BL-07` (`FT-05`): Multi-Criteria Search, Filtering & Sorting
  * `BL-08` (`FT-06`): Vehicle Detail Page & Vietnam On-Road Cost Estimator
  * `BL-09` (`FT-10`): Test-Drive & Viewing Appointment Booking
  * `BL-10` (`FT-11`): Seller Appointment & Lead Management Dashboard
  * `BL-11` (`FT-07`): Saved Vehicles (Wishlist)
* **Delivery Milestones:**
  * *M1:* Lock Product Artifacts (`docs/product/`)
  * *M2:* Complete Design System & Interactive Prototype (`docs/design/`, `apps/prototype/`)
  * *M3:* Complete System Architecture & MVP Implementation (`docs/architecture/`, `apps/`)

### Phase 2: Post-MVP — v1.1 (Conversion & Retention Optimization)
* **Core Objective:** Enhance buyer comparison tools, marketplace trust signals, and dealer engagement metrics.
* **Planned Features (`Should-Have` & `Could-Have`):**
  * Side-by-side comparison of 2–3 vehicles (`FT-08` / `BL-12`).
  * Buyer fraud / stale listing reporting workflow (`FT-15` / `BL-13`).
  * Automated price-drop notifications for Wishlist vehicles (`FT-09` / `BL-14`).
  * In-app real-time messaging between Buyers and Sellers (`FT-12` / `BL-15`).
  * Listing view analytics and lead conversion metrics for Dealerships.

### Phase 3: Future Expansion — v2.0 (Full Transaction Ecosystem)
* **Core Objective:** Expand into financial transactions, new vehicles, third-party inspection services, and native mobile channels.
* **Planned Features (`Won't-Have` in v1.0):**
  * Online vehicle reservation deposit & escrow payment gateway (`BL-16`).
  * Native iOS / Android Mobile Applications, New Car segment expansion, and 3rd-party physical vehicle inspection booking (`BL-17`).

---

## 2. Product Validation Plan

### A. MVP Success Metrics (KPIs)
| Metric Category | Specific KPI | Target Benchmark | Measurement Method |
| :--- | :--- | :--- | :--- |
| **Core Flow Efficiency** | Time for a buyer to filter vehicles, review on-road cost, and submit a test-drive request | `< 3 minutes` | Usability Test / End-to-End User Flow Audit |
| **Moderation Integrity** | Percentage of publicly visible listings approved by a Platform Admin | `100%` | State-transition verification (`Pending Approval` $\rightarrow$ `Available`) |
| **Inventory & Booking Stability** | New test-drive bookings created on `Sold` vehicles & state-transition defects | `0%` bookings on `Sold` cars (`0` critical defects) | Acceptance Criteria Verification (`US-06`, `US-11`, `US-12`) |

### B. MVP Release Go / No-Go Checklist
* [x] **100% Traceability:** Every goal in `product-goals-scope.md` maps to at least one MVP feature in v1.0 (`Goal 1` $\rightarrow$ `FT-05, FT-06, FT-10`; `Goal 2` $\rightarrow$ `FT-03, FT-13, FT-14`; `Goal 3` $\rightarrow$ `FT-04, FT-10, FT-11`; `Goal 4` $\rightarrow$ `FT-01, FT-02, FT-07`).
* [x] **100% Coverage:** Every `Must-Have` item in `product-backlog.md` (`BL-01` through `BL-11`) has complete User Stories (`US-01` through `US-14`) and testable Acceptance Criteria.
* [x] **Zero Scope Creep:** Zero `Out-of-Scope` or `Won't-Have` items (`BL-12` through `BL-17`) leaked into v1.0.
* [x] **Role Integrity:** Permissions and workflows are strictly isolated across *Guest / Registered Buyer*, *Seller / Dealership*, and *Platform Admin* in specifications (implementation verification required before M3 release sign-off).
