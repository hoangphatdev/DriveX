# User Stories & Acceptance Criteria: DriveX

## EP-01: Auth & Profile

### US-01: User Registration, Authentication & Role-Based Access (Linked to: `FT-01`)
* **User Story:**  
  **As a** Guest,  
  **I want to** register an account as a Buyer or a Seller (Individual or Dealership) and log in securely,  
  **so that** I can access role-specific capabilities on DriveX.
* **Acceptance Criteria (AC):**
  * **Given** a Guest opens the Registration page,  
    **When** the user enters a valid full name, unique email address, valid Vietnam phone number, password (minimum 8 characters), and selects a role (`Buyer` or `Seller - Individual / Dealership`),  
    **Then** the system creates the account, assigns the selected role permissions, and redirects the user to their respective landing page or dashboard.
  * **Given** the user selects `Dealership / Showroom` as their Seller subtype,  
    **When** submitting the registration form,  
    **Then** the system requires Showroom Name and Showroom Address fields before allowing account creation.
  * **Given** the email is already registered or password/phone validation fails,  
    **When** the user submits the Registration or Login form,  
    **Then** the system blocks submission and displays clear inline error messages on the invalid fields.
* **Business Rules & Edge Cases:**
  * Role-based access control (RBAC) MUST strictly isolate capabilities: Buyers cannot access Seller inventory/appointment dashboards or Admin moderation queues, and Sellers cannot access Admin moderation queues.

---

### US-02: Personal Profile Management (Linked to: `FT-01`)
* **User Story:**  
  **As a** Registered User (Buyer or Seller),  
  **I want to** view and update my profile details and contact phone number,  
  **so that** counterparties have accurate contact information during test-drive coordination.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated user opens the Account Profile page,  
    **When** the user updates their display name, phone number, province, or password with valid inputs and clicks "Save Changes",  
    **Then** the system persists the updated details and displays a confirmation message.
* **Business Rules & Edge Cases:**
  * Changing a password requires confirming the current password first.

---

### US-03: Public Seller / Dealership Profile & Inventory (Linked to: `FT-02`)
* **User Story:**  
  **As a** Car Buyer (Guest or Registered Buyer),  
  **I want to** view a Seller or Dealership's public profile and active inventory,  
  **so that** I can evaluate seller credibility and browse other cars they currently offer.
* **Acceptance Criteria (AC):**
  * **Given** a buyer is viewing a vehicle detail page,  
    **When** the buyer clicks on the Seller or Dealership name,  
    **Then** the system opens the Seller's public storefront page showing their name, seller type (`Individual Seller` or `Dealership / Showroom`), province/address, contact phone number, and all their listings currently in `Available` or `Reserved` status.
* **Business Rules & Edge Cases:**
  * Listings in `Draft`, `Pending Approval`, `Rejected`, or `Sold` status MUST NOT appear in the seller's active public inventory list.

---

## EP-02: Car Inventory & Listing Management

### US-04: Create a Standardized Used Car Listing (Linked to: `FT-03`)
* **User Story:**  
  **As a** Seller / Dealer,  
  **I want to** create a used-car listing with mandatory standardized technical specifications, legal/inspection status, and real photos,  
  **so that** prospective buyers have transparent, reliable information before contacting me.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated Seller opens the "Post a Car" form,  
    **When** the seller fills in all required fields (*Listing Title, Make, Model, Body Type, Manufacturing Year, Mileage/ODO [km], Transmission, Fuel Type, Asking Price [VND], Province/City, Registration & Inspection/Legal Status, Description*) and uploads between `3` and `15` photos, then clicks "Submit for Review",  
    **Then** the system saves the listing with status `Pending Approval` and notifies the seller that it is awaiting Admin moderation.
  * **Given** the seller wants to pause before completing all fields,  
    **When** the seller clicks "Save as Draft",  
    **Then** the system saves the partial listing with status `Draft` so the seller can resume editing later.
  * **Given** the seller leaves a mandatory field empty, enters a non-positive Asking Price ($\le 0$), enters a negative ODO ($< 0$), enters an invalid Manufacturing Year ($< 1980$ or $>$ current year), or attaches fewer than `3` or more than `15` photos,  
    **When** the seller clicks "Submit for Review",  
    **Then** the system blocks submission and displays inline validation errors on the invalid fields.
