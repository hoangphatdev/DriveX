# Component Library Specification: DriveX

> **Scope Guardrail:** Components `COMP-01`–`COMP-10` implement the accepted v1.0 baseline (`FT-01`–`FT-07`, `FT-10`, `FT-11`, `FT-13`, `FT-14`). The v1.1 delta (`COMP-11`–`COMP-15`) implements only product-locked `FT-08`, `FT-09`, `FT-15` and stretch `FT-16`. Still excluded: `FT-12` chat (v2.0), online escrow, native apps. Prototype code is intentionally **not** changed in this release — this library is the specification for downstream implementation.

---

## 1. Navigation & Layout Components

### `COMP-01`: Global Navigation Header & Demo Role Switcher
* **Purpose:** Persistent top navigation across all screens plus a lightweight Prototype Role Switcher bar for instant walkthrough across **Guest / Buyer**, **Seller / Dealer**, and **Platform Admin** (`FT-01`).
* **Elements:**
  * **Demo Role Switcher Strip (Prototype utility):** Quick toggle pills (`Guest`, `Registered Buyer`, `Seller / Dealer`, `Platform Admin`) showing current active actor context.
  * **Main Header:** DriveX Logo, primary links (*Browse Cars*, *Post a Car* / *Seller Hub*, *Admin Console* — filtered by active role), and account utilities (*Saved Cars* with count badge, *My Appointments*, *Profile / Sign In*).
* **States:**
  * *Guest:* Shows *Sign In* and *Register* CTAs; clicking Buyer-only tabs prompts auth.
  * *Registered Buyer:* Shows *Saved Cars*, *My Appointments*, and Profile menu.
  * *Seller / Dealer:* Shows *Inventory & Leads*, *+ Post New Car*, *Public Storefront*, and Profile menu.
  * *Platform Admin:* Shows *Moderation Queue* (with pending count badge) and *Master Data & Fees*.

### `COMP-02`: Multi-Criteria Filter Sidebar / Mobile Drawer
* **Purpose:** Real-time filtering of active marketplace listings (`FT-05`, `US-07`).
* **Controls:**
  * Keyword search input (matches Title, Make, Model, Province).
  * **Make** dropdown + dependent **Model** dropdown (dynamically filtered by selected Make from Master Data `FT-14`).
  * **Price Range (VNĐ)** min/max inputs + quick range presets (`< 400M`, `400M–700M`, `700M–1B`, `> 1B`).
  * **Manufacturing Year** min/max selectors.
  * **Max ODO (km)** selector (`<= 20,000 km`, `<= 50,000 km`, `<= 100,000 km`, `Any`).
  * **Transmission** checkboxes (`AT`, `MT`).
  * **Fuel Type** checkboxes (`Gasoline`, `Diesel`, `Hybrid`, `Electric`).
  * **Body Type** selector (`Sedan`, `SUV / Crossover`, `Hatchback`, `MPV`, `Pickup`).
  * **Province / City** selector (`Hanoi`, `Ho Chi Minh City`, `Da Nang`, etc.).
  * **Reset Filters** button (always accessible, highlighted in empty state).

---

## 2. Automotive Domain Components

### `COMP-03`: Spacious Vehicle Listing Card (`CarCard`)
* **Purpose:** Consumer-friendly, scannable vehicle preview card for search results (`SCR-01`), storefronts (`SCR-03`), and Wishlist (`SCR-05`).
* **Anatomy:**
  * **Header Media:** 16:9 high-resolution thumbnail + top-left `COMP-04` (`StatusBadge`: `Available`, `Reserved`, or `Sold` in Wishlist) + top-right photo count pill (e.g., `6 photos`) + Wishlist heart button (`FT-07`).
  * **Title & Price:** `[Year] [Make] [Model] [Trim]` (`H3`) + compact VND price (`685 triệu ₫` or `1,15 tỷ ₫`, `tabular-nums`).
  * **Spec Pill Row (4 core decision metrics):** Icon-paired pills for `ODO (km)`, `Transmission (AT/MT)`, `Fuel Type`, and `Province`.
  * **Footer:** Seller badge (*Verified Dealership* with showroom icon vs. *Individual Seller*) + *View Details* CTA.

