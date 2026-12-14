# Business Requirements Document (BRD): DriveX

## 1. Document Control & Executive Summary

- **Project Name:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Document Version:** v2.0 (v1.0/v1.1 Accepted + v2.0 Transaction/Trust/Communication Release — BA Signed-Off & Locked as Single Source of Truth)
- **Date:** 2026-12-14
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
- **OBJ-04 (MVP Delivery Completeness — Goal 4):** Deliver a clean, strictly scoped Responsive Web Application (Desktop `1440px` and Mobile Web `375px`) adhering to Option B (*Verified Marketplace + Test-Drive Booking + Vietnam On-Road Cost Estimator*). **Status: ACCEPTED — tag `v1.0.0`.**
- **OBJ-05 (v1.1 Decision Efficiency — G1):** Enable a buyer to compare 2–3 shortlisted vehicles with shared-province on-road cost in **under 2 minutes**.
- **OBJ-06 (v1.1 Trust & Freshness — G2):** Triage **≥80%** of buyer-submitted stale/fraud reports within **24 hours**, with **100%** of resolutions persisted as an audit trail.
- **OBJ-07 (v1.1 Retention — G3):** Generate in-app price-drop alerts for wishlisted vehicles and achieve **≥30%** open rate within 7 days.
- **OBJ-08 (v1.1 Quality Hardening — G4):** Close the four v1.0 QA residuals with **0** new critical `BR-01`–`BR-12` regressions and a passing responsive/WCAG sweep at `375×812` and `1440×900`.
- **OBJ-09 (v2.0 Transaction Safety — G1):** Convert **≥30%** of confirmed test drives to a refundable held deposit, with **0** escrow releases before inspection completion.
- **OBJ-10 (v2.0 Financial Integrity — G2):** Reconcile **100%** of deposit/escrow movements against an immutable ledger; **0** disputes unresolved >7 days; **no** real card data stored.
- **OBJ-11 (v2.0 Vehicle Trust — G3):** Complete third-party inspection for **≥80%** of deposit-paid listings within **48 hours** of deposit hold.
- **OBJ-12 (v2.0 Engagement — G4):** Median first seller reply in real-time chat **< 5 minutes**; dealer funnel (view→booking→deposit) visible per listing.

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
  - Post-MVP `v1.1` enhancements (`DEC-05`): Side-by-side comparison (`FT-08`), Automated price-drop alerts (`FT-09`), In-app real-time chat (`FT-12`), and Listing fraud/stale reporting (`FT-15`). *(Historical v1.0 exclusion; `FT-08`/`FT-09`/`FT-15` are now in-scope for v1.1.)*
- **In-Scope (`v1.1` — Locked under `DEC-06`):**
  - `EP-03`: Side-by-side comparison of 2–3 public vehicles (`FT-08`, `BL-12`) and in-app price-drop alerts (`FT-09`, `BL-14`).
  - `EP-05`: Buyer stale/fraud report submission and Admin triage with 24h SLA and audit trail (`FT-15`, `BL-13`).
  - Release quality: auth `429` e2e assertion, browser-driven seller/admin mutation journeys, Docker image-size tuning, full WCAG sweep (`BL-19`).
  - Stretch only (`Could-Have`): Dealer listing-view & lead-conversion metrics without viewer PII (`FT-16`, `BL-18`).
- **Strictly Out-of-Scope (`v1.1`, historical):** Real-time messaging (`FT-12`), email/push integrations (`DEC-08`), deposit/escrow, and third-party inspection were excluded from v1.1 and are **promoted into v2.0** by `DEC-14`; native mobile apps / New Car inventory remain deferred (`DEC-15`).
- **In-Scope (`v2.0` — Locked under `DEC-14` Option A, web responsive only):**
  - `EP-06`: Refundable reservation deposit & escrow with sandbox gateway and immutable ledger (`FT-17`, `BL-20`); third-party inspection booking & structured result (`FT-18`, `BL-21`).
  - `EP-05`: Dealer KYC gate, escrow release/refund authorization and dispute console (`FT-19`, `BL-22`).
  - `EP-07`: Real-time WebSocket messaging scoped to a listing (`FT-12`, `BL-23`).
  - `EP-08`: Dealer view → booking → deposit funnel analytics (`FT-16`, `BL-24`, `Should-Have`).