* **Business Rules & Edge Cases:**
  * Model selection MUST dynamically filter based on the chosen Make from Master Data (`FT-14`).
  * Listings in `Draft` or `Pending Approval` status MUST NOT appear in public search results.

---

### US-05: Edit Listing & Re-Moderation Rules (Linked to: `FT-03`)
* **User Story:**  
  **As a** Seller / Dealer,  
  **I want to** edit my existing vehicle listings,  
  **so that** I can correct typos, adjust pricing, or update vehicle details after moderation feedback.
* **Acceptance Criteria (AC):**
  * **Given** a Seller edits a listing currently in `Available` or `Rejected` status,  
    **When** the seller modifies critical fields (*Make, Model, Manufacturing Year, ODO, Asking Price, Legal/Inspection Status, Photos*) or resubmits a `Rejected` listing and clicks "Save & Submit",  
    **Then** the listing automatically transitions to `Pending Approval` for Admin re-verification.
* **Business Rules & Edge Cases:**
  * Technical specifications and pricing of a listing in `Sold` status MUST be locked against editing to preserve historical accuracy.

---

### US-06: Update Vehicle Sale Status Lifecycle (Linked to: `FT-04`)
* **User Story:**  
  **As a** Seller / Dealer,  
  **I want to** update a vehicle's status to *Reserved* or *Sold* in real time,  
  **so that** buyers know its true availability and I avoid inquiries for cars no longer for sale.
* **Acceptance Criteria (AC):**
  * **Given** a listing is currently in `Available` status,  
    **When** the seller changes its status to `Reserved`,  
    **Then** the listing displays a `Reserved` badge on search cards and the detail page so buyers know a deposit/hold is in progress.
  * **Given** a listing is currently in `Available` or `Reserved` status,  
    **When** the seller changes its status to `Sold` and confirms the action,  
    **Then** the system removes the car from default active search results and disables new test-drive bookings for that listing.
* **Business Rules & Edge Cases:**
  * When a vehicle transitions to `Sold`, all existing `Pending` test-drive requests for that vehicle MUST automatically transition to `Cancelled` with the system reason *"Vehicle has been sold"*.
  * A `Sold` vehicle cannot revert directly to `Available` without passing through `Pending Approval` moderation to prevent stale-listing manipulation.

---

## EP-03: Search, Discovery & On-Road Cost Estimation

### US-07: Multi-Criteria Vehicle Search, Filtering & Sorting (Linked to: `FT-05`)
* **User Story:**  
  **As a** Guest or Registered Buyer,  
  **I want to** search by keyword and filter vehicles by make, model, price range, year, ODO, transmission, fuel type, body type, and province,  
  **so that** I can find matching used cars within my budget in seconds.
* **Acceptance Criteria (AC):**
  * **Given** a buyer opens the Browse / Search page,  
    **When** the buyer enters a keyword and/or applies any combination of filters (*Make, Model, Min/Max Price in VND, Min/Max Year, Max ODO, Transmission, Fuel Type, Body Type, Province*) and selects a sort order (*Newest, Price: Low to High, Price: High to Low, Lowest ODO*),  
    **Then** the system returns only public listings (`Available` and optionally `Reserved`) matching all active criteria.
  * **Given** no vehicles match the selected filter combination,  
    **When** the search completes,  
    **Then** the system displays an empty-state message with a one-click "Reset Filters" action.
* **Business Rules & Edge Cases:**
  * `Draft`, `Pending Approval`, `Rejected`, and `Sold` listings MUST NEVER appear in default search results.

---

### US-08: Vehicle Detail Page Inspection (Linked to: `FT-06`)
* **User Story:**  
  **As a** Guest or Registered Buyer,  
  **I want to** view all standardized specifications, photo gallery, legal/inspection status, and seller details on one page,  
  **so that** I can thoroughly evaluate the car before scheduling a visit.
* **Acceptance Criteria (AC):**
  * **Given** a buyer clicks on a vehicle card,  
    **When** the Vehicle Detail Page loads,  
    **Then** the system displays the interactive photo gallery, asking price (VND), live status badge (`Available` / `Reserved` / `Sold`), standardized spec grid (*Make, Model, Year, ODO, Transmission, Fuel Type, Body Type, Province*), legal/inspection summary, seller profile link, and primary actions (*Book Test Drive*, *Save to Wishlist*).
