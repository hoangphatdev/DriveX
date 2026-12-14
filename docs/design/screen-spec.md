# Screen Specifications: DriveX

> **Traceability Rule:** `SCR-01`–`SCR-09` and `MODAL-01`–`MODAL-03` map to the accepted v1.0 features (`FT-01`–`FT-07`, `FT-10`, `FT-11`, `FT-13`, `FT-14`). v1.1 adds `SCR-10` (`FT-08`) and `MODAL-04` (`FT-15`) and extends `SCR-02`, `SCR-05`, `SCR-06`, `SCR-08`. v2.0 adds `SCR-11`–`SCR-14`, `MODAL-05`, `MODAL-06` (deposit/escrow, inspection, chat, KYC) and extends `SCR-02`, `SCR-05`, `SCR-06`, `SCR-08`. Still excluded from v2.0 screens: native apps, New Car (`FT-20`), EMI (`FT-21`). This is specification-only: `apps/prototype/` is intentionally unchanged.

---

## `SCR-01`: Vehicle Marketplace & Multi-Criteria Search Feed
* **Linked Features:** `FT-05`, `FT-07`
* **Target Actors:** Guest, Registered Buyer
* **Layout Structure:**
  * **Top:** `COMP-01` Global Navigation Header + Hero Quick Search Bar (keyword input + Province quick select + Body Type quick chips).
  * **Left Column (Desktop `280px` / Mobile Slide-over Drawer):** `COMP-02` Multi-Criteria Filter Sidebar (Make, dynamic Model, Price Range VNĐ, Year Range, Max ODO, Transmission, Fuel Type, Body Type, Province).
  * **Main Column:** Active filter chips, live vehicle count, Sort dropdown (*Newest*, *Price: Low to High*, *Price: High to Low*, *Lowest ODO*), and spacious 2–3 column grid of `COMP-03` (`CarCard`) displaying compact VND prices (`685 triệu ₫`, `1,15 tỷ ₫`).
* **UI States & Business Rules:**
  * *Default:* Shows **only** `Available` and `Reserved` listings. `Draft`, `Pending Approval`, `Rejected`, and `Sold` listings are strictly excluded (`US-07`).
  * *Empty State:* Clear message *"No vehicles match your current filters"* with one-click **Reset Filters** CTA.

---

## `SCR-02`: Vehicle Detail Page & Vietnam On-Road Cost Estimator
* **Linked Features:** `FT-06`, `FT-07`, `FT-10`, `FT-02`
* **Target Actors:** Guest, Registered Buyer (also inspectable via direct URL)
* **Layout Structure:**
  * **Left Column (65% Desktop):** `COMP-08` Interactive Photo Gallery (main stage + thumbnails), `COMP-05` Standardized Spec Grid (Make, Model, Body Type, Year, ODO, Transmission, Fuel Type, Exterior Color, Origin, Province) + Legal/Inspection Status card + Seller Description.
  * **Right Sticky Column (35% Desktop):**
    * Title, `COMP-04` `StatusBadge`, and exact full VND price (`685.000.000 ₫`, `tabular-nums`).
    * Primary CTA: **Book Test Drive** (opens `MODAL-01`) + Secondary CTA: **Save to Wishlist** / **Saved**.
    * Seller/Dealership Summary Card with type badge, address/province, phone number, and link to `SCR-03` Public Storefront.
    * `COMP-06` **Vietnam On-Road Cost Estimator Widget** (live calculation by Province sourced from `SCR-09` Master Data).
* **UI States & Business Rules:**
  * *Reserved State:* Displays `Reserved` badge and allows test-drive booking with a notice that a hold is in progress (`US-11`).
  * *Sold State:* Direct URL remains viewable with a prominent *"This vehicle has been sold"* banner and **disabled** *Book Test Drive* CTA (`0%` new bookings allowed, `US-08`, `US-11`).

---

