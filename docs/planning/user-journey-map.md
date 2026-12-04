# User Journey Maps: DriveX

> **Scope Alignment:** Mapped strictly to locked `v1.0` MVP workflows across `SCR-01`–`SCR-09`, `MODAL-01`–`MODAL-03`, and Business Rules `BR-01`–`BR-12` in `docs/planning/brd.md`.

---

## 1. Journey Map 1 — Car Buyer (End-to-End Discovery to Test Drive)

- **Actor:** Car Buyer — Guest transitioning to Registered Buyer (e.g., *Minh Tuan Nguyen*, 31, HCMC, budget 450–700M VNĐ).
- **Scenario:** Searching for a verified used car in Vietnam within budget, calculating true regional on-road ownership costs, shortlisting favorites, and scheduling a test-drive appointment in under 3 minutes (`Goal 1`).

| Stage | 1. Discovery & Multi-Criteria Filtering | 2. Evaluation & On-Road Cost Check | 3. Wishlist & Test-Drive Scheduling | 4. Confirmation & Offline Viewing Outcome |
| :--- | :--- | :--- | :--- | :--- |
| **User Actions** | Opens DriveX (`SCR-01`), enters keyword, selects Make (*Mazda*), dependent Model (*CX-5*), Body Type, Price Range (`500M–800M VNĐ`), Max ODO, and Province (*Ho Chi Minh City*), and sorts results. | Clicks `CarCard` to open Vehicle Detail (`SCR-02`); inspects 3–15 photos (`COMP-08`), standardized specs (`COMP-05`), legal/inspection box, Seller badge (`SCR-03`), and selects target registration Province in `OnRoadCalculator` (`COMP-06`). | Clicks **Save to Wishlist** or **Book Test Drive**. If Guest, registers/logs in as `Buyer` (`SCR-04`) and returns to `SCR-02`. Selects future date, time slot, and confirms phone in `MODAL-01` on an `Available` car. | Tracks appointment status (`Pending` → `Confirmed` / `Declined` / `Cancelled`) in Buyer Dashboard (`SCR-05`); visits Seller address for offline inspection & test drive. |
| **Touchpoints** | `SCR-01` (`COMP-01`, `COMP-02` Filter Sidebar, `COMP-03` CarCard) | `SCR-02` (`COMP-04` StatusBadge, `COMP-05`, `COMP-06`, `COMP-08`), `SCR-03` Storefront | `SCR-04` Auth/Register, `MODAL-01` (`COMP-07` TestDriveModal) | `SCR-05` Buyer Dashboard (*Wishlist* & *My Appointments* tabs) |
| **Thoughts & Feelings** | _"Finally I don't have to scroll past cars that were already sold weeks ago."_ | _"Seeing the exact 2% transfer tax and regional plate fee in VNĐ helps me verify my true budget immediately."_ | _"Booking a slot takes seconds without calling five showrooms or losing my place after login."_ | _"If the car sells before my appointment, at least I know immediately instead of wasting a trip across the city."_ |
| **Pain Points / Risks** | Empty search dead-ends; inconsistent prices or hidden sold cars polluting results. | Confusion over whether a `Reserved` car can still be booked; unclear legal/inspection validity. | Duplicate accidental submissions; Guest losing vehicle context during sign-in; non-Buyer role confusion. | Wasted commute if a car sells while an appointment is `Pending` or `Confirmed`. |
| **System Opportunities (`BR` / `NFR`)** | Exclude `Draft`/`Pending`/`Rejected`/`Sold` (`BR-01`); `< 500ms` filter response (`NFR-01`); one-click Reset Filters (`FR-06`). | Live Master Data fee calculation (`BR-06`); exact `tabular-nums` VND (`BR-12`); clear `Available`/`Reserved` status (`COMP-04`). | Preserve return target on login; enforce `Available`-only booking & max 1 active booking per car (`BR-07`); Wishlist retains `Sold` badge (`BR-11`). | Auto-cancel `Pending` & `Confirmed` bookings with `"Vehicle has been sold"` reason (`BR-08`); Buyer can cancel active booking anytime (`FR-09`). |

---

## 2. Journey Map 2 — Seller / Dealership (Listing Creation to Sale Closure)

- **Actor:** Individual Seller (e.g., *Thao Vy Pham*, Da Nang, max 3 `Available` cars) & Verified Dealership Manager (e.g., *Hoang Nam Tran*, Hanoi, unlimited inventory).
- **Scenario:** Creating a standardized used-car listing, passing 100% Admin moderation, managing incoming buyer test-drive leads, and closing the offline sale cleanly (`Goal 2` & `Goal 3`).