* **Business Rules & Edge Cases:**
  * If a buyer visits a direct URL of a `Sold` listing, the page remains viewable with a prominent *"This vehicle has been sold"* banner and disabled booking controls.

---

### US-09: Vietnam On-Road Cost Estimator (Linked to: `FT-06`)
* **User Story:**  
  **As a** Guest or Registered Buyer,  
  **I want to** calculate the estimated total Vietnam on-road cost based on the vehicle's asking price and my registration province,  
  **so that** I understand the full budget required before visiting the seller.
* **Acceptance Criteria (AC):**
  * **Given** a buyer is on a Vehicle Detail Page,  
    **When** the buyer selects a target registration Province/City (e.g., Hanoi, Ho Chi Minh City, or Other Province) inside the On-Road Cost Estimator widget,  
    **Then** the system computes and displays an itemized breakdown in VND: *Vehicle Asking Price + Used-Car Registration/Transfer Tax + Regional License Plate Fee + Road Maintenance Fee + Vehicle Inspection Fee + Mandatory Civil Liability Insurance* = **Estimated Total On-Road Cost**.
* **Business Rules & Edge Cases:**
  * All fee rates MUST be dynamically sourced from Admin Master Data (`FT-14`) and accompanied by a disclaimer stating the figure is an estimate for reference.

---

### US-10: Saved Vehicles / Wishlist (Linked to: `FT-07`)
* **User Story:**  
  **As a** Registered Buyer,  
  **I want to** save favorite vehicles to my Wishlist and remove them anytime,  
  **so that** I can revisit shortlisted options without repeating my search.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated Registered Buyer views a listing card or detail page,  
    **When** the buyer clicks the "Save to Wishlist" button,  
    **Then** the system adds the vehicle to the buyer's Wishlist and toggles the button to "Saved".
  * **Given** an unauthenticated Guest clicks "Save to Wishlist",  
    **When** the action is triggered,  
    **Then** the system prompts the Guest to log in or register before saving.
* **Business Rules & Edge Cases:**
  * If a saved vehicle transitions to `Sold`, it remains visible in the buyer's Wishlist clearly labeled `Sold` so the buyer is aware it is no longer available.

---

## EP-04: Lead Generation & Test-Drive Booking

### US-11: Book a Viewing / Test-Drive Appointment (Linked to: `FT-10`)
* **User Story:**  
  **As a** Registered Buyer,  
  **I want to** schedule a viewing or test-drive appointment for an available vehicle,  
  **so that** I can inspect and drive the car in person at an agreed date and time.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated Buyer views a listing in `Available` or `Reserved` status,  
    **When** the buyer selects a valid future date and time slot, confirms their contact phone number, optionally adds a note, and submits the booking form,  
    **Then** the system creates an appointment in `Pending` status, shows it under the buyer's "My Appointments" page, and routes it to the Seller's dashboard.
  * **Given** a Guest clicks "Book Test Drive",  
    **When** triggered,  
    **Then** the system prompts login/registration and preserves return navigation to the vehicle's booking flow.
  * **Given** a vehicle is in `Sold` status,  
    **When** the buyer opens the vehicle detail page,  
    **Then** the "Book Test Drive" button is disabled (`0%` new bookings allowed on sold vehicles).
* **Business Rules & Edge Cases:**
  * A buyer cannot create duplicate `Pending` or `Confirmed` appointments for the same vehicle at the same date/time slot.
  * A buyer can cancel their own appointment while it is in `Pending` or `Confirmed` status.

---

### US-12: Manage Incoming Appointments — Seller Dashboard (Linked to: `FT-11`)
* **User Story:**  
  **As a** Seller / Dealer,  
  **I want to** review, confirm, decline, or complete incoming test-drive requests from one dashboard,  
  **so that** I can coordinate customer visits efficiently without losing leads.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated Seller opens the "Appointment Management" dashboard,  
    **When** reviewing a `Pending` request,  
    **Then** the seller sees the target vehicle, buyer name, phone number, requested date/time, and note, and can click `Confirm` or `Decline`.
  * **Given** the seller clicks `Decline`,  
    **When** submitting the decline action,  
    **Then** the system requires a brief decline reason and updates the buyer's appointment view with status `Declined` and that reason.
  * **Given** an appointment is `Confirmed` and the visit has occurred,  
    **When** the seller clicks `Mark Completed`,  
    **Then** the appointment transitions to `Completed`.