### `COMP-04`: Automotive & Appointment Status Badge (`StatusBadge`)
* **Purpose:** Enforce unambiguous state visibility across listings and bookings (`US-06`, `US-11`, `US-12`, `US-13`).
* **Variants:**
  * **Listing States:** `Draft`, `Pending Approval`, `Available`, `Reserved`, `Sold`, `Rejected`.
  * **Appointment States:** `Pending`, `Confirmed`, `Declined`, `Completed`, `Cancelled`.
* **Rules:** Strictly uses semantic color tokens from `docs/design/design-tokens.md`.

### `COMP-05`: Structured Vehicle Spec Grid & Legal Summary (`SpecGrid`)
* **Purpose:** High-clarity technical specification table and legal/inspection summary on `SCR-02` (`FT-06`, `US-08`).
* **Fields:** Make, Model, Body Type, Manufacturing Year, Mileage/ODO (`km`, `tabular-nums`), Transmission, Fuel Type, Exterior Color, Origin, Province/City, and Registration/Inspection/Legal Status summary box.

### `COMP-06`: Vietnam On-Road Cost Estimator Widget (`OnRoadCalculator`)
* **Purpose:** Calculate transparent Vietnam used-car ownership transfer costs dynamically from Admin Master Data (`FT-06`, `FT-14`, `US-09`).
* **Inputs:** Listed Vehicle Price (read-only, exact VND) + Target Registration **Province / City** selector (`Hanoi`, `Ho Chi Minh City`, `Da Nang`, `Other Provinces` — sourced from Master Data).
* **Calculated Breakdown Rows (exact VND, `tabular-nums`, e.g., `685.000.000 ₫`):**
  1. Vehicle Asking Price
  2. Used-Car Registration / Transfer Tax (2% — configurable in Master Data)
  3. Regional License Plate Fee (varies by Province/City tier)
  4. Road Maintenance Fee (1 year)
  5. Vehicle Inspection Fee
  6. Mandatory Civil Liability Insurance (TNDS)
  * **Summary Row:** **Estimated Total On-Road Cost** (highlighted in `--color-primary-50` with `--color-primary-600` total).
* **Mandatory Footer:** Reference disclaimer stating fees are estimates based on current Vietnam parameters and final amounts depend on official tax/registration authorities.

---

## 3. Booking, Seller & Admin Components

### `COMP-07`: Test-Drive Booking Modal (`TestDriveModal`)
* **Purpose:** Capture viewing/test-drive appointments (`FT-10`, `US-11`).
* **Elements:** Vehicle summary strip (photo, title, exact VND price, `StatusBadge`), notice banner when car is `Reserved` (*"Note: This vehicle currently has a hold/reservation in progress"*), Future Date input, Time Slot selector (`09:00 - 10:30`, `14:00 - 15:30`, `16:00 - 17:30`), Buyer Name & Vietnam Phone Number, Optional Note, Submit CTA.
* **Guards:**
  * Disabled/inaccessible for `Sold`, `Draft`, `Pending Approval`, or `Rejected` vehicles.
  * Prevents duplicate `Pending` or `Confirmed` bookings by the same buyer on the same vehicle + date + time slot.
  * If user is `Guest`, clicking *Book Test Drive* prompts sign-in/registration while preserving return target.

### `COMP-08`: Photo Gallery & Multi-Photo Uploader
* **Purpose:** Showcase 3–15 real photos on `SCR-02` and enforce the 3–15 photo rule in `SCR-07` (`FT-03`, `US-04`).
* **Seller Form Rules:** Shows live photo counter (`e.g., 5 / 15 photos`), blocks *Submit for Review* if `< 3` or `> 15` photos with clear inline validation message.