## `SCR-03`: Seller / Dealership Public Storefront
* **Linked Features:** `FT-02`
* **Target Actors:** Guest, Registered Buyer, Seller/Dealer (preview)
* **Layout Structure:**
  * **Storefront Header Banner:** Seller / Showroom Name, badge (`Dealership / Showroom` vs. `Individual Seller`), Province/Address, Contact Phone Number, and short bio/description.
  * **Active Inventory Grid:** Grid of `COMP-03` (`CarCard`) showing only that seller's `Available` and `Reserved` listings (`US-03`).
* **Business Rules:** `Draft`, `Pending Approval`, `Rejected`, and `Sold` listings are strictly hidden from the public storefront.

---

## `SCR-04`: Authentication (Login / Register) & Personal Profile
* **Linked Features:** `FT-01`
* **Target Actors:** Guest, Registered Buyer, Seller/Dealer
* **Layout Structure:**
  * **Auth View (when Guest):** Tabbed centered card (*Sign In* / *Create Account*). Registration includes role selector (`Buyer`, `Individual Seller`, `Dealership / Showroom`). Selecting `Dealership / Showroom` dynamically reveals required **Showroom Name** and **Showroom Address** inputs (`US-01`).
  * **Profile View (when Authenticated):** Form to update Display Name, Vietnam Phone Number, Province, and a separate *Change Password* section requiring Current Password confirmation (`US-02`).

---

## `SCR-05`: Buyer Dashboard (Saved Vehicles & My Appointments)
* **Linked Features:** `FT-07`, `FT-10`
* **Target Actors:** Registered Buyer
* **Layout Structure:**
  * **Tab 1 — Saved Vehicles (Wishlist):** Grid of saved `CarCard` items with quick Remove button. If a saved vehicle transitions to `Sold`, it remains visible with a prominent `Sold` badge (`US-10`).
  * **Tab 2 — My Appointments:** List/cards of submitted test-drive requests showing Vehicle thumbnail/title, Date & Time Slot, Seller Name & Address, `StatusBadge` (`Pending`, `Confirmed`, `Declined`, `Completed`, `Cancelled`), Seller/System Reason (when `Declined` or auto-`Cancelled` due to `Sold`), and **Cancel Appointment** action for `Pending` or `Confirmed` bookings (`US-11`).

---

## `SCR-06`: Seller / Dealership Dashboard (Inventory & Leads)
* **Linked Features:** `FT-03`, `FT-04`, `FT-11`
* **Target Actors:** Seller / Dealership
* **Layout Structure:**
  * **Top KPI Strip:** Total Listings, `Available`, `Reserved`, `Pending Approval`, `Sold`, and `Pending Appointments`.
  * **Header Actions:** **+ Post New Car** (navigates to `SCR-07`) and **View Public Storefront** (`SCR-03`).
  * **Tab 1 — My Inventory:** Filter pills by status (`All`, `Draft`, `Pending Approval`, `Rejected`, `Available`, `Reserved`, `Sold`). Each row/card shows photo, title, price, ODO, `StatusBadge`, Admin rejection reason banner (when `Rejected`), Edit CTA, and `COMP-09` status lifecycle selector (`Available` $\leftrightarrow$ `Reserved` $\rightarrow$ `Sold`).
  * **Tab 2 — Incoming Appointments & Leads:** Table/cards of buyer test-drive requests with vehicle info, buyer name, phone, requested date/time, note, and actions (`Confirm`, `Decline` $\rightarrow$ `MODAL-02`, `Mark Completed`).
* **Business Rules:** Marking a vehicle `Sold` triggers `MODAL-03` confirmation and automatically sets all `Pending` appointments for that vehicle to `Cancelled` with reason *"Vehicle has been sold"* (`US-06`).

---

