# Component Library Specification: DriveX

## 1. Navigation & Layout Components

### `COMP-01`: Global Navigation Header
* **Purpose:** Persistent top navigation across all pages.
* **Elements:** DriveX Logo, Primary Links (*Buy Cars*, *Sell Your Car*), Role Demo Switcher (Prototype only), Auth/Profile Menu (*Saved Cars*, *My Appointments*, *My Listings*).
* **States:** Guest (Login/Register CTAs) vs. Authenticated (User avatar + role badge).

### `COMP-02`: Multi-Criteria Filter Sidebar / Drawer
* **Purpose:** Filter vehicle inventory (`FT-05`).
* **Controls:** Keyword search input, Make & Model cascading dropdowns, Price Range slider/inputs (VNĐ), Manufacturing Year range, Max ODO selector, Transmission checkboxes (`AT`, `MT`), Fuel Type checkboxes (`Gasoline`, `Diesel`, `Hybrid`, `Electric`), City/Location selector, "Reset Filters" action.

---

## 2. Automotive Domain Components

### `COMP-03`: Vehicle Listing Card (`CarCard`)
* **Purpose:** Compact preview card in search results and seller inventory.
* **Anatomy:**
  * **Header Media:** 16:9 thumbnail image + top-left `StatusBadge` (`Available` / `Reserved` / `Sold`) + top-right photo count badge.
  * **Title & Price:** `[Year] [Make] [Model] [Trim]` + prominent Asking Price in VNĐ.
  * **Spec Pill Row:** 4 icon-paired pills (`ODO km`, `Transmission`, `Fuel`, `City`).
  * **Footer:** Seller badge (Verified Showroom vs. Individual Seller) + Quick Action button (*View Details* / *Edit Status*).

### `COMP-04`: Automotive Status Badge (`StatusBadge`)
* **Variants:** `Draft`, `Pending Approval`, `Available`, `Reserved`, `Sold`, `Rejected`.
* **Rules:** Uses semantic colors defined in `design-tokens.md`.

### `COMP-05`: On-Road Cost Estimator Widget (`OnRoadCalculator`)
* **Purpose:** Transparent breakdown of total purchase cost on the Vehicle Detail Page (`FT-06`).
* **Inputs:** Listed Vehicle Price (read-only), Registration City/Province selector (*Hanoi / HCMC / Other Provinces*).
* **Calculated Breakdown Rows:**
  * Listed Price
  * Registration Tax (Phí trước bạ — 2% for used cars in Vietnam)
  * License Plate & Inspection Fees (Phí cấp biển số & đăng kiểm)
  * Civil Liability Insurance (Bảo hiểm TNDS bắt buộc)
  * **Total Estimated On-Road Price** (Highlighted summary row).

---

## 3. Transaction & Moderation Components

### `COMP-06`: Test-Drive Booking Modal (`TestDriveModal`)
* **Purpose:** Schedule viewing/test-drive appointment (`FT-08`).
* **Elements:** Selected car mini-summary, Preferred Date picker, Time Slot selector (*Morning / Afternoon / Evening*), Buyer Contact Name & Phone, Optional Note, Submit CTA.
* **Disabled State:** Blocked if vehicle status is `Sold` or `Pending Approval`.

### `COMP-07`: Admin Moderation Action Bar & Queue Row (`ModerationRow`)
* **Purpose:** Review pending listings (`FT-09`).
* **Elements:** Thumbnail, Vehicle Title & Specs, Seller Name, Submitted Date, Quick Preview Trigger, **Approve** button (green), **Reject** button (triggers mandatory rejection reason input modal).