- **Strictly Out-of-Scope (`v2.0`):** Native iOS/Android apps, New Car inventory (`FT-20`), EMI calculator (`FT-21`) (`DEC-15`, target v2.1); full online purchase payment and storage of real card data (`DEC-16`); AI valuation, live auctions, email/push notification providers, bulk CSV import, 24h reminders, and `Rescheduled` workflow.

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
7. **v1.1 Prototype Gap (Phase 1 BA audit, 2026-12-14):** `docs/design/screen-spec.md` and `apps/prototype/` currently cover only `SCR-01`–`SCR-09` / `MODAL-01`–`MODAL-03`. No comparison, report, or alert screen exists yet. `BR-13`–`BR-17` and `FR-13`–`FR-16` are therefore specified independently of screen IDs; the Design Skill must add the v1.1 screen delta before implementation and update the RTM accordingly.
8. **v1.1 Rule Continuity:** `BR-01`–`BR-12` remain unchanged — including the `1990`–current year bound, 3–15 photos ≤5MB, Individual Seller cap of 3 `Available` listings, critical-field re-moderation (Asking Price included), and `Available`-only booking. No new critical field is added.
9. **v2.0 Deposit Terms (Phase 1 BA elicitation, 2026-12-14):** Deposit = **5% of asking price** (min 1,000,000 VND, max 20,000,000 VND, admin-configurable), hold **48h** (`BR-18`); one `HELD` per buyer+listing; sandbox gateway only, no PAN stored (`DEC-16`).
10. **v2.0 Escrow & Inspection Guard:** Release requires inspection `COMPLETED` (`BR-19`/`BR-20`, `DEC-17`); inspector is an external actor with no user role; individual sellers do not receive deposits in v2.0 — dealer's `verified` KYC state gates acceptance (`BR-22`).
11. **v2.0 Prototype/Design Gap:** `docs/design/` and `apps/prototype/` contain no deposit, inspection, chat or KYC screens yet. `BR-18`–`BR-22` / `FR-18`–`FR-23` are specified independently of screen IDs; the Design Skill must add the v2.0 screen delta before implementation and update the RTM. The prototype's `Rescheduled` copy remains ignored — booking states stay exactly as locked in §4.2.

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
| **v1.1 —** Compare 2–3 public vehicles (`BR-13`) | Yes | Yes | Read-only | Read-only | Read-only |
| **v1.1 —** Submit stale/fraud report (`BR-14`) | No (Prompt Login) | **Yes** | No (`403`) | No (`403`) | No (`403`) |
| **v1.1 —** View & resolve report queue (`BR-15`) | No (`403`) | No (`403`) | No (`403`) | No (`403`) | **Yes** |
| **v1.1 —** View in-app price-drop alerts (`BR-16`) | No (`403`) | **Yes** | No (`403`) | No (`403`) | No (`403`) |
| **v1.1 —** See report outcome reason on own listing (`BR-15`) | — | — | Yes | Yes | Yes (All) |
| **v1.1 —** View listing view/conversion metrics (`BR-17`, stretch) | No (`403`) | No (`403`) | Own | Own | All |
| **v2.0 —** Place refundable deposit (`BR-18`) | No (Prompt Login) | **Yes** | No (`403`) | No (`403`) | No (`403`) |
| **v2.0 —** Receive deposit on own listing (`BR-18`, `BR-22`) | — | — | **No (`403`)** | **Yes (KYC-verified only)** | No (`403`) |
| **v2.0 —** Release / Refund escrow (`BR-19`) | No (`403`) | Request only | No (`403`) | Request only | **Yes** |
| **v2.0 —** Book inspection (`BR-20`) | No (`403`) | Yes (after `HELD`) | Yes (own, after `HELD`) | Yes (own, after `HELD`) | Yes (override) |
| **v2.0 —** Upload inspection result (`BR-20`) | No (`403`) | No (`403`) | No (`403`) | No (`403`) | View only *(inspector is external, no user role)* |
| **v2.0 —** Real-time chat on a listing (`BR-21`) | No (`403`) | **Yes (participant)** | **Yes (own listings)** | **Yes (own listings)** | Read/moderate |
| **v2.0 —** Submit / decide dealer KYC (`BR-22`) | No (`403`) | No (`403`) | No (`403`) | Submit own | **Yes (decide)** |
| **v2.0 —** View deposit funnel analytics (`BR-17` ext.) | No (`403`) | No (`403`) | Own (view/booking) | Own (full funnel) | All |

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