## `SCR-07`: Create / Edit Used Car Listing Form
* **Linked Features:** `FT-03`
* **Target Actors:** Seller / Dealership
* **Layout Structure:**
  * **Section 1 — Vehicle Identity:** Listing Title, Make (from Master Data), Dependent Model (filtered by Make), Body Type, Manufacturing Year (`1980`–current year).
  * **Section 2 — Technical Specs & Pricing:** Mileage/ODO (`km >= 0`), Transmission (`AT`/`MT`), Fuel Type, Exterior Color, Asking Price (`VND > 0`), Province/City, Registration & Inspection/Legal Status.
  * **Section 3 — Photos & Description:** `COMP-08` Photo Uploader/Manager enforcing `3` to `15` photos + Seller description.
  * **Form Footer:** **Save as Draft** (`Draft`) and **Submit for Review** (`Pending Approval`).
* **Business Rules:**
  * Editing critical fields on an `Available` or `Rejected` listing and saving transitions it back to `Pending Approval` (`US-05`).
  * Listings in `Sold` status have technical specs and pricing locked against editing (`US-05`).

---

## `SCR-08`: Admin Listing Moderation Queue & Inspection Drawer
* **Linked Features:** `FT-13`
* **Target Actors:** Platform Admin
* **Layout Structure:**
  * **Top Summary & Filter Tabs:** `Pending Approval` (default queue), `Available`, `Rejected`, `All Listings`.
  * **Queue Table:** `COMP-10` (`ModerationRow`) listing vehicle thumbnail, title, price, ODO, seller name/type, submission date, and actions (*Inspect*, *Approve*, *Reject*).
  * **Inspection Drawer / Preview Panel:** Displays all 3–15 photos, full standardized specs, legal/inspection notes, and Seller details so the Admin can verify 100% quality before approving (`US-13`).
  * **Actions:** **Approve** transitions listing immediately to `Available`; **Reject** opens `MODAL-02` requiring a mandatory rejection reason and transitions listing to `Rejected`.

---

## `SCR-09`: Admin Master Data & Vietnam Fee Configuration Console
* **Linked Features:** `FT-14`
* **Target Actors:** Platform Admin
* **Layout Structure:**
  * **Tab 1 — Vehicle Catalog (`Makes`, `Models`, `Body Types`):** Structured tables to add/edit entries and toggle `Active` / `Inactive` status (`US-14`). Records referenced by existing listings cannot be hard-deleted.
  * **Tab 2 — Provinces & Vietnam On-Road Fee Schedule:** Manage Provinces/Cities and regional fee parameters (Transfer Tax %, License Plate Fee tiers, Road Maintenance Fee, Inspection Fee, Civil Liability Insurance). Changes immediately update `COMP-06` (`OnRoadCalculator`) across `SCR-02` and filters in `SCR-01`/`SCR-07`.

---

## Modals & Dialogs (`MODAL-01` → `MODAL-03`)
* **`MODAL-01`: Test-Drive Booking Modal (`COMP-07`)** — Triggered from `SCR-02` for `Available`/`Reserved` vehicles (`FT-10`).
* **`MODAL-02`: Mandatory Reason Modal** — Used by Seller when declining an appointment (`SCR-06`, `FT-11`) and by Admin when rejecting a listing (`SCR-08`, `FT-13`).
* **`MODAL-03`: Mark Vehicle as Sold Confirmation Modal** — Warns Seller that confirming `Sold` removes the car from active search, locks spec/price edits, and auto-cancels all `Pending` appointments (`SCR-06`, `FT-04`).

---

## v1.1 Screen Delta (Specification Only — Prototype Not Modified)

### `SCR-10`: Side-by-Side Vehicle Comparison *(new — `FT-08`, `US-15`, `BR-13`, `FR-13`)*
* **Target Actors:** Guest, Registered Buyer
* **Layout Structure:**
  * **Header:** Page title, selection summary (`2–3 vehicles`), and one **shared Province/City selector** applied to every column's on-road estimate (`BR-06`).
  * **Main:** `COMP-11` comparison table — columns per vehicle (thumbnail, title, exact VND price, `StatusBadge`), aligned rows for Year, ODO, Transmission, Fuel, Body Type, Province, Legal/Inspection Status, and On-Road Cost Estimate.
  * **Footer / CTA:** *Book Test Drive* per column (disabled with `Sold` overlay for non-public states), *Save to Wishlist* for authenticated Buyers.
