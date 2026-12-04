# Screen Specifications: DriveX

> **Traceability Rule:** Every screen ID (`SCR-XX`) maps directly to Features (`FT-XX`) in `docs/product/feature-list.md`.

## `SCR-01`: Vehicle Marketplace & Search Feed
* **Linked Features:** `FT-05`
* **Target Actors:** Guest, Car Buyer
* **Layout Structure:**
  * **Top:** `COMP-01` Global Navigation Header + Hero Quick Search Bar.
  * **Left Column (25% desktop):** `COMP-02` Multi-Criteria Filter Sidebar.
  * **Main Column (75% desktop):** Active filter chips, total result count, Sort dropdown (*Newest, Price: Low to High, Price: High to Low, Lowest ODO*), and 3-column grid of `COMP-03` (`CarCard`).
* **UI States:**
  * *Default:* Displays only listings with status `Available` (and optionally `Reserved` with badge). `Draft`, `Pending Approval`, and `Sold` cars are excluded.
  * *Empty State:* Illustration + *"No vehicles match your current filters"* + **Clear All Filters** button.

---

## `SCR-02`: Vehicle Detail Page & On-Road Cost Estimator
* **Linked Features:** `FT-06`, `FT-08`
* **Target Actors:** Guest, Car Buyer
* **Layout Structure:**
  * **Left Column (65%):** High-res Image Gallery (main preview + thumbnails), Key Specs Summary Grid (Year, ODO, Transmission, Fuel, Body Type, Origin, Color), Seller Description, and Inspection/Legal Notes.
  * **Right Sticky Column (35%):**
    * Price & Title Card + `StatusBadge`.
    * Primary CTA: **Book Test Drive / Viewing** (opens `COMP-06`) + Secondary CTA: **Call Seller**.
    * Seller/Showroom Info Card (`FT-02`).
    * `COMP-05` **On-Road Cost Estimator Widget**.

---

## `SCR-03`: Authentication (Login / Register)
* **Linked Features:** `FT-01`
* **Target Actors:** Guest
* **Layout Structure:** Centered card with tab switcher (*Login* / *Create Account*), role selector during registration (*I want to buy a car* vs. *I want to sell cars*), email/phone, and password inputs.

---

## `SCR-04`: Buyer Dashboard (Appointments & Saved Vehicles)
* **Linked Features:** `FT-08`
* **Target Actors:** Registered Buyer
* **Layout Structure:** Tabbed view:
  1. *My Test-Drive Appointments:* List of scheduled viewings with Vehicle info, Date/Time, Seller address, and Appointment Status (`Pending`, `Confirmed`, `Cancelled` with reason if car was sold).
  2. *Saved Vehicles:* Grid of bookmarked `CarCard` items.

---

## `SCR-05`: Seller / Showroom Inventory Dashboard
* **Linked Features:** `FT-02`, `FT-04`, `FT-08`
* **Target Actors:** Seller / Dealer
* **Layout Structure:**
  * **Top KPI Summary Strip:** Total Active Cars, Pending Approval, Reserved, Sold, Pending Test Drives.
  * **Primary Action Button:** **+ Post New Car** (navigates to `SCR-07`).
  * **Tabbed Management View:**
    * *My Listings Table/Grid:* Filter by status (`All`, `Pending`, `Available`, `Reserved`, `Sold`) with quick status transition dropdown (`Available` → `Reserved` → `Sold`) and Edit button.
    * *Incoming Test-Drive Requests:* List of buyer requests with **Confirm**, **Reschedule**, or **Decline** actions.

---

## `SCR-06`: Admin Moderation & Master Data Console
* **Linked Features:** `FT-09`, `FT-10`
* **Target Actors:** Platform Admin
* **Layout Structure:**
  * **Left Admin Sidebar:** *Listing Moderation Queue*, *All Vehicles*, *Master Data (Makes & Models)*.
  * **Main Panel (Tab 1 — Moderation Queue `FT-09`):** Table of `COMP-07` (`ModerationRow`) for `Pending Approval` listings with instant preview drawer and Approve/Reject actions.
  * **Main Panel (Tab 2 — Master Data `FT-10`):** CRUD table for Vehicle Makes, dependent Models, and regional On-Road Tax/Fee presets.

---

## `SCR-07`: Create / Edit Vehicle Listing Form
* **Linked Features:** `FT-03`
* **Target Actors:** Seller / Dealer
* **Layout Structure:** Multi-section structured form:
  1. *Basic Vehicle Info:* Make (dropdown), Model (dependent dropdown), Manufacturing Year, Body Type.
  2. *Technical Specs:* Mileage / ODO (km), Transmission (`AT`/`MT`), Fuel Type, Engine/Drivetrain, Exterior Color.
  3. *Pricing & Location:* Asking Price (VNĐ formatted), Province/City, District.
  4. *Media & Description:* Photo uploader (3–15 images) + Seller condition notes.
  5. *Form Footer:* **Save Draft** and **Submit for Approval** buttons.