### 4.3. v1.1 Domain State Machines — Additive Only

The v1.0 Listing and Appointment state machines above are **unchanged** in v1.1. Report-triage adds two side-effect paths to the Listing machine (no new listing state): `Requeue for moderation` → `Pending Approval`, and `Reject listing` → `Rejected` through the existing `BR-05` reason path.

#### Report Lifecycle (new)
| Current State | Trigger / Action | Actor | Guard / Condition | Next State | Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Submit report with mandatory reason category | Registered Buyer | Public listing; no existing `Open` report by same buyer on same listing (`BR-14`) | `Open` | Visible in Admin report queue; 24h SLA clock starts |
| `Open` | `Dismiss` | Platform Admin | — | `Resolved` | Audit: actor, timestamp, action `Dismiss`, optional note |
| `Open` | `Requeue for moderation` | Platform Admin | Listing in `Available`/`Reserved` | `Resolved` | Listing → `Pending Approval` (`BR-04`); audit persisted |
| `Open` | `Reject listing` | Platform Admin | Non-empty reason (`BR-05`) | `Resolved` | Listing → `Rejected`; reason surfaced to Seller; audit persisted |

#### Alert Lifecycle (new)
| Current State | Trigger / Action | Actor | Guard / Condition | Next State | Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Admin approves price decrease for a wishlisted listing | System | Listing returns to `Available` (`BR-04`, `BR-16`); no existing `Unread` alert for the same approved change | `Unread` | In-app notification with old/new price and deep link; badge on Wishlist/Dashboard |
| `Unread` | Buyer opens notification / affected listing | Registered Buyer | Owns the alert | `Read` | Badge cleared; KPI G3 open event recorded |

### 4.4. v2.0 Domain State Machines — Additive Only

The v1.0/v1.1 Listing, Appointment, Report and Alert machines above are **unchanged**. A held deposit marks the listing with a reserved-hold badge; no new listing state is introduced.

#### Deposit / Escrow Lifecycle (new)
| Current State | Trigger / Action | Actor | Guard / Condition | Next State | Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Submit sandbox deposit | Registered Buyer | Listing `Available`/`Reserved`; dealer `verified`; amount within cap; no `HELD` for same buyer+listing (`BR-18`) | `HELD` | Listing reserved-hold badge; 48h expiry clock; ledger entry |
| `HELD` | Release escrow | Platform Admin | Related inspection `COMPLETED` (`BR-19`/`BR-20`) | `RELEASED` | Payout to seller recorded; ledger entry; terminal |
| `HELD` | Refund escrow | Platform Admin | Non-blank reason (`BR-19`) | `REFUNDED` | Buyer refunded via sandbox gateway; ledger entry; terminal |
| `HELD` | 48h elapsed with no inspection/release | System | Expiry reached | `REFUNDED` | System reason *"Hold expired"*; listing hold cleared |

#### Inspection Lifecycle (new)
| Current State | Trigger / Action | Actor | Guard / Condition | Next State | Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Book inspection slot | Buyer / Seller | Deposit `HELD`; slot strictly future (`BR-20`) | `SCHEDULED` | Request routed to external inspector |
| `SCHEDULED` | Upload structured result | External Inspector | Result category + findings + photos | `COMPLETED` / `FAILED` | Trust badge on listing (`COMPLETED`); refund path opened (`FAILED` critical) |
| `SCHEDULED` | Slot time passes with no result | System | SLA window elapsed | `EXPIRED` | Deposit refund path per `BR-19` |

#### Dealer KYC Lifecycle (new)
| Current State | Trigger / Action | Actor | Guard / Condition | Next State | Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Submit KYC documents | Verified Dealer (unverified) | Required documents present | `PENDING` | Deposit acceptance remains blocked |
| `PENDING` | Approve / Reject (reason) | Platform Admin | Reason mandatory on reject (`BR-22`) | `VERIFIED` / `REJECTED` | `VERIFIED` unlocks deposit receiving; audit persisted |