* **UI States & Business Rules:** `Available`/`Reserved` only; <2 or >3 blocked; a `Sold` (or any non-public) listing is rejected by the API with `404 LISTING_NOT_PUBLIC` per `api-spec.md` §10, so no `Sold` column is rendered (API contract wins over the earlier badge copy); mobile layout stacks columns into a horizontally scrollable table with the province selector above it. `NFR-07 < 500ms` — measured 38 ms in V1 evidence.

### `MODAL-04`: Report Listing Reason Modal *(new — `FT-15`, `US-16`, `BR-14`, `FR-14`)*
* **Trigger:** *Report this listing* action on `SCR-02` (authenticated Buyer).
* **Elements:** `COMP-13` — mandatory category picker (`Stale / Sold elsewhere`, `Wrong specs or photos`, `Suspected fraud`), optional note, Submit / Cancel.
* **States:** blank category blocks Submit; duplicate `Open` report shows existing status; Guest is prompted to sign in with return target.

### Extensions to existing screens
* **`SCR-02`:** add a secondary *Report this listing* action → `MODAL-04`; no change to the estimator or booking CTA (`BR-07` unchanged).
* **`SCR-05`:** add `COMP-12` price-drop unread badge on Wishlist and a toast/card with old → new price and deep link (`BR-16`); `Sold` items keep their existing badge (`BR-11`).
* **`SCR-06`:** add `COMP-15` read-only report-outcome banner above the affected listing row (`BR-15`); the existing price-edit path stays as `SCR-07` + re-moderation (`BR-04`).
* **`SCR-08`:** add a **Reports** tab alongside `Pending Approval`/`Available`/`Rejected`/`All Listings`; rows use `COMP-14`, resolution opens a drawer with `Dismiss`, `Requeue for moderation`, `Reject listing` (`MODAL-02` reason) and read-only audit fields (`BR-15`).

### Design Sign-off & Handoff (2026-12-14)
| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| UI/UX Designer | Senior Design Skill | Delta specified; self-check passed | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — v1.1 design specification locked** | 2026-12-14 |

> `docs/design/` is the visual/structural reference for downstream Architect and Developer skills. Per user decision, **no prototype code was created or modified** in this release; `apps/prototype/` remains the accepted v1.0 walkthrough.

---

## v2.0 Screen Delta (Specification Only — Prototype Not Modified)

### `SCR-11`: Deposit & Escrow Status *(new — `FT-17`, `US-20`, `US-21`, `BR-18`, `BR-19`, `FR-18`, `FR-19`)*
* **Target Actors:** Registered Buyer, Verified Dealer (own listing), Platform Admin
* **Layout Structure:**
  * **Header:** Listing summary (photo, title, asking price exact VND) + `COMP-16` deposit amount (5% clamped 1M–20M) and 48h hold countdown (`--color-hold-countdown`).
  * **Main:** `COMP-17` escrow stepper (`HELD → RELEASED | REFUNDED`), inspection gate indicator, reason display on refund, read-only ledger timeline.
* **UI States & Business Rules:** sandbox-only copy ("thanh toán thử nghiệm — không thu tiền thật"); release control hidden/disabled until inspection `COMPLETED`; duplicate retry returns existing hold; expired hold shows auto-refund reason.

