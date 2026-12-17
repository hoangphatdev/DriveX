# Product Goals & Scope: DriveX

## 1. Product & Business Goals (SMART Goals)
* **Goal 1 (Discovery & Booking Efficiency):** Buyers can search, filter used vehicles, review estimated Vietnam on-road costs, and submit a test-drive or viewing appointment request in **under 3 minutes**.
* **Goal 2 (Supply Quality & Moderation Integrity):** **100% of newly submitted and critically edited vehicle listings** undergo mandatory Admin moderation (`Pending Approval`) before becoming publicly visible (`Available`).
* **Goal 3 (Real-Time Inventory Accuracy):** Vehicle availability states (`Available`, `Reserved`, `Sold`) are updated in real time, guaranteeing **0% new test-drive bookings** on `Sold` vehicles and automatically cancelling pending appointments when a car is marked `Sold`.
* **Goal 4 (MVP Delivery Completeness):** Deliver an end-to-end, full-stack Responsive Web Application for the Vietnam used-car market within the academic/project timeline by strictly locking scope to Option B (Lead Generation & Appointment Booking).

## 2. Locked MVP Scope (In-Scope — v1.0)
*Only the modules and features listed below are permitted for UI/UX design and development in v1.0:*
1. **Account, Authentication & Public Profile (`EP-01`):** User registration, login, role-based access control (*Guest, Registered Buyer, Individual Seller / Dealership, Platform Admin*), personal profile updates, and public Seller/Dealership storefront pages displaying active inventory (`FT-01`, `FT-02`).
2. **Car Inventory & Lifecycle Management (`EP-02`):** Standardized used-car listing creation and editing (Make, Model, Manufacturing Year, Mileage/ODO, Transmission, Fuel Type, Body Type, Asking Price in VND, Province, Legal/Inspection status, and 3–15 real photos) with strict lifecycle transitions: *Draft $\rightarrow$ Pending Approval $\rightarrow$ Available $\rightarrow$ Reserved $\rightarrow$ Sold* (`FT-03`, `FT-04`).
3. **Search, Filtering, Cost Estimation & Wishlist (`EP-03`):** Keyword search and multi-criteria filtering (Make, Model, Price Range, Year, ODO, Transmission, Fuel Type, Body Type, Province) with sorting; comprehensive vehicle detail page with a Vietnam On-Road Cost Estimator (transfer registration tax, regional license plate fee, road maintenance fee, mandatory civil liability insurance, inspection fee); and Registered Buyer Wishlist (`FT-05`, `FT-06`, `FT-07`).
4. **Lead Generation & Test-Drive Booking (`EP-04`):** Registered Buyers submit viewing/test-drive appointment requests for `Available` or `Reserved` cars; Sellers/Dealers confirm, decline (with reason), or mark appointments completed in a centralized dashboard, with automatic cancellation of `Pending` appointments when a vehicle transitions to `Sold` (`FT-10`, `FT-11`).
5. **Admin Moderation & Master Data Management (`EP-05`):** Admin moderation queue to approve or reject (with mandatory reason) pending listings, plus centralized management of Vehicle Makes, Models, Body Types, Provinces, and Vietnam On-Road Fee schedules (`FT-13`, `FT-14`).

## 3. Strictly Out-of-Scope Exclusions (v1.0)
*Downstream Agents are STRICTLY FORBIDDEN from designing screens or writing code for the following items:*
* **Online Deposit / Escrow Payment Gateway:** Excluded to avoid payment gateway integration overhead, financial compliance, and refund dispute handling in v1.0. Transactions and deposits occur offline after test drives.
* **Native iOS / Android Mobile Applications:** Excluded to focus engineering capacity on a single Responsive Web Application supporting both Desktop and Mobile Web browsers.
* **Third-Party Physical Vehicle Inspection Service:** Excluded from v1.0; vehicle condition relies on seller-declared inspection/legal fields and Admin review of listing documentation/photos.
* **New Car Sales, Live Bidding Auctions & AI Automated Valuation:** Excluded from v1.0 (Master Data schema remains extensible for New Cars in future releases).
* **Post-MVP Enhancements Deferred to v1.1 (`Should-Have` / `Could-Have`):** Side-by-side vehicle comparison (`FT-08`), Automated price-drop alerts (`FT-09`), In-app real-time chat (`FT-12`), and Listing abuse/stale reporting (`FT-15`) are explicitly excluded from v1.0.

## 4. Project Constraints
* **Platform:** Responsive Web Application (Desktop & Mobile Web only).
* **Target Market & Localization:** Vietnam market — currency in VND, administrative division by Vietnamese Provinces/Cities, and Vietnam-specific used-car on-road registration fee formulas.
* **Timeline & Resources:** Scoped to complete UI/UX design, system architecture, and full-stack implementation cleanly within the project schedule.
* **Business Constraints:**
  * Every published listing requires **3 to 15 photos** and mandatory standardized technical/legal fields with positive price ($> 0$) and non-negative ODO ($\ge 0$).
  * `Draft`, `Pending Approval`, `Rejected`, and `Sold` listings are strictly excluded from default public search results.
  * `100%` of listings must pass Admin approval before entering `Available` status.