* **Business Rules & Edge Cases:**
  * Valid appointment state transitions: `Pending` $\rightarrow$ `Confirmed` / `Declined` / `Cancelled`; `Confirmed` $\rightarrow$ `Completed` / `Cancelled`.

---

## EP-05: Admin Moderation & Master Data

### US-13: Admin Listing Moderation Workflow (Linked to: `FT-13`)
* **User Story:**  
  **As a** Platform Admin,  
  **I want to** review `Pending Approval` listings and either approve or reject them with actionable feedback,  
  **so that** `100%` of public DriveX listings meet quality, accuracy, and transparency standards.
* **Acceptance Criteria (AC):**
  * **Given** a Platform Admin opens the Moderation Queue,  
    **When** the Admin inspects a `Pending Approval` listing (specs, ODO, price, legal status, photos) and clicks `Approve`,  
    **Then** the listing transitions to `Available` and immediately becomes searchable by buyers.
  * **Given** a listing contains stock/blurry photos, inconsistent specs, or suspected fraud,  
    **When** the Admin clicks `Reject`,  
    **Then** the system requires a rejection reason, transitions the listing to `Rejected`, and surfaces the feedback to the Seller for correction.

---

### US-14: Manage Vehicle Master Data & Vietnam Fee Schedules (Linked to: `FT-14`)
* **User Story:**  
  **As a** Platform Admin,  
  **I want to** create, update, and deactivate standardized Makes, Models, Body Types, Provinces, and Vietnam On-Road Fee parameters,  
  **so that** listing creation, search filtering, and on-road cost estimation remain standardized and accurate.
* **Acceptance Criteria (AC):**
  * **Given** a Platform Admin opens the Master Data & Fee Configuration console,  
    **When** the Admin adds or updates a Make, Model, Body Type, or regional license plate / transfer tax rate,  
    **Then** the updated data is immediately reflected in the Seller listing form, Buyer search filters, and On-Road Cost Estimator.
* **Business Rules & Edge Cases:**
  * Master Data records referenced by existing listings MUST NOT be hard-deleted; Admins may only deactivate (`Inactive`) them so historical listings remain intact while preventing new selection.

---

## v1.1 User Stories (Locked 2026-12-14)

## EP-03: Search, Discovery & On-Road Cost Estimation (v1.1)

### US-15: Compare 2–3 Vehicles Side by Side (Linked to: `FT-08`, `BL-12`)
* **User Story:**  
  **As a** Guest or Registered Buyer,  
  **I want to** select 2–3 shortlisted vehicles and compare them in one view,  
  **so that** I can make a confident decision without switching between tabs.
* **Acceptance Criteria (AC):**
  * **Given** 2 or 3 listings in `Available` or `Reserved` status are selected from search results or the Wishlist,  
    **When** the buyer opens the comparison view,  
    **Then** the system displays aligned rows for Asking Price, Manufacturing Year, ODO, Transmission, Fuel Type, Body Type, Province, Legal/Inspection Status, and On-Road Cost Estimate computed with **one shared selected province**.
  * **Given** fewer than 2 or more than 3 vehicles are selected,  
    **When** the buyer tries to open or extend the comparison,  
    **Then** the system blocks the action and explains the `2–3 vehicles` rule.
  * **Given** a compared vehicle transitions to `Sold` while the view is open,  
    **When** the view refreshes,  
    **Then** that vehicle is labelled `Sold` and its booking action is disabled.
* **Business Rules & Edge Cases:**
  * `Draft`, `Pending Approval`, `Rejected`, and `Sold` listings MUST NOT be selectable for a new comparison (`BR-01`).
  * On-road estimates use the same Admin fee parameters and disclaimer as the detail-page estimator (`BR-06`, `BR-12`).

---

### US-18: Receive an In-App Price-Drop Alert (Linked to: `FT-09`, `BL-14`)
* **User Story:**  
  **As a** Registered Buyer,  
  **I want to** be alerted in-app when a vehicle in my Wishlist becomes cheaper,  
  **so that** I can revisit a shortlist that now fits my budget.
