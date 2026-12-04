# Screen Specifications: DriveX

> **Traceability Rule:** Every screen ID (`SCR-01`–`SCR-09`) and modal (`MODAL-01`–`MODAL-03`) maps directly to locked MVP v1.0 Features (`FT-01`–`FT-07`, `FT-10`, `FT-11`, `FT-13`, `FT-14`) in `docs/product/feature-list.md`. Zero Out-of-Scope features (`FT-08`, `FT-09`, `FT-12`, `FT-15`, Online Escrow) are included.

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
