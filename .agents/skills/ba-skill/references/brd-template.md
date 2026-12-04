# Business Requirements Document (BRD): DriveX

## 1. Document Control & Executive Summary

- **Project Name:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Document Version:** v1.0 (MVP Baseline)
- **Upstream References:**
  - Product Scope & Backlog: `docs/product/product-goals-scope.md`, `docs/product/feature-list.md`, `docs/product/decision-log.md`
  - UI/UX Design & Prototype: `docs/design/screen-spec.md`, `docs/design/user-flow.md`, `apps/prototype/`
- **Executive Summary:** [Concise summary of DriveX's business objective: connecting verified car sellers/dealerships and used-car buyers in Vietnam through standardized vehicle listings, transparent on-road cost estimation, admin moderation, and structured test-drive scheduling.]

---

## 2. Business Objectives & Scope Boundary

### 2.1. Business Objectives (Linked to Product Goals)

- **OBJ-01:** Eliminate fake/outdated car listings via mandatory pre-publication Admin moderation and real-time vehicle lifecycle tracking (`Available` → `Reserved` → `Sold`).
- **OBJ-02:** Enable buyers to discover matching vehicles, estimate total Vietnam on-road costs, and book a test drive in under 3 minutes.
- **OBJ-03:** Centralize listing inventory and incoming viewing/test-drive appointments for individual sellers and dealerships.

### 2.2. MVP Scope Summary (In-Scope vs. Out-of-Scope)

- **In-Scope (v1.0):** Account & Role Management, Standardized Car Listing & Lifecycle Management, Multi-Criteria Search & Filtering, Vehicle Detail & On-Road Cost Estimator, Test-Drive Appointment Scheduling, Admin Listing Moderation & Master Data Management.
- **Strictly Out-of-Scope (v1.0):** Online deposit/escrow payment gateway, native iOS/Android mobile apps, third-party physical inspection dispatch, AI price valuation.

---

## 3. Actors & Role-Based Access Control (RBAC Matrix)

| Capability / Action                             |       Guest       | Registered Buyer | Individual Seller | Verified Dealer | Platform Admin |
| :---------------------------------------------- | :---------------: | :--------------: | :---------------: | :-------------: | :------------: |
| Search, filter & view `Available` cars          |        Yes        |       Yes        |        Yes        |       Yes       |      Yes       |
| Use On-Road Cost Estimator                      |        Yes        |       Yes        |        Yes        |       Yes       |      Yes       |
| Save/bookmark favorite vehicles                 |        No         |       Yes        |        No         |       No        |       No       |
| Submit Test-Drive / Viewing request             | No (Prompt Login) |       Yes        |        No         |       No        |       No       |
| Create & edit vehicle listings                  |        No         |        No        |   Yes (Capped)    | Yes (Unlimited) |       No       |
| Update own vehicle status (`Reserved` / `Sold`) |        No         |        No        |        Yes        |       Yes       |    Override    |
| Confirm / Reschedule / Decline test drives      |        No         |        No        |        Yes        |       Yes       |       No       |
| Approve / Reject `Pending Approval` listings    |        No         |        No        |        No         |       No        |      Yes       |
| Manage Vehicle Master Data & Fee Schedules      |        No         |        No        |        No         |       No        |      Yes       |

---

## 4. Domain State Machines

### 4.1. Vehicle Listing Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> Draft : Save Draft
    Draft --> PendingApproval : Submit for Review
    PendingApproval --> Available : Admin Approves
    PendingApproval --> Rejected : Admin Rejects (with Reason)
    Rejected --> PendingApproval : Seller Edits & Resubmits
    Available --> PendingApproval : Seller Edits Critical Fields
    Available --> Reserved : Seller Marks Deposit Received
    Reserved --> Available : Deal Falls Through
    Available --> Sold : Seller Marks Sold
    Reserved --> Sold : Seller Marks Sold
    Sold --> [*]
```

### 4.2. Test-Drive Appointment Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> Pending : Buyer Submits Request
    Pending --> Confirmed : Seller Confirms Slot
    Pending --> Rescheduled : Seller Proposes New Time
    Rescheduled --> Confirmed : Buyer Accepts New Time
    Pending --> Cancelled : Buyer Cancels / Seller Declines / Car Marked Sold
    Confirmed --> Cancelled : Buyer or Seller Cancels / Car Marked Sold
    Confirmed --> Completed : Viewing / Test Drive Occurs
    Completed --> [*]
    Cancelled --> [*]
```

---

## 5. Business Rules Catalog (`BR-XX`)

| Rule ID   | Category   | Rule Name                             | Formal Specification (Condition → Action)                                                                                                                                                                                             | Exception / Edge Case Handling                                                                                                |
| :-------- | :--------- | :------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------- |
| **BR-01** | Visibility | Public Listing Visibility             | Only listings in `Available` (and `Reserved` with badge) status may appear in public search (`SCR-01`). `Draft`, `Pending Approval`, `Rejected`, and `Sold` listings MUST be hidden from public search.                               | Direct URL access to a `Sold` car shows an archived banner with booking disabled.                                             |
| **BR-02** | Validation | Mandatory Vehicle Specs & Media       | Submitting a listing (`FT-03`) requires: Make, Model, Year (`1990`–Current Year), ODO (`>= 0` km), Transmission (`AT`/`MT`), Fuel Type, Asking Price (`> 0` VNĐ), City, and `3` to `15` image files (`JPG/PNG/WEBP`, max `5MB` each). | Block submission and highlight invalid fields inline; allow saving incomplete forms as `Draft`.                               |
| **BR-03** | Moderation | Re-Approval on Critical Edits         | If a Seller modifies _Asking Price_, _ODO_, _Manufacturing Year_, _Make/Model_, or _Photos_ on an `Available` listing, status MUST revert to `Pending Approval`.                                                                      | Edits to non-critical text (e.g., description typo) keep `Available` status if configured, or follow strict re-review policy. |
| **BR-04** | Pricing    | Vietnam Used Car On-Road Cost Formula | `Total On-Road Cost = Asking Price + (0.02 * Asking Price) + Plate Fee (region) + Inspection Fee + Civil Insurance`                                                                                                                   | Plate fee varies by region (Hanoi/HCMC vs. Other Provinces) configured in Admin Master Data (`FT-10`).                        |
| **BR-05** | Booking    | Booking Eligibility & Duplicate Guard | A Registered Buyer can only book a test drive when vehicle status is `Available`, preferred date is in the future, and the Buyer has no existing `Pending` or `Confirmed` booking for the same vehicle.                               | Disable booking CTA in UI and reject API request if status is `Reserved` or `Sold`.                                           |
| **BR-06** | Cascade    | Auto-Cancel Bookings on Sale          | When a Seller transitions a vehicle's status to `Sold`, all `Pending` or `Confirmed` appointments for that vehicle MUST automatically transition to `Cancelled` with system reason: _"Vehicle has been sold"_.                        | Trigger notification alert to affected Buyers in Buyer Dashboard (`SCR-04`).                                                  |
| **BR-07** | Moderation | Mandatory Rejection Reason            | When a Platform Admin rejects a `Pending Approval` listing (`FT-09`), a non-empty rejection reason is mandatory.                                                                                                                      | Block reject action if reason field is empty; display reason on Seller Dashboard (`SCR-05`).                                  |

---

## 6. Functional Requirements (`FR-XX`)

### Module 1: Authentication & Profile (`EP-01`)

- **`FR-01`: User Registration & Role Selection** _(Linked: `FT-01`, `SCR-03`, `US-XX`)_
  - **Description:** Users register using Email/Phone, Password, Full Name, and select account type (`Buyer` or `Seller/Dealer`).
  - **Acceptance Criteria (Given / When / Then):**
    - **Given** a Guest submits valid registration details with a unique email/phone, **When** they submit the form, **Then** the system creates the account with the selected role and redirects to the respective dashboard.
    - **Given** an email or phone number already exists, **When** submitted, **Then** block registration and show _"Account already exists"_.

### Module 2: Car Inventory & Listing Management (`EP-02`)

- **`FR-02`: Standardized Car Listing Creation & Editing** _(Linked: `FT-03`, `SCR-07`, `BR-02`, `BR-03`)_
  - **Description:** Sellers create/edit vehicle listings using dependent Make → Model dropdowns and standardized technical attributes.
  - **Acceptance Criteria (Given / When / Then):**
    - **Given** an authenticated Seller completes all required fields and uploads 3–15 valid images, **When** clicking "Submit for Approval", **Then** the listing saves as `Pending Approval`.
- **`FR-03`: Vehicle Status Lifecycle Management** _(Linked: `FT-04`, `SCR-05`, `BR-01`, `BR-06`)_
  - **Description:** Sellers transition active listings across `Available`, `Reserved`, and `Sold`.
  - **Acceptance Criteria (Given / When / Then):**
    - **Given** an `Available` listing with 2 `Pending` test-drive requests, **When** the Seller marks it `Sold`, **Then** the car is hidden from `SCR-01` and both appointments become `Cancelled`.

### Module 3: Search, Discovery & Cost Estimation (`EP-03`)

- **`FR-04`: Multi-Criteria Search, Filter & Sort** _(Linked: `FT-05`, `SCR-01`, `BR-01`)_
  - **Description:** Users search by keyword and filter by Make, Model, Price Range (VNĐ), Year Range, Max ODO, Transmission, Fuel Type, and City, plus sort results.
- **`FR-05`: Vehicle Detail & On-Road Cost Estimator** _(Linked: `FT-06`, `SCR-02`, `BR-04`)_
  - **Description:** Displays full vehicle specifications, gallery, seller card, and interactive regional on-road tax/fee calculator.

### Module 4: Lead & Test-Drive Management (`EP-04`)

- **`FR-06`: Test-Drive Appointment Booking & Management** _(Linked: `FT-08`, `SCR-02`, `SCR-04`, `SCR-05`, `BR-05`, `BR-06`)_
  - **Description:** Buyers request viewing/test-drive slots; Sellers confirm, reschedule, or decline requests.

### Module 5: Admin Moderation & Master Data (`EP-05`)

- **`FR-07`: Admin Listing Moderation Queue** _(Linked: `FT-09`, `SCR-06`, `BR-07`)_
  - **Description:** Admins inspect `Pending Approval` listings and approve or reject with mandatory feedback.
- **`FR-08`: Vehicle Master Data & Fee Schedule Management** _(Linked: `FT-10`, `SCR-06`, `BR-04`)_
  - **Description:** Admins manage Makes, dependent Models, and regional On-Road Tax/Fee constants.

---

## 7. Non-Functional Requirements (`NFR-XX`)

| NFR ID     | Quality Attribute          | Requirement Specification                                                                                    | Target Metric / Verification                                |
| :--------- | :------------------------- | :----------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------- |
| **NFR-01** | Performance                | Search and multi-criteria filtering on active car listings must execute quickly without page reloads.        | API/Query response `< 500ms` for up to 10,000 listings      |
| **NFR-02** | Usability & Responsiveness | All screens (`SCR-01` to `SCR-07+`) must render cleanly across Desktop (`1440px`) and Mobile Web (`375px`).  | `0` horizontal overflow or clipped CTAs on mobile viewports |
| **NFR-03** | Security & Access Control  | Strict server-side RBAC enforcement; passwords hashed; Buyers cannot mutate Seller listings or Admin queues. | `100%` unauthorized API calls return `403 Forbidden`        |
| **NFR-04** | Data Integrity             | Atomic state transitions when marking a vehicle `Sold` and cancelling pending appointments.                  | `0` orphaned `Pending` bookings on `Sold` cars              |