### `COMP-09`: Seller Lifecycle & Appointment Controls
* **Purpose:** Real-time inventory status transitions (`FT-04`, `US-06`) and lead management (`FT-11`, `US-12`).
* **Inventory Controls:** Quick transition actions (`Available` $\leftrightarrow$ `Reserved`, `Available/Reserved` $\rightarrow$ `Sold`). Selecting `Sold` triggers a confirmation modal warning that **all `Pending` test-drive requests for this vehicle will be automatically `Cancelled`**.
* **Appointment Controls:** `Confirm`, `Decline` (opens mandatory reason modal), `Mark Completed` (available on `Confirmed` bookings).

### `COMP-10`: Admin Moderation Queue Row & Master Data Table
* **Purpose:** Support 100% pre-publication listing review (`FT-13`) and non-destructive Master Data administration (`FT-14`).
* **Moderation Row (`ModerationRow`):** Thumbnail, Title, Seller Type & Name, Price (VND), ODO, Submitted timestamp, *Inspect Full Listing* button, **Approve** (`Available`), and **Reject** (opens mandatory rejection reason modal).
* **Master Data Table:** Tabs for *Makes & Models*, *Body Types*, and *Provinces & Vietnam Fee Parameters*. Includes *Add / Edit* and *Active / Inactive* soft-toggle (never hard-deletes records referenced by existing listings).

---

## 4. v1.1 Component Delta (`COMP-11`–`COMP-15`)

### `COMP-11`: Vehicle Comparison Table (`BR-13`, `FR-13`)
* **Purpose:** Side-by-side decision support for 2–3 public listings on `SCR-10`.
* **Elements:** Shared **Province/City** selector applied to every column; aligned rows for Asking Price, Year, ODO, Transmission, Fuel, Body Type, Province, Legal/Inspection Status, and On-Road Cost Estimate (`BR-06` formula).
* **Rules:** Only `Available`/`Reserved` listings selectable; <2 or >3 blocked; `Sold` column uses `--comparison-sold-overlay` with a `Sold` badge and disabled *Book Test Drive*; prices use `tabular-nums` VND (`BR-12`).

### `COMP-12`: Price-Drop Alert Badge & Toast (`BR-16`, `FR-16`)
* **Purpose:** Retention surface on `SCR-05` / global nav (`COMP-01`).
* **Elements:** Unread count badge using `--color-alert-unread`; toast/card showing old price → new price in `--color-price-drop`, vehicle thumbnail, and deep link to `SCR-02`.
* **Rules:** One alert per approved price change; dedupe while unread; never shown for `Sold`/non-public listings; `Sold` wishlist items keep their `Sold` badge (`BR-11`).

### `COMP-13`: Report Listing Modal / `MODAL-04` (`BR-14`, `FR-14`)
* **Purpose:** Mandatory-category report submission from `SCR-02`.
* **Elements:** Radio/category picker (`Stale / Sold elsewhere`, `Wrong specs or photos`, `Suspected fraud`), optional note field, Submit and Cancel.
* **Rules:** Category required (free text alone blocked, `BR-05`); duplicate `Open` report shows the existing status instead of a second form; Guest is prompted to sign in.

### `COMP-14`: Admin Report Queue Row & Resolution Drawer (`BR-15`, `FR-15`)
* **Purpose:** Triage surface inside `SCR-08` Reports tab.
* **Elements:** Row with vehicle, reporter, category, note, submitted timestamp and SLA indicator (24h); drawer with listing preview and actions `Dismiss`, `Requeue for moderation`, `Reject listing` (mandatory reason via `MODAL-02`), plus read-only audit fields (actor, timestamp, action, reason).
* **Rules:** `Open`/`Resolved` use report status tokens; reason required for `Reject listing`; no delete control (`BR-10`).

### `COMP-15`: Seller Report Outcome Banner (`BR-15`)
* **Purpose:** Surfaces the Admin resolution reason to the owning Seller on `SCR-06`.
* **Elements:** Inline banner above the affected listing row with resolution label and reason text.
* **Rules:** Read-only; `Requeue` shows the listing back in `Pending Approval`; `Reject listing` shows `Rejected` reason (`BR-05`).

### Extensions to existing components
* `COMP-01`: add *Reports* badge for Admin and *Price alerts* badge for Buyer — count only, no new navigation role.
* `COMP-04`: add `Open` / `Resolved` report badge variants using v1.1 tokens.
