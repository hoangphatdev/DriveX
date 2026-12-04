# Business Requirements Document (BRD): DriveX

## 1. Document Control & Executive Summary

- **Project Name:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Document Version:** v1.0 (MVP Baseline — BA Signed-Off & Locked as Single Source of Truth)
- **Date:** 2026-12-04
- **Upstream References:**
  - Product Artifacts: `docs/product/product-vision.md`, `docs/product/product-goals-scope.md`, `docs/product/user-personas.md`, `docs/product/feature-list.md`, `docs/product/user-stories.md`, `docs/product/product-backlog.md`, `docs/product/decision-log.md`, `docs/product/roadmap.md`
  - UI/UX Design & Prototype: `docs/design/design-tokens.md`, `docs/design/component-library.md`, `docs/design/user-flow.md`, `docs/design/screen-spec.md`, `apps/prototype/`
- **Executive Summary:** DriveX is a responsive web marketplace for buying and selling used cars in Vietnam, operating under a hybrid B2C Dealership/Showroom and C2C Individual Seller model. This BRD bridges the locked Product Scope (`v1.0`) and UI Prototype (`SCR-01`–`SCR-09`, `MODAL-01`–`MODAL-03`) into unambiguous Business Rules (`BR-01`–`BR-12`), Role-Based Access Control (RBAC), domain State Machines, Functional Requirements (`FR-01`–`FR-12`), and Non-Functional Requirements (`NFR-01`–`NFR-06`) to serve as the authoritative input for System Architecture and Full-Stack Implementation.

---

## 2. Business Objectives & Scope Boundary

### 2.1. Business Objectives (Linked to Product Goals)

- **OBJ-01 (Discovery & Booking Efficiency — Goal 1):** Enable Car Buyers to search, filter used vehicles by multi-criteria specs, calculate itemized Vietnam on-road ownership costs, and submit a test-drive or viewing request in **under 3 minutes**.
- **OBJ-02 (Supply Quality & Moderation Integrity — Goal 2):** Enforce mandatory pre-publication Admin moderation (`Pending Approval`) for **100% of newly submitted and critically edited listings**, backed by standardized Master Data catalogs (`Makes`, `Models`, `Body Types`, `Provinces`, and fee schedules).
- **OBJ-03 (Real-Time Inventory & Lead Accuracy — Goal 3):** Maintain real-time vehicle availability (`Available`, `Reserved`, `Sold`), guaranteeing **0% new test-drive bookings** on non-`Available` vehicles (`Reserved` / `Sold`) and atomically cancelling all active (`Pending` and `Confirmed`) appointments when a vehicle transitions to `Sold`.
- **OBJ-04 (MVP Delivery Completeness — Goal 4):** Deliver a clean, strictly scoped Responsive Web Application (Desktop `1440px` and Mobile Web `375px`) adhering to Option B (*Verified Marketplace + Test-Drive Booking + Vietnam On-Road Cost Estimator*).

### 2.2. MVP Scope Summary (In-Scope vs. Out-of-Scope)

- **In-Scope (`v1.0` MVP):**
  - `EP-01`: Account Registration, Authentication, Strict Role Separation (RBAC), Personal Profile, and Public Seller/Dealership Storefront (`FT-01`, `FT-02`).
  - `EP-02`: Standardized Used-Car Listing Creation, Media Validation (`3–15` photos), Re-Approval Rules, Individual Seller Quota Cap, and Vehicle Lifecycle Status Management (`FT-03`, `FT-04`).
  - `EP-03`: Multi-Criteria Search, Filtering & Sorting, Vehicle Detail Inspection, Vietnam Used-Car On-Road Cost Estimator, and Registered Buyer Wishlist (`FT-05`, `FT-06`, `FT-07`).
  - `EP-04`: Test-Drive & Viewing Appointment Booking, Seller Lead Management, and Atomic Sale Cascade (`FT-10`, `FT-11`).
  - `EP-05`: Admin Listing Moderation Queue and Non-Destructive Master Data & Vietnam Fee Configuration (`FT-13`, `FT-14`).