#### Chat Thread Lifecycle (new)
| Current State | Trigger / Action | Actor | Guard / Condition | Next State | Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `(New)` | Open thread on a listing | Buyer + owning Seller/Dealer | Participant pair only (`BR-21`) | `ACTIVE` | Real-time WebSocket session allowed |
| `ACTIVE` | Listing transitions to `Sold` | System | — | `CLOSED` | Read-only history; no new messages |

---

## 5. Business Rules Catalog (`BR-01`–`BR-22`)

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
| **BR-13** | Comparison | 2–3 Vehicle Comparison & Shared-Province Estimate | A Guest or Registered Buyer selects **2–3** public listings (`Available` / `Reserved`) → the system renders aligned spec/price rows and an on-road cost estimate computed with **one selected shared province** using the `BR-06` formula and Admin fee data. | `Draft`, `Pending Approval`, `Rejected`, and `Sold` cannot be selected (`BR-01`); <2 or >3 selection is blocked; a compared car turning `Sold` is badged `Sold` with booking disabled. |
| **BR-14** | Trust | Stale/Fraud Report Submission & Duplicate Guard | A Registered Buyer submits a report on a public listing with a **mandatory** category (`Stale / Sold elsewhere`, `Wrong specs or photos`, `Suspected fraud`) and optional note → create report in `Open`. | Free-text-only is blocked (`BR-05`); at most **one `Open` report per buyer per listing**; Guests are prompted to log in; non-public listings cannot be reported. |
| **BR-15** | Trust | Admin Report Triage, SLA & Audit Trail | An Admin resolves an `Open` report via `Dismiss`, `Requeue for moderation` (listing → `Pending Approval`), or `Reject listing` (→ `Rejected`, mandatory reason) → report becomes `Resolved` with persisted actor, timestamp, action, and reason. | Target SLA **≤24h** (KPI G2); no hard-delete of reports or listings (`BR-10`); outcome reason visible to Seller; blank reason blocks `Reject listing`. |
| **BR-16** | Retention | In-App Price-Drop Alert Generation | When an Admin approves a price decrease (`BR-04`) and the listing returns to `Available`, the system creates an `Unread` in-app alert for every buyer who wishlisted it (old price, new price, deep link, Wishlist badge). | In-app only (`DEC-08`); suppress duplicates while an `Unread` alert exists for the same change; no alert for `Sold`/non-public listings; draft edits never alert; `Sold` wishlist items keep their badge (`BR-11`). |
| **BR-17** | Analytics | Dealer Listing Performance Metrics | A Seller/Dealer opens the metrics view → per-listing view count and booking-conversion count are shown with definitions consistent with underlying API data. *v2.0:* extended to view → booking → **deposit** funnel (`BL-24`). | Aggregated data only — **no viewer PII**; chat content never feeds analytics. |
| **BR-18** | Transactions | Deposit Eligibility, Amount & Hold | A Registered Buyer submits a sandbox deposit only on an `Available`/`Reserved` listing whose dealer is KYC-`verified`; amount = `CLAMP(ROUND(5% × asking_price), 1,000,000, 20,000,000)` VNĐ (admin-configurable bounds); on success the deposit enters `HELD` for **48h** and the listing shows a reserved-hold badge. | At most **one `HELD` deposit per buyer+listing** (duplicate returns the existing hold, idempotent by payment token); unverified dealer or Individual Seller → `403 KYC_REQUIRED`; amount out of bounds → `400`; expiry without release → auto-`REFUNDED` with system reason. |
| **BR-19** | Transactions | Escrow State Machine, Ledger & Refund Guard | `HELD → RELEASED` only when the related inspection is `COMPLETED`; `HELD → REFUNDED` requires a non-blank reason; every transition appends an immutable ledger entry (actor, amount, from/to state, gateway event id) and gateway webhooks are processed **exactly once** per `gateway_event_id`. | Release before completion → `409 ESCROW_RELEASE_BLOCKED`; replayed release/refund → `409`; disputes unresolved >7 days breach OBJ-10; ledger rows are never updated/deleted. |
| **BR-20** | Transactions | Inspection Booking, SLA & Release Guard | After a deposit is `HELD`, Buyer or Seller books a future inspection slot (`SCHEDULED`); the external inspector uploads a structured result (overall `PASS`/`FAIL` + accident/flood/ODO/technical findings + photos) → `COMPLETED`/`FAILED`; trust badge shown on the listing only on `COMPLETED`. | Booking without `HELD` → `409`; slot in the past → `400`; SLA **48h** from hold (OBJ-11); critical `FAILED` opens the refund path and never auto-releases; inspectors hold no user role or listing-edit rights. |
| **BR-21** | Communication | Real-Time Messaging Scope & Abuse Guard | A thread is created once per (buyer, seller/dealer, listing); only the two participants and Platform Admin (moderation read) may access it; messages ≤1000 chars over WebSocket with per-user rate limit; thread becomes read-only (`CLOSED`) when the listing is `Sold`. | Third-party join → `403`; over-length/rate-limit → `400`/`429` and message not persisted; abusive content is retained for moderation evidence; no email/push in v2.0. |
| **BR-22** | Governance | Dealer KYC Gate & No-Card-Data Rule | A dealer may receive deposits only in state `VERIFIED`; `PENDING`/`REJECTED` dealers are blocked (`403 KYC_REQUIRED`); Admin approve/reject with mandatory reason on reject and full audit; the platform stores **sandbox payment tokens/events only — never PAN or CVV**. | Reject without reason → `400`; unverified dealer with a `HELD` deposit cannot occur (gate checked at hold creation); KYC history is append-only; real-money mode requires a future PO/Architect decision (`DEC-16`). |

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