| Stage | 1. Standardized Listing Creation | 2. Admin Moderation & Go-Live | 3. Lead & Appointment Handling | 4. Reservation & Sale Closure |
| :--- | :--- | :--- | :--- | :--- |
| **User Actions** | Registers as Individual Seller or Dealership (`SCR-04`), opens Seller Dashboard (`SCR-06`), clicks **+ Post New Car** (`SCR-07`), fills Master Data specs, uploads 3–15 real photos (`JPG/PNG/WEBP <= 5MB`), saves `Draft` or clicks **Submit for Review**. | Monitors `Pending Approval` in `SCR-06`. If `Rejected`, reads Admin feedback banner, edits specs/photos (`SCR-07`), and resubmits. Once `Available`, edits minor description typos directly or critical fields (triggering re-review). | Opens *Incoming Test-Drive Leads* tab (`SCR-06`), reviews Buyer name, phone, requested date/slot, and note; clicks **Confirm**, **Decline** (entering reason in `MODAL-02`), or **Mark Completed** after the visit. | Updates car status to `Reserved` after offline deposit, then **Mark Sold** (`MODAL-03`) upon sale completion; inspects public `SCR-03` Storefront. |
| **Touchpoints** | `SCR-04`, `SCR-06` KPI Strip, `SCR-07` Listing Form (`COMP-08`) | `SCR-06` Inventory Tab, `SCR-08` Admin Moderation Queue, `MODAL-02` | `SCR-06` Appointments Tab (`COMP-04`, `COMP-09`), `MODAL-02` | `SCR-06` Status Controls (`COMP-09`), `MODAL-03` Sold Confirmation, `SCR-03` |
| **Thoughts & Feelings** | _"Dependent Make → Model dropdowns and clear photo counters save me from formatting errors."_ | _"Knowing exactly why a listing was rejected lets me fix the ODO photo right away."_ | _"Every buyer inquiry is structured in one dashboard instead of scattered across Zalo and notebooks."_ | _"Marking the car Sold immediately stops new inquiries and notifies waiting buyers automatically."_ |
| **Pain Points / Risks** | Losing partially entered forms; hitting unexpected quota caps for individual sellers; accidentally unpublishing an `Available` car. | Re-moderation confusion when editing minor text vs. price/ODO; stalled listings without reason. | Missing context on why a lead was declined; managing appointments on cars already sold. | Buyers still showing up for confirmed/pending visits after vehicle handover. |
| **System Opportunities (`BR` / `NFR`)** | Support `Draft` saving (`FR-04`); enforce `1990`–current year & `3–15` photo validation (`BR-02`); enforce 3-car `Available` cap for Individual Sellers (`BR-03`). | Mandatory rejection reason (`BR-05`); re-trigger `Pending Approval` ONLY on critical field edits (`BR-04`); disallow `Draft` revert on live cars. | Enforce mandatory decline reason (`BR-05`); clear Buyer contact & slot details (`FR-10`). | Atomic `Sold` transition (`NFR-04`): hide from search (`BR-01`), lock spec/price edits (`BR-04`), auto-cancel `Pending` & `Confirmed` bookings (`BR-08`). |

---

## 3. Journey Map 3 — Platform Admin (Moderation & Master Data Governance)

- **Actor:** Platform Administrator / Moderator (e.g., *Lan Anh Le*, DriveX Operations).
- **Scenario:** Maintaining 100% listing quality through pre-publication inspection and keeping Vietnam vehicle catalogs and regional fee schedules up to date (`Goal 2`).

| Stage | 1. Moderation Queue Triage | 2. Full Listing Inspection | 3. Approval / Rejection Decision | 4. Master Data & Vietnam Fee Maintenance |
| :--- | :--- | :--- | :--- | :--- |
| **User Actions** | Logs into `SCR-08` Moderation Queue, checks pending badge count, and filters queue by `Pending Approval`. | Opens Inspection Drawer (`SCR-08`) to verify all 3–15 photos, Make/Model/Year/ODO/Price consistency, and legal/inspection text. | Clicks **Approve** (publishing to `Available`) or **Reject** (entering specific actionable feedback in `MODAL-02`). | Navigates to `SCR-09`, adds/activates/deactivates `Makes`, `Models`, `Body Types`, and updates regional `Provinces` & Vietnam fee parameters. |
| **Touchpoints** | `COMP-01` Navbar Badge, `SCR-08` Queue Table (`COMP-10`) | `SCR-08` Inspection Slide-Over Drawer | `SCR-08` Actions, `MODAL-02` Reason Modal | `SCR-09` Master Data & Vietnam Fee Console (`COMP-10`) |
| **System Opportunities (`BR`)** | Default filter to `Pending Approval`; enforce `403 Forbidden` against non-Admins (`BR-09`, `NFR-03`). | Single-drawer view of all specs, photos, and seller type (`FR-11`). | Enforce mandatory rejection reason (`BR-05`) and Individual Seller 3-car quota check (`BR-03`). | Enforce soft-deactivation (`Active`/`Inactive`, no hard-delete) (`BR-10`); immediately propagate fee updates to `SCR-02` (`BR-06`). |