- **Strictly Out-of-Scope (`v1.0` — Forbidden in Architecture/Code):**
  - Online deposit or escrow payment gateway (`DEC-03`, `BL-16`).
  - Native iOS / Android mobile applications (`DEC-04`, `BL-17`).
  - Third-party physical vehicle inspection dispatch, New Car inventory sales, live bidding auctions, and AI automated valuation (`DEC-04`, `BL-17`).
  - Post-MVP `v1.1` enhancements (`DEC-05`): Side-by-side comparison (`FT-08`), Automated price-drop alerts (`FT-09`), In-app real-time chat (`FT-12`), and Listing fraud/stale reporting (`FT-15`).

### 2.3. Phase 1 Elicitation Refinements & Prototype Alignment Notes

The following business rules were finalized during Phase 1 BA elicitation and supersede looser assumptions in earlier PO/Prototype drafts:

1. **Manufacturing Year Lower Bound (`BR-02`):** Valid manufacturing years are restricted to **`1990` through Current Year** (updated from `1980` in `US-04` and `CarListingFormScreen.jsx`).
2. **Individual Seller Active Listing Cap (`BR-03`):** `Individual Seller` accounts are capped at **3 concurrent `Available` listings**, whereas `Verified Dealer` (Dealership/Showroom) accounts have **unlimited** active listings.
3. **Test-Drive Booking Eligibility (`BR-07`):** Registered Buyers may ONLY submit a test-drive booking when the target vehicle is in **`Available`** status (tightened from `US-11`/Prototype which previously allowed backup bookings on `Reserved` vehicles).
4. **Single Active Booking per Vehicle (`BR-07`):** A Registered Buyer may hold at most **1 active (`Pending` or `Confirmed`) appointment per vehicle** at any time (tightened from Prototype's date+slot duplicate check).
5. **Expanded Sale Cascade (`BR-08`):** Marking a vehicle `Sold` automatically cancels **both `Pending` and `Confirmed`** appointments with system reason `"Vehicle has been sold"` (expanded from `Pending`-only in `US-06`/`App.jsx`).
6. **Prototype UI Alignment Notes for Downstream Architecture/Dev:**
   - `SCR-07` (`CarListingFormScreen.jsx`) must differentiate critical vs. non-critical edits when updating an `Available` listing (`BR-04`) and disallow reverting an already `Available`/`Reserved` listing to `Draft`.
   - `SCR-09` (`AdminMasterDataScreen.jsx`) must expose full CRUD + `Active`/`Inactive` controls for **Body Types** and editable inputs for **Road Maintenance Fee**, **Inspection Fee**, and **Civil Liability Insurance** in addition to Makes, Models, Transfer Tax %, and Regional License Plate Fees (`FT-14`, `US-14`).
   - `SCR-01` (`FilterSidebar.jsx`) should support full **Year Range (Min–Max Year)** per `US-07` and `SCR-01` spec, and `TestDriveModal` (`MODAL-01`) must enforce future date/time validation against current server time (`BR-07`).

---

## 3. Actors & Role-Based Access Control (RBAC Matrix)

DriveX enforces strict role isolation (`BR-09`): an account's primary role (`Registered Buyer`, `Individual Seller`, `Verified Dealer`, or `Platform Admin`) is fixed at account creation/provisioning. Backend APIs must return `403 Forbidden` for any cross-role request (`NFR-03`).

| Capability / Action | Guest | Registered Buyer | Individual Seller | Verified Dealer | Platform Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Search, filter & sort public cars (`Available` / `Reserved`) (`SCR-01`) | Yes | Yes | Yes (Read-only) | Yes (Read-only) | Yes (Read-only) |
| View Vehicle Detail & Seller Storefront (`SCR-02`, `SCR-03`) | Yes | Yes | Yes (Read-only) | Yes (Read-only) | Yes (All statuses) |
| Use Vietnam On-Road Cost Estimator (`COMP-06`) | Yes | Yes | Yes | Yes | Yes |
| Register (`Buyer`, `Individual Seller`, `Dealership`) / Sign In (`SCR-04`) | Yes | N/A | N/A | N/A | N/A |
| Update own Personal Profile & Password (`SCR-04`) | No | Yes | Yes | Yes | Yes |
| Save / remove vehicles in Wishlist (`SCR-05`) | No (Prompt Login) | Yes | No (`403`) | No (`403`) | No (`403`) |
| Submit Test-Drive request on `Available` car (`MODAL-01`) | No (Prompt Login) | Yes | No (`403`) | No (`403`) | No (`403`) |
| View & cancel own `Pending` / `Confirmed` appointments (`SCR-05`) | No | Yes | No (`403`) | No (`403`) | No (`403`) |
| Create & edit own vehicle listings (`SCR-07`) | No | No (`403`) | Yes (**Max 3 `Available`**) | Yes (**Unlimited**) | No (`403`) |
| Transition own listing status (`Available ↔ Reserved → Sold`) (`SCR-06`) | No | No (`403`) | Yes | Yes | Override (Policy) |
| Confirm, decline (with reason) & complete incoming appointments (`SCR-06`) | No | No (`403`) | Yes (Own cars) | Yes (Own cars) | No (`403`) |
| Inspect, Approve & Reject `Pending Approval` listings (`SCR-08`) | No | No (`403`) | No (`403`) | No (`403`) | Yes |
| Manage Makes, Models, Body Types, Provinces & Fee Schedules (`SCR-09`) | No | No (`403`) | No (`403`) | No (`403`) | Yes |

---

## 4. Domain State Machines

### 4.1. Vehicle Listing Lifecycle State Machine

Valid states: `Draft`, `Pending Approval`, `Rejected`, `Available`, `Reserved`, `Sold`.

```mermaid
stateDiagram-v2
    [*] --> Draft : Save as Draft
    [*] --> PendingApproval : Submit for Review (BR-02)
    Draft --> PendingApproval : Submit for Review (BR-02)
    PendingApproval --> Available : Admin Approves (BR-03 cap check)
    PendingApproval --> Rejected : Admin Rejects (Reason required - BR-05)
    Rejected --> PendingApproval : Seller Edits & Resubmits
    Available --> PendingApproval : Seller Edits Critical Fields (BR-04)
    Available --> Reserved : Seller Marks Reserved
    Reserved --> Available : Deal Falls Through (BR-03 cap check)
    Available --> Sold : Seller Marks Sold (MODAL-03 + BR-08)
    Reserved --> Sold : Seller Marks Sold (MODAL-03 + BR-08)
    Sold --> [*] : Terminal (Specs/Price Locked)
```

#### Vehicle Listing State Transition Matrix

| Current State | Trigger / Action | Actor | Guard / Condition | Next State | System Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Click **Save as Draft** | Seller / Dealer | Minimum identity info provided | `Draft` | Hidden from public search (`BR-01`) |
| `(New)` / `Draft` | Click **Submit for Review** | Seller / Dealer | Passes `BR-02` & `BR-03` validation | `Pending Approval` | Queued in `SCR-08`; hidden from public search |
| `Pending Approval` | Click **Approve** | Platform Admin | If `Individual Seller`, active `Available` count `< 3` (`BR-03`) | `Available` | Immediately searchable in `SCR-01` & `SCR-03` |
| `Pending Approval` | Click **Reject** | Platform Admin | Non-empty rejection reason (`BR-05`) | `Rejected` | Reason saved & displayed on `SCR-06` |
| `Rejected` | Edit & **Submit for Review** | Seller / Dealer | Passes `BR-02` & `BR-03` validation | `Pending Approval` | Clears previous rejection banner; re-queued in `SCR-08` |
| `Available` | Edit **Critical Fields** & Save | Seller / Dealer | Modified `Make`, `Model`, `Year`, `ODO`, `Price`, `Legal`, or `Photos` (`BR-04`) | `Pending Approval` | Removed from public search until re-approved |
| `Available` | Edit **Non-Critical Fields** & Save | Seller / Dealer | Modified only `Description` / `Exterior Color` (`BR-04`) | `Available` | Updates live immediately without re-moderation |
| `Available` | Click **Mark Reserved** | Seller / Dealer | Listing owned by actor | `Reserved` | Shows `Reserved` badge; test-drive booking disabled (`BR-07`) |
| `Reserved` | Click **Revert to Available** | Seller / Dealer | If `Individual Seller`, active `Available` count `< 3` (`BR-03`) | `Available` | Re-enables test-drive booking (`BR-07`) |
| `Available` / `Reserved` | Confirm **Mark Sold** (`MODAL-03`) | Seller / Dealer | Seller confirms warning modal | `Sold` | Hidden from `SCR-01`/`SCR-03`; specs/price locked; **all `Pending` & `Confirmed` appointments auto-cancelled (`BR-08`)** |

### 4.2. Test-Drive Appointment Lifecycle State Machine

Valid `v1.0` states: `Pending`, `Confirmed`, `Declined`, `Completed`, `Cancelled`. *(Note: A separate `Rescheduled` state is deferred beyond `v1.0` to match `SCR-05`/`SCR-06` UI controls; if a time change is needed, the Seller declines with a reason or the Buyer cancels and submits a new request.)*

```mermaid
stateDiagram-v2
    [*] --> Pending : Registered Buyer Books on Available Car (BR-07)
    Pending --> Confirmed : Seller Confirms
    Pending --> Declined : Seller Declines (Reason required - BR-05)
    Pending --> Cancelled : Buyer Cancels OR Car Marked Sold (BR-08)
    Confirmed --> Completed : Seller Marks Completed
    Confirmed --> Cancelled : Buyer Cancels OR Car Marked Sold (BR-08)
    Declined --> [*]
    Completed --> [*]
    Cancelled --> [*]
```

#### Appointment State Transition Matrix

| Current State | Trigger / Action | Actor | Guard / Condition | Next State | System Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Submit booking (`MODAL-01`) | Registered Buyer | Car is `Available`; future date/time; no existing `Pending`/`Confirmed` booking by same Buyer on same Car (`BR-07`) | `Pending` | Appears in Buyer `SCR-05` & Seller `SCR-06` |
| `Pending` | Click **Confirm** | Seller / Dealer | Owns target car; car not `Sold` | `Confirmed` | Status updated on Buyer `SCR-05` |
| `Pending` | Click **Decline** (`MODAL-02`) | Seller / Dealer | Owns target car; non-empty decline reason (`BR-05`) | `Declined` | Reason displayed on Buyer `SCR-05`; frees Buyer to book again |
| `Pending` / `Confirmed` | Click **Cancel Appointment** | Registered Buyer | Owns appointment | `Cancelled` | Reason set to `"Cancelled by Buyer"`; frees Buyer to book again |
| `Pending` / `Confirmed` | Target Car marked `Sold` | System (Cascade) | Triggered atomically by `MODAL-03` (`BR-08`) | `Cancelled` | System reason set to `"Vehicle has been sold"` |
| `Confirmed` | Click **Mark Completed** | Seller / Dealer | Owns target car; viewing occurred | `Completed` | Final terminal state recorded in `SCR-05`/`SCR-06` |

---

## 5. Business Rules Catalog (`BR-01`–`BR-12`)

| Rule ID | Category | Rule Name | Formal Specification (Trigger & Condition → System Action) | Exception / Edge Case Handling |
| :--- | :--- | :--- | :--- | :--- |
| **BR-01** | Visibility | Public Listing Visibility | Only listings in `Available` (and `Reserved` with status badge) may appear in public marketplace search (`SCR-01`) and Seller Storefronts (`SCR-03`). `Draft`, `Pending Approval`, `Rejected`, and `Sold` listings MUST be excluded from default search results. | Direct URL navigation to a `Sold` listing (`SCR-02`) remains accessible, displaying a *"This vehicle has been sold"* banner and disabling booking CTAs. Direct URL to `Draft`/`Pending`/`Rejected` is restricted to the owning Seller and Platform Admin (`403` otherwise). |
| **BR-02** | Validation | Mandatory Vehicle Specs & Media | Submitting a listing for moderation (`SCR-07`) requires: `Listing Title`, `Make`, dependent `Model`, `Body Type`, `Manufacturing Year` (`1990` to Current Year), `Mileage/ODO` (`>= 0` km), `Transmission` (`AT`/`MT`), `Fuel Type` (`Gasoline`/`Diesel`/`Hybrid`/`Electric`), `Asking Price` (`> 0` VNĐ), `Province/City`, `Registration/Inspection/Legal Status`, and `3` to `15` real photos (`JPG`/`PNG`/`WEBP`, max `5 MB` per image). | Block submission and display inline field-level errors; allow incomplete work to be saved as `Draft`. Non-required fields (`Exterior Color`, `Origin`, `Description`) may remain optional or default gracefully. |
| **BR-03** | Quota | Seller Active Listing Cap | An `Individual Seller` account may have at most **3 concurrent `Available` listings** at any time. A `Verified Dealer` (`Dealership / Showroom`) account has **unlimited** `Available` listings. | Block `Individual Seller` from submitting a new/draft listing or reverting a `Reserved` listing to `Available` if active count >= 3 (or prevent Admin approval beyond cap with an informative quota error). |
| **BR-04** | Moderation | Pre-Publication Review & Critical Edit Re-Approval | `100%` of newly submitted, `Draft`, and `Rejected` listings MUST enter `Pending Approval` before becoming `Available`. When an `Available` listing is edited on **critical fields** (*Make, Model, Manufacturing Year, ODO, Asking Price, Legal/Inspection Status, or Photos*), its status MUST automatically revert to `Pending Approval`. | Editing only non-critical descriptive text (*Description*, *Exterior Color*) preserves `Available` status. Editing an `Available`/`Reserved` listing hides `Save as Draft` to avoid accidentally delisting live inventory. `Sold` listings lock specs and pricing against all edits. |
| **BR-05** | Moderation | Mandatory Rejection & Decline Reasons | When a Platform Admin rejects a `Pending Approval` listing (`SCR-08` → `Rejected`) or a Seller declines a `Pending` appointment (`SCR-06` → `Declined`), a non-empty reason (`MODAL-02`) is mandatory. | Block action with inline validation error if reason is blank/whitespace; display saved reason prominently to the Seller (`SCR-06`) or Buyer (`SCR-05`). |
| **BR-06** | Pricing | Vietnam Used-Car On-Road Cost Formula | On `SCR-02` (`COMP-06`), compute itemized VND costs dynamically from Admin Master Data (`SCR-09`): `Total On-Road Cost = Asking Price + ROUND(Asking Price * TransferTaxRate) + LicensePlateFee(Province) + RoadMaintenanceFee(1yr) + InspectionFee + CivilLiabilityInsuranceFee` (default used-car `TransferTaxRate = 2%`; Hanoi/HCMC plate tier differs from other provinces). | Fallback to safe Master Data defaults if a fee row is missing; always display a legal disclaimer clarifying that figures are reference estimates only. |
| **BR-07** | Booking | Test-Drive Eligibility & Single Active Booking Guard | Only an authenticated `Registered Buyer` may submit a test-drive request (`MODAL-01`), and ONLY when: (1) vehicle status is **`Available`**, (2) preferred date/time is strictly in the **future**, (3) Buyer provides a valid Vietnam phone number, and (4) Buyer has **0 existing active (`Pending` or `Confirmed`) appointments** for that same vehicle. | Disable *Book Test Drive* CTA on `Reserved`, `Sold`, `Draft`, `Pending Approval`, and `Rejected` vehicles; prompt login for `Guest` with return redirect; return `400`/`409` on API violation and `403` for non-Buyer roles. |
| **BR-08** | Cascade | Atomic Auto-Cancel on Vehicle Sale | When a Seller confirms marking a listing as `Sold` (`MODAL-03`), the system MUST atomically: (1) set vehicle status to `Sold`, (2) remove it from default `SCR-01`/`SCR-03` search, (3) lock spec/price editing, and (4) transition **all `Pending` and `Confirmed` appointments** for that vehicle to `Cancelled` with system reason `"Vehicle has been sold"`. | Ensure zero orphaned `Pending` or `Confirmed` bookings remain on a `Sold` car (`NFR-04`); affected Buyers immediately see `Cancelled` status and reason in `SCR-05`. |
| **BR-09** | RBAC | Account Role Separation & Dealership Verification Fields | Users select `Buyer`, `Individual Seller`, or `Dealership / Showroom` at registration (`SCR-04`); roles are mutually exclusive per account. Selecting `Dealership / Showroom` mandates `Showroom Name` and `Showroom Address`. Password minimum is 8 characters; password change requires confirming current password. | Duplicate email or phone blocks registration; unauthorized cross-role API calls return `403 Forbidden` (`NFR-03`). |
| **BR-10** | Master Data | Non-Destructive Soft Deactivation | Admin Master Data records (`Makes`, `Models`, `Body Types`, `Provinces & Fee Schedules` in `SCR-09`) referenced by any historical listing MUST NOT be hard-deleted; Admins toggle `Active` ↔ `Inactive`. | `Inactive` records are excluded from new listing dropdowns (`SCR-07`) and search filters (`SCR-01`) while preserving historical listing integrity (`SCR-02`, `SCR-06`). |
| **BR-11** | Wishlist | Registered Buyer Wishlist Persistence | Only `Registered Buyer` may add/remove vehicles in Wishlist (`SCR-05`); `Guest` clicks trigger sign-in redirect preserving return target. | If a wishlisted car becomes `Sold`, it remains listed in `SCR-05` clearly badged `Sold` (`US-10`). |
| **BR-12** | Formatting | VND Currency & Numeric Presentation | Card prices (`CarCard`) use compact Vietnamese notation (`685 triệu ₫` for `< 1B`, `1,15 tỷ ₫` for `>= 1B`); detail/calculator/dashboard tables use exact VND (`685.000.000 ₫`) and `vi-VN` ODO (`34.500 km`) with `tabular-nums`. | Zero unformatted raw integers displayed to end users. |

---

## 6. Functional Requirements (`FR-01`–`FR-12`)

### Module 1: Account, Authentication & Public Storefront (`EP-01`)

- **`FR-01`: User Registration, Login & Strict RBAC** _(Linked: `FT-01`, `US-01`, `SCR-04`, `COMP-01`, `BR-09`)_
  - **Description:** Guests register as `Registered Buyer`, `Individual Seller`, or `Dealership / Showroom` with unique email, valid Vietnam phone number, full name, and password (`>= 8` chars), and sign in securely with role-scoped access enforcement.
  - **Acceptance Criteria:**
    - **Given** a Guest selects `Dealership / Showroom` on `SCR-04`, **When** submitting without `Showroom Name` or `Showroom Address`, **Then** block submission with inline validation errors.
    - **Given** a Registered Buyer attempts to invoke a Seller or Admin endpoint/route, **When** processed by backend, **Then** reject with `403 Forbidden`.
- **`FR-02`: Personal Profile & Password Update** _(Linked: `FT-01`, `US-02`, `SCR-04`, `BR-09`)_
  - **Description:** Authenticated users view and update their display name, Vietnam phone number, and province, and change their password after verifying their current password.
  - **Acceptance Criteria:**
    - **Given** an authenticated user updates phone/province with valid inputs, **When** clicking "Save Changes", **Then** persist changes and show confirmation.
    - **Given** an incorrect current password during password change, **When** clicking "Update Password", **Then** block update and show an authentication error.
- **`FR-03`: Seller / Dealership Public Storefront** _(Linked: `FT-02`, `US-03`, `SCR-03`, `BR-01`)_
  - **Description:** Displays a Seller or Showroom's public identity (`Dealership / Showroom` vs. `Individual Seller`), address/province, phone, bio, and active inventory (`Available` and `Reserved` cars only).
  - **Acceptance Criteria:**
    - **Given** a user opens `SCR-03` for a Seller who owns `Draft`, `Pending Approval`, `Rejected`, `Sold`, `Available`, and `Reserved` vehicles, **When** the storefront renders, **Then** only `Available` and `Reserved` listings appear.

### Module 2: Car Inventory & Lifecycle Management (`EP-02`)

- **`FR-04`: Standardized Used-Car Listing Creation & Editing** _(Linked: `FT-03`, `US-04`, `US-05`, `SCR-07`, `COMP-08`, `BR-02`, `BR-03`, `BR-04`)_
  - **Description:** Sellers create and edit standardized used-car listings using Master Data dropdowns (with Model dynamically filtered by Make), `3–15` real photos (`JPG`/`PNG`/`WEBP`, max `5 MB` each), `Year` (`1990`–current), `ODO >= 0`, `Price > 0`, and legal/inspection status, supporting `Save as Draft` and `Submit for Review`.
  - **Acceptance Criteria:**
    - **Given** an `Individual Seller` already has 3 `Available` listings, **When** attempting to submit a 4th listing for review, **Then** block or warn per `BR-03` quota limit.
    - **Given** a Seller edits `Asking Price` or `ODO` on an `Available` listing and saves, **When** persisted, **Then** listing status automatically reverts to `Pending Approval` (`BR-04`); **When** editing only `Description`, status remains `Available`.
- **`FR-05`: Vehicle Status Lifecycle Management** _(Linked: `FT-04`, `US-06`, `SCR-06`, `MODAL-03`, `COMP-04`, `COMP-09`, `BR-01`, `BR-03`, `BR-08`)_
  - **Description:** Sellers transition active listings across `Available ↔ Reserved` and `Available / Reserved → Sold` via `SCR-06` and `MODAL-03`.
  - **Acceptance Criteria:**
    - **Given** a Seller clicks `Mark Sold` and confirms `MODAL-03`, **When** processed, **Then** the car transitions to `Sold`, disappears from `SCR-01`/`SCR-03`, locks spec/price editing, and atomically cancels all `Pending` and `Confirmed` appointments (`BR-08`).

### Module 3: Search, Discovery, Cost Estimation & Wishlist (`EP-03`)

- **`FR-06`: Multi-Criteria Search, Filtering & Sorting** _(Linked: `FT-05`, `US-07`, `SCR-01`, `COMP-02`, `COMP-03`, `BR-01`, `BR-12`)_
  - **Description:** Users search by keyword and filter by `Make`, dependent `Model`, `Price Range (VNĐ)`, `Year Range`, `Max ODO`, `Transmission`, `Fuel Type`, `Body Type`, and `Province`, with sorting (*Newest*, *Price: Low to High*, *Price: High to Low*, *Lowest ODO*) and empty-state reset.
  - **Acceptance Criteria:**
    - **Given** active filters match zero public (`Available`/`Reserved`) vehicles, **When** results render, **Then** display empty state with a one-click `Reset Filters` CTA.
- **`FR-07`: Vehicle Detail Inspection & Vietnam On-Road Cost Estimator** _(Linked: `FT-06`, `US-08`, `US-09`, `SCR-02`, `COMP-05`, `COMP-06`, `BR-01`, `BR-06`, `BR-12`)_
  - **Description:** Displays interactive photo gallery (`COMP-08`), standardized technical spec grid (`COMP-05` including `Exterior Color` & `Origin`), legal/inspection summary, seller card, and live province-based Vietnam Used-Car On-Road Cost Estimator (`COMP-06`).
  - **Acceptance Criteria:**
    - **Given** a buyer changes the target registration Province on `SCR-02` (e.g., Hanoi vs. Da Nang), **When** recalculated, **Then** itemized `2%` transfer tax, regional license plate fee, road maintenance fee, inspection fee, civil insurance, and total on-road cost update immediately in exact `tabular-nums` VND.
- **`FR-08`: Saved Vehicles (Wishlist)** _(Linked: `FT-07`, `US-10`, `SCR-01`, `SCR-02`, `SCR-03`, `SCR-05`, `BR-09`, `BR-11`)_
  - **Description:** Registered Buyers bookmark and remove vehicles from their personal Wishlist (`SCR-05`), retaining `Sold` items clearly labeled `Sold`.
  - **Acceptance Criteria:**
    - **Given** a `Guest` clicks the Wishlist heart button, **When** triggered, **Then** prompt login on `SCR-04` and return to the originating screen after sign-in.

### Module 4: Lead Generation & Test-Drive Booking (`EP-04`)

- **`FR-09`: Test-Drive & Viewing Appointment Booking** _(Linked: `FT-10`, `US-11`, `SCR-02`, `SCR-05`, `MODAL-01`, `COMP-07`, `BR-07`, `BR-09`)_
  - **Description:** Registered Buyers select a future date, time slot, and confirm phone number to request a viewing/test drive on an `Available` vehicle, and track/cancel active appointments in `SCR-05`.
  - **Acceptance Criteria:**
    - **Given** a vehicle is `Reserved` or `Sold`, **When** a Buyer views `SCR-02`, **Then** the *Book Test Drive* CTA is disabled and API booking requests are rejected (`BR-07`).
    - **Given** a Registered Buyer already has a `Pending` or `Confirmed` appointment on Vehicle X, **When** attempting to book another slot on Vehicle X, **Then** block submission with a duplicate active booking error.
- **`FR-10`: Seller Appointment & Lead Management** _(Linked: `FT-11`, `US-12`, `SCR-06`, `MODAL-02`, `COMP-09`, `BR-05`, `BR-08`)_
  - **Description:** Sellers view incoming buyer requests on `SCR-06` and transition appointments (`Pending → Confirmed`, `Pending → Declined` with mandatory reason via `MODAL-02`, `Confirmed → Completed`).
  - **Acceptance Criteria:**
    - **Given** a Seller clicks `Decline` on a `Pending` request, **When** submitting without a reason in `MODAL-02`, **Then** block decline action until a non-empty reason is entered.

### Module 5: Admin Moderation & Master Data Management (`EP-05`)

- **`FR-11`: Admin Listing Moderation Workflow** _(Linked: `FT-13`, `US-13`, `SCR-08`, `MODAL-02`, `COMP-10`, `BR-03`, `BR-04`, `BR-05`)_
  - **Description:** Platform Admins review `Pending Approval` listings in a dedicated queue and inspection drawer (`SCR-08`), approving them to `Available` or rejecting them to `Rejected` with mandatory feedback (`MODAL-02`).
  - **Acceptance Criteria:**
    - **Given** an Admin inspects a listing in `SCR-08` and clicks `Approve`, **When** quota (`BR-03`) is satisfied, **Then** the listing immediately becomes `Available` and searchable on `SCR-01`.
- **`FR-12`: Vehicle Master Data & Vietnam Fee Configuration** _(Linked: `FT-14`, `US-14`, `SCR-09`, `COMP-10`, `BR-06`, `BR-10`)_
  - **Description:** Platform Admins add, edit, and toggle `Active` / `Inactive` status for `Makes`, `Models`, `Body Types`, `Provinces/Cities`, and all Vietnam On-Road Fee schedule parameters without hard-deleting referenced records.
  - **Acceptance Criteria:**
    - **Given** an Admin updates a Province's license plate fee or deactivates a Make on `SCR-09`, **When** saved, **Then** `SCR-02` (`OnRoadCalculator`), `SCR-01` filters, and `SCR-07` dropdowns reflect the change immediately while historical listings remain intact.

---

## 7. Non-Functional Requirements (`NFR-01`–`NFR-06`)

| NFR ID | Quality Attribute | Requirement Specification | Target Metric / Verification |
| :--- | :--- | :--- | :--- |
| **NFR-01** | Search & Filter Performance | Multi-criteria search, filtering, and sorting on active listings (`SCR-01`) must execute rapidly without full page reloads. | API & query response time **`< 500ms`** under standard catalog load |
| **NFR-02** | Responsive Usability | All 9 screens (`SCR-01`–`SCR-09`) and 3 modals (`MODAL-01`–`MODAL-03`) must render cleanly across Desktop (`1440px`) and Mobile Web (`375px`). | `0` horizontal overflow, readable `tabular-nums`, and accessible mobile drawers/sticky CTAs |
| **NFR-03** | Security & Backend RBAC | Strict server-side RBAC enforcement on every protected endpoint; passwords securely hashed; role cannot be escalated client-side. | `100%` of unauthorized or cross-role API requests return HTTP **`403 Forbidden`** (or `401` if unauthenticated) |
| **NFR-04** | Transactional Data Integrity | Vehicle `Sold` transition and cancellation of all `Pending` and `Confirmed` appointments (`BR-08`) MUST execute within an atomic transaction. | `0` orphaned `Pending` or `Confirmed` appointments on `Sold` vehicles |
| **NFR-05** | Media Validation & Storage Hygiene | Server-side MIME type (`JPG/PNG/WEBP`), file size (`<= 5 MB`), and count (`3–15`) enforcement before persisting listing submission (`BR-02`). | `100%` rejection of malformed/oversized image uploads |
| **NFR-06** | Localization Accuracy | Consistent Vietnam market conventions across all screens: VND currency formatting (`BR-12`), `vi-VN` ODO separators, and Vietnamese administrative provinces. | `100%` compliance with `design-tokens.md` numeric & VND formatting rules |