### Module 6: v1.1 Decision, Trust & Retention (`EP-03`, `EP-05`)

- **`FR-13`: Side-by-Side Vehicle Comparison** _(Linked: `FT-08`, `US-15`, `BR-13`, `BR-06`, `NFR-07`)_
  - **Description:** Guest/Buyer selects 2–3 `Available`/`Reserved` listings and views aligned spec/price rows plus on-road cost using a single shared province. *(Design screen ID to be assigned by the Design Skill delta.)*
  - **Acceptance Criteria:**
    - **Given** 2–3 public listings are selected, **When** comparison opens, **Then** aligned rows and a shared-province cost estimate are displayed; a `Sold` listing is badged with booking disabled.
- **`FR-14`: Stale/Fraud Report Submission** _(Linked: `FT-15`, `US-16`, `BR-14`, `BR-09`)_
  - **Description:** Registered Buyer submits a reason-categorized report on a public listing, with duplicate-open guard.
  - **Acceptance Criteria:**
    - **Given** the buyer has an `Open` report on the same listing, **When** submitting another, **Then** the system rejects the duplicate and shows the existing status.
- **`FR-15`: Admin Report Triage & Audit Trail** _(Linked: `FT-15`, `US-17`, `BR-15`, `BR-05`, `BR-10`)_
  - **Description:** Admin reviews `Open` reports and resolves via `Dismiss` / `Requeue for moderation` / `Reject listing`, with actor, timestamp, action, and reason persisted; 24h SLA measured.
  - **Acceptance Criteria:**
    - **Given** an Admin selects `Reject listing` without a reason, **When** resolving, **Then** the action is blocked; a valid resolution persists the audit entry and surfaces the reason to the Seller.
- **`FR-16`: In-App Price-Drop Alerts** _(Linked: `FT-09`, `US-18`, `BR-16`, `BR-04`, `BR-11`, `NFR-08`)_
  - **Description:** After Admin approval of a price decrease, create an in-app alert for wishlisting buyers; badge and deep link on the Wishlist/Dashboard.
  - **Acceptance Criteria:**
    - **Given** an approved price decrease returns a wishlisted listing to `Available`, **When** approval completes, **Then** one unread alert per buyer is created with old/new price; duplicate unread alerts are suppressed.
- **`FR-17`: Dealer Listing Analytics** _(Linked: `FT-16`, `US-19`, `BR-17`, `BL-18`)_
  - **Description:** Per-listing view count and booking-conversion count for the owning Seller/Dealer, aggregated without viewer PII. *v2.0:* extended by `FR-23` to the deposit funnel.
  - **Acceptance Criteria:**
    - **Given** a Seller opens the metrics view, **When** it renders, **Then** only their own aggregated counts are visible.