### `SCR-12`: Inspection Booking & Result *(new — `FT-18`, `US-22`, `BR-20`, `FR-20`)*
* **Target Actors:** Buyer / Seller (after `HELD`), Admin (view/override), External Inspector (off-platform)
* **Layout Structure:** future slot picker (`MODAL-06`), booking summary, result panel (`COMP-18`: overall PASS/FAIL, accident/flood/ODO/technical findings, photos), trust badge preview.
* **UI States & Business Rules:** booking blocked without `HELD`; past slot invalid; `COMPLETED` shows trust badge on `SCR-02`; `FAILED` critical opens refund path and never shows the badge; 48h SLA indicator from hold start.

### `SCR-13`: Listing Chat Thread *(new — `FT-12`, `US-23`, `BR-21`, `FR-21`)*
* **Target Actors:** Registered Buyer (participant), owning Seller/Dealer, Platform Admin (moderation)
* **Layout Structure:** `COMP-19` — header (listing + counterparty), message list (`--chat-bubble-own/other`), composer (≤1000 chars, counter, send), closed-history banner.
* **UI States & Business Rules:** participants only; third-party denied; rate-limit/over-length inline errors; read-only when listing `Sold`; admin moderation flag/read-only view with audit note.

### `SCR-14`: Admin KYC & Escrow Console *(new — `FT-19`, `US-21`, `US-24`, `BR-19`, `BR-22`, `FR-19`, `FR-22`)*
* **Target Actors:** Platform Admin
* **Layout Structure:** tabs *KYC Review* / *Escrow & Disputes*; `COMP-21` queue rows + ledger drawer; `COMP-20` document list and approve/reject (reason required via `MODAL-02` pattern).
* **UI States & Business Rules:** release disabled until inspection `COMPLETED`; refund requires reason; dispute age indicator (≤7d target); ledger read-only.

### `MODAL-05`: Deposit Confirm (Sandbox) *(new — `FT-17`, `BR-18`)*
* **Trigger:** *Đặt cọc giữ xe* action on `SCR-02` (authenticated Buyer, verified dealer).
* **Elements:** `COMP-16` — amount breakdown (asking price, 5%, clamped deposit), 48h hold terms, sandbox disclaimer, Confirm/Cancel.
* **States:** unverified dealer → blocked with KYC message; existing `HELD` → shows current hold instead of a second form.

### `MODAL-06`: Inspection Booking *(new — `FT-18`, `BR-20`)*
* **Trigger:** *Đặt kiểm định* action on `SCR-11` after `HELD`.
* **Elements:** future date/time slot picker, location/contact confirmation, Submit/Cancel using the `MODAL-01` layout patterns.
* **States:** past slot invalid; double-booking the same deposit blocked.

### Extensions to existing screens (v2.0)
* **`SCR-02`:** add *Đặt cọc giữ xe* CTA → `MODAL-05`, inspection trust badge, KYC badge, and *Nhắn tin* entry → `SCR-13`; estimator/booking rules unchanged (`BR-06`, `BR-07`).
* **`SCR-05`:** add a **Deposits** tab linking to `SCR-11`/`SCR-12` (status pill + countdown) alongside Wishlist/Appointments.
* **`SCR-06`:** add tabs **Deposits/Inspection** and **Analytics** (`COMP-22` funnel), plus `COMP-20` KYC card; seller status actions unchanged (`BR-08`).
* **`SCR-08`:** add navigation to `SCR-14` (KYC & Escrow); moderation queue/drawer unchanged (`BR-04`, `BR-15`).
* **`SCR-03`:** show `COMP-20` verified badge next to dealer identity when KYC is `VERIFIED`.

### v2.0 Design Sign-off & Handoff (2026-12-14)
| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| UI/UX Designer | Senior Design Skill | v2.0 delta specified; self-check passed | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — v2.0 design specification locked** | 2026-12-14 |

> `docs/design/` is the visual/structural reference for downstream Architect and Developer skills. Per user decision, **no prototype code was created or modified** in this release; `apps/prototype/` remains the accepted v1.0 walkthrough. Launch command for the existing prototype: `cd apps/prototype && npm run dev`.