* **Acceptance Criteria (AC):**
  * **Given** a wishlisted listing has a Seller price decrease that an Admin approves and the listing returns to `Available`,  
    **When** approval completes,  
    **Then** the system creates an in-app notification for every buyer who saved that listing, showing old price, new price, and a link to the listing.
  * **Given** the buyer opens the Wishlist or dashboard,  
    **When** an unread price-drop alert exists,  
    **Then** a badge is shown next to the affected vehicle and the notification can be marked as read.
* **Business Rules & Edge Cases:**
  * Alerts are **in-app only**; no email or third-party push is sent in v1.1 (`DEC-08`).
  * No alert is created for a listing in `Sold` or any non-public state; a vehicle that becomes `Sold` keeps its existing `Sold` label in the Wishlist (`BR-11`).
  * A price edit must pass Admin re-moderation before an alert can fire (`BR-04`); draft edits never trigger alerts.
  * Repeated unread alerts for the same approved price change are suppressed.

---

## EP-05: Admin Moderation & Master Data (v1.1)

### US-16: Report a Stale or Fraudulent Listing (Linked to: `FT-15`, `BL-13`)
* **User Story:**  
  **As a** Registered Buyer,  
  **I want to** report a listing that is stale, misrepresented, or suspicious,  
  **so that** other buyers are protected and the marketplace stays trustworthy.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated buyer views a public listing,  
    **When** the buyer submits a report with a mandatory reason category (`Stale / Sold elsewhere`, `Wrong specs or photos`, `Suspected fraud`) and an optional note,  
    **Then** the system creates the report in `Open` status and confirms receipt to the buyer.
  * **Given** the buyer has an existing `Open` report for the same listing,  
    **When** the buyer submits another report for that listing,  
    **Then** the system rejects the duplicate and shows the existing report status.
* **Business Rules & Edge Cases:**
  * A free-text note alone MUST NOT satisfy the reason requirement (`BR-05`).
  * Only public (`Available` / `Reserved`) listings can be reported; Guests are prompted to log in first (`BR-09`).

---

### US-17: Triage Reported Listings as Admin (Linked to: `FT-15`, `BL-13`)
* **User Story:**  
  **As a** Platform Admin,  
  **I want to** review buyer reports in a dedicated queue and resolve them with a recorded decision,  
  **so that** at least 80% of reports are handled within 24 hours and every outcome is auditable.
* **Acceptance Criteria (AC):**
  * **Given** an `Open` report with its listing and reason,  
    **When** the Admin selects `Dismiss`, `Requeue for moderation` (listing → `Pending Approval`), or `Reject listing` (listing → `Rejected`),  
    **Then** the report transitions to `Resolved` and persists the actor, timestamp, action, and mandatory reason for `Reject`.
  * **Given** a report is `Resolved` or a listing was `Rejected`,  
    **When** the Seller views that listing,  
    **Then** the recorded outcome reason is visible to the Seller.
* **Business Rules & Edge Cases:**
  * No hard DELETE of listings, reports, or referenced Master Data (`BR-10`).
  * A `Reject listing` action uses the existing moderation rejection path and reason rules (`BR-05`).

---

## EP-04: Lead Generation & Test-Drive (v1.1 — Stretch)

### US-19: View Listing Performance Metrics (Linked to: `FT-16`, `BL-18`)
* **User Story:**  
  **As a** Seller / Dealer,  
  **I want to** see view counts and booking-conversion per listing,  
  **so that** I can prioritize follow-up on vehicles that attract serious buyers.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated Seller opens the dashboard metrics tab,  
    **When** the view loads,  
    **Then** each of their listings shows view count and booking-conversion count with definitions consistent with the underlying API data.
* **Business Rules & Edge Cases:**
  * No viewer PII is exposed; metrics are aggregated per listing only.
  * v2.0 update (`DEC-14`): promoted to `Should-Have` under `BL-24`, extended to the view → booking → deposit funnel; the original v1.1 `Could-Have` gating no longer applies.

---

## v2.0 User Stories (Locked 2026-12-14)

## EP-06: Transactions

### US-20: Place a Refundable Reservation Deposit (Linked to: `FT-17`, `BL-20`)
* **User Story:**
  **As a** Registered Buyer,
  **I want to** place a small refundable deposit to reserve a vehicle,
  **so that** the seller holds it for me while an inspection is arranged.