### Module 7: v2.0 Transactions, Trust & Communication (`EP-05`–`EP-08`)

- **`FR-18`: Refundable Deposit Hold** _(Linked: `FT-17`, `US-20`, `BR-18`, `BR-22`)_
  - **Description:** Registered Buyer places a sandbox refundable deposit on a public listing of a KYC-verified dealer; amount clamped to 5% (1M–20M VNĐ); one `HELD` per buyer+listing; 48h expiry.
  - **Acceptance Criteria:**
    - **Given** a verified dealer's `Available` listing, **When** the buyer confirms the sandbox payment, **Then** the deposit is `HELD`, the listing shows reserved-hold, and no card data is stored.
    - **Given** an existing `HELD` deposit, **When** the buyer retries with the same payment token, **Then** the same deposit is returned without a second hold.
- **`FR-19`: Escrow Release / Refund & Ledger** _(Linked: `FT-17`, `FT-19`, `US-21`, `BR-19`, `NFR-11`, `NFR-13`)_
  - **Description:** Admin releases (only after `COMPLETED` inspection) or refunds (mandatory reason) a held deposit; immutable ledger + exactly-once webhook processing.
  - **Acceptance Criteria:**
    - **Given** `HELD` without `COMPLETED` inspection, **When** Admin clicks release, **Then** `409 ESCROW_RELEASE_BLOCKED`; **Given** a valid reason refund, **Then** status `REFUNDED` with audit + ledger entry.
- **`FR-20`: Third-Party Inspection Booking & Result** _(Linked: `FT-18`, `US-22`, `BR-20`)_
  - **Description:** Post-hold booking of a future slot and structured inspector result driving the listing trust badge and the escrow release guard.
  - **Acceptance Criteria:**
    - **Given** a `HELD` deposit, **When** a slot is booked and the inspector uploads `PASS`, **Then** inspection is `COMPLETED`, the badge appears, and release is allowed.
- **`FR-21`: Real-Time Listing Messaging** _(Linked: `FT-12`, `US-23`, `BR-21`, `NFR-12`)_
  - **Description:** Listing-scoped WebSocket threads between one buyer and the owning seller/dealer; admin moderation read; read-only after `Sold`.
  - **Acceptance Criteria:**
    - **Given** both participants online, **When** a message is sent, **Then** it is delivered in real time with no loss on reconnect; a third party is denied access.
- **`FR-22`: Dealer KYC Gate** _(Linked: `FT-19`, `US-24`, `BR-22`)_
  - **Description:** Admin verifies dealer documents before deposit acceptance; reject requires a reason; decisions audited.
  - **Acceptance Criteria:**
    - **Given** an unverified dealer, **When** a buyer attempts a deposit, **Then** `403 KYC_REQUIRED`; **Given** verified, **Then** deposits are accepted.
- **`FR-23`: Deposit Funnel Analytics** _(Linked: `FT-16`, `US-19` extended, `BR-17`, `BL-24`)_
  - **Description:** Extends `FR-17` with view → booking → deposit conversion per listing for the owning dealer; aggregated only.
  - **Acceptance Criteria:**
    - **Given** a dealer opens analytics, **When** it renders, **Then** funnel counts match ledger/booking data and expose no viewer PII.

---

## 7. Non-Functional Requirements (`NFR-01`–`NFR-10`)

| NFR ID | Quality Attribute | Requirement Specification | Target Metric / Verification |
| :--- | :--- | :--- | :--- |
| **NFR-01** | Search & Filter Performance | Multi-criteria search, filtering, and sorting on active listings (`SCR-01`) must execute rapidly without full page reloads. | API & query response time **`< 500ms`** under standard catalog load |
| **NFR-02** | Responsive Usability | All 9 screens (`SCR-01`–`SCR-09`) and 3 modals (`MODAL-01`–`MODAL-03`) must render cleanly across Desktop (`1440px`) and Mobile Web (`375px`). | `0` horizontal overflow, readable `tabular-nums`, and accessible mobile drawers/sticky CTAs |
| **NFR-03** | Security & Backend RBAC | Strict server-side RBAC enforcement on every protected endpoint; passwords securely hashed; role cannot be escalated client-side. | `100%` of unauthorized or cross-role API requests return HTTP **`403 Forbidden`** (or `401` if unauthenticated) |
| **NFR-04** | Transactional Data Integrity | Vehicle `Sold` transition and cancellation of all `Pending` and `Confirmed` appointments (`BR-08`) MUST execute within an atomic transaction. | `0` orphaned `Pending` or `Confirmed` appointments on `Sold` vehicles |
| **NFR-05** | Media Validation & Storage Hygiene | Server-side MIME type (`JPG/PNG/WEBP`), file size (`<= 5 MB`), and count (`3–15`) enforcement before persisting listing submission (`BR-02`). | `100%` rejection of malformed/oversized image uploads |
| **NFR-06** | Localization Accuracy | Consistent Vietnam market conventions across all screens: VND currency formatting (`BR-12`), `vi-VN` ODO separators, and Vietnamese administrative provinces. | `100%` compliance with `design-tokens.md` numeric & VND formatting rules |
| **NFR-07** | Comparison Performance | Side-by-side comparison of 2–3 vehicles (`FR-13`) must respond without full page reload under standard catalog load. | API/query response **`< 500ms`** |
| **NFR-08** | Alert Latency | Price-drop alerts (`FR-16`) are generated promptly after Admin approval of a price decrease. | Alert created **≤60s** after approval; `0` missed approvals |
| **NFR-09** | Accessibility & Responsive Sweep | All v1.0 screens plus the v1.1 delta must pass a full responsive/accessibility sweep, not just spot-checks. | PASS at `375×812` and `1440×900`: `0` horizontal overflow, labelled controls/images, documented WCAG findings |
| **NFR-10** | Build & Deployment Footprint | Production Docker images must remain within a documented size budget and build reproducibly in CI. | Image-size budget recorded in `docs/devops/`; Docker deploy drill green |
| **NFR-11** | Payment Integrity | Gateway webhooks are processed exactly once and reconcilable against escrow state. | Duplicate `gateway_event_id` → no second ledger/money movement; reconciliation report `100%` matched |
| **NFR-12** | Chat Performance & Reliability | Real-time messages are delivered promptly without loss across reconnects. | p95 delivery **< 1s** (VN region); `0` lost messages in reconnect test |
| **NFR-13** | Escrow Concurrency | Concurrent release/refund/expiry attempts produce exactly one terminal outcome. | Parallel release+refund test → exactly 1 success, losers `409` |
| **NFR-14** | Audit & Data Protection | Ledger/KYC/chat-moderation records are append-only; no PAN/CVV anywhere. | `0` update/delete paths on ledger; sandbox-only config enforced in dev/demo |

> **NFR-03 extension (v1.1):** authentication rate-limit behaviour (`429`) must be asserted in e2e tests; the QA setups that raise `AUTH_RATE_LIMIT` do not count as evidence.

---

## 8. BA Sign-off & Architect Handoff (2026-12-14)

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| Business Analyst | Senior BA Skill | BRD v1.1 generated, self-checked, and recommended | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — `docs/planning/` locked** | 2026-12-14 |

> All v1.1 Business Rules (`BR-13`–`BR-17`), Functional Requirements (`FR-13`–`FR-17`), and NFRs (`NFR-07`–`NFR-10`) are derived strictly from the locked v1.1 product scope. This BRD is the authoritative specification input for the **System Architect Skill**; the Design Skill must add the missing v1.1 screen delta (`BR-13`–`BR-16`) before implementation.

---

## 9. v2.0 BA Sign-off & Architect Handoff (2026-12-14)

| Role | Name | Decision | Date |
| :--- | :--- | :--- | :--- |
| Business Analyst | Senior BA Skill | BRD v2.0 generated, self-checked, and recommended | 2026-12-14 |
| Product Owner / Approver | Repository owner (user) | **Approved — `docs/planning/` locked as Architect input** | 2026-12-14 |

> v2.0 additive rules `BR-18`–`BR-22`, functional requirements `FR-18`–`FR-23`, and `NFR-11`–`NFR-14` are derived strictly from the locked v2.0 product scope (`DEC-14`–`DEC-18`). This BRD is the authoritative specification input for the **System Architect Skill**; the Design Skill must add the v2.0 screen delta (deposit, inspection, chat, KYC/escrow consoles) before implementation.