* **Acceptance Criteria (AC):**
  * **Given** a listing in `Available`/`Reserved` and a KYC-verified dealer,
    **When** the buyer submits a sandbox deposit within the configured cap,
    **Then** the deposit enters `HELD`, the listing shows a reserved state, and no card data is stored.
  * **Given** the buyer already has an active deposit on the same listing,
    **When** submitting another deposit,
    **Then** the system returns the existing held deposit without charging again (idempotent).
* **Business Rules & Edge Cases:**
  * One active (`HELD`) deposit per buyer+listing (`BR-18`); deposit amount must be > 0 and ≤ the configured cap.
  * Only `AVAILABLE`/`RESERVED` listings accept deposits (`BR-01`); unverified dealers are blocked (`BR-22`).

---

### US-21: Release or Refund Escrowed Deposit (Linked to: `FT-17`, `FT-19`, `BL-20`, `BL-22`)
* **User Story:**
  **As a** Platform Admin,
  **I want to** release or refund a held deposit with a recorded reason,
  **so that** every money movement is auditable and disputes can be resolved.
* **Acceptance Criteria (AC):**
  * **Given** a deposit in `HELD` and the related inspection `COMPLETED`,
    **When** the admin releases it,
    **Then** the deposit becomes `RELEASED` with actor, timestamp and ledger entry.
  * **Given** a deposit in `HELD` without a completed inspection,
    **When** the admin requests release,
    **Then** the system blocks the action; a refund instead requires a non-blank reason and becomes `REFUNDED`.
* **Business Rules & Edge Cases:**
  * Double release/refund returns `409` (`BR-19`); disputes unresolved >7 days breach G2.
  * Every transition writes an immutable ledger entry for reconciliation.

---

### US-22: Book a Third-Party Inspection (Linked to: `FT-18`, `BL-21`)
* **User Story:**
  **As a** Buyer or Seller after a deposit is held,
  **I want to** book an independent vehicle inspection,
  **so that** accident, flood and ODO claims can be verified before money moves.
* **Acceptance Criteria (AC):**
  * **Given** a deposit in `HELD`,
    **When** a future inspection slot is booked,
    **Then** the request enters `SCHEDULED` and is routed to an external inspector.
  * **Given** the inspector uploads a structured result,
    **When** it is submitted,
    **Then** the inspection becomes `COMPLETED`, a trust badge appears on the listing, and escrow release becomes allowed.
* **Business Rules & Edge Cases:**
  * Inspection requires a held deposit (`BR-20`); ≥80% of deposit-paid listings complete within 48h (G3).
  * A failed/critical result supports a refund path; inspectors hold no buyer/seller permissions.

---

## EP-07: Communication

### US-23: Message a Buyer/Seller in Real Time (Linked to: `FT-12`, `BL-23`)
* **User Story:**
  **As a** Buyer or Seller/Dealer on a listing,
  **I want to** chat in real time within that listing's thread,
  **so that** viewing and deposit coordination does not depend on external phone/Zalo threads.
* **Acceptance Criteria (AC):**
  * **Given** a buyer and the owning seller/dealer open the same listing thread,
    **When** either sends a message,
    **Then** the other party receives it in real time and median first reply is < 5 minutes (G4).
  * **Given** a third party attempts to join the thread,
    **When** connecting,
    **Then** access is denied; admins may read/moderate for abuse with an audit note.
* **Business Rules & Edge Cases:**
  * Threads are listing-scoped; message length and abuse limits apply (`BR-21`).
  * No viewer PII is exposed through chat-derived dealer metrics.

---

## EP-05: Admin Moderation (v2.0)

### US-24: Verify Dealer KYC Before Deposits (Linked to: `FT-19`, `BL-22`)
* **User Story:**
  **As a** Platform Admin,
  **I want to** approve or reject a dealer's KYC documents with a reason,
  **so that** only verified dealerships can receive escrow deposits.
* **Acceptance Criteria (AC):**
  * **Given** a dealer submits KYC documents,
    **When** the admin approves them,
    **Then** the dealer becomes verified and may receive deposits.
  * **Given** a dealer is not yet verified,
    **When** a buyer attempts a deposit,
    **Then** the system blocks the deposit and shows a clear verification message.
* **Business Rules & Edge Cases:**
  * KYC rejection requires a non-blank reason (`BR-05` pattern) and is auditable (`BR-22`).
  * Individual sellers follow the pre-existing listing rules; deposit receiving is dealer-gated in v2.0.
