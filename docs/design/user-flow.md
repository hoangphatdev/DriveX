# Sitemap & User Flows: DriveX

## 1. Global Sitemap (Information Architecture)

> **Traceability:** `SCR-01`–`SCR-09` map to the accepted v1.0 features (`FT-01`–`FT-07`, `FT-10`, `FT-11`, `FT-13`, `FT-14`). The v1.1 delta adds `SCR-10` (`FT-08`/`BR-13`) and `MODAL-04` (`FT-15`/`BR-14`) plus extensions to `SCR-02`, `SCR-05`, `SCR-06`, `SCR-08`. No screen exists for `FT-12` (v2.0) or `FT-16` (stretch).

```mermaid
flowchart TD
    RoleSwitch["Demo Role Switcher: Guest / Buyer | Seller / Dealer | Platform Admin"] --> SCR01["SCR-01: Marketplace & Search Feed (FT-05)"]
    RoleSwitch --> SCR06["SCR-06: Seller Dashboard - Inventory & Leads (FT-03, FT-04, FT-11)"]
    RoleSwitch --> SCR08["SCR-08: Admin Moderation Queue (FT-13)"]

    SCR01 --> SCR02["SCR-02: Vehicle Detail & On-Road Estimator (FT-06)"]
    SCR01 --> SCR04["SCR-04: Auth & Personal Profile (FT-01)"]
    SCR01 --> SCR05["SCR-05: Buyer Dashboard - Wishlist & Appointments (FT-07, FT-10)"]

    SCR02 --> SCR03["SCR-03: Seller / Dealership Public Storefront (FT-02)"]
    SCR02 --> MODAL01["MODAL-01: Test-Drive Booking (FT-10)"]

    SCR06 --> SCR07["SCR-07: Create / Edit Car Listing Form (FT-03)"]
    SCR06 --> SCR03
    SCR08 --> SCR09["SCR-09: Admin Master Data & Vietnam Fee Console (FT-14)"]
```

---

## 2. Core User Flow 1 — Buyer Discovery, On-Road Cost & Test-Drive Booking (`FT-05`, `FT-06`, `FT-07`, `FT-10`)

```mermaid
flowchart LR
    B1["Open SCR-01 Marketplace"] --> B2["Search Keyword & Apply Filters (Make, Model, Price, Year, ODO, Province)"]
    B2 --> B3{"Matching Available / Reserved Cars?"}
    B3 -- "No" --> B4["Show Empty State + Reset Filters CTA"]
    B3 -- "Yes" --> B5["Click CarCard -> SCR-02 Detail"]
    B5 --> B6["Inspect Specs, Legal Status & Vietnam On-Road Estimator"]
    B6 --> B7{"Click Save to Wishlist?"}
    B7 -- "Guest" --> B8["Prompt Login / Register (SCR-04)"]
    B7 -- "Buyer" --> B9["Toggle Saved in Wishlist (SCR-05)"]
    B6 --> B10{"Car Status == Sold?"}
    B10 -- "Yes" --> B11["Show Sold Banner & Disable Booking CTA (0% Bookings)"]
    B10 -- "No (Available / Reserved)" --> B12["Click Book Test Drive"]
    B12 --> B13{"Authenticated Buyer?"}
    B13 -- "No" --> B8
    B13 -- "Yes" --> B14["Select Future Date, Time Slot & Submit (MODAL-01)"]
    B14 --> B15{"Duplicate Pending/Confirmed Slot?"}
    B15 -- "Yes" --> B16["Block & Show Duplicate Slot Warning"]
    B15 -- "No" --> B17["Create Appointment: Pending -> Track in SCR-05"]
```

---

## 3. Core User Flow 2 — Seller Listing Lifecycle & Appointment Management (`FT-03`, `FT-04`, `FT-11`, `FT-13`)

```mermaid
flowchart LR
    S1["Open SCR-06 Seller Dashboard"] --> S2["Click + Post New Car -> SCR-07"]
    S2 --> S3["Fill Master Data Specs, Price, ODO & 3-15 Photos"]
    S3 --> S4{"Save Draft or Submit?"}
    S4 -- "Save Draft" --> S5["Status: Draft (Editable, Hidden from Search)"]
    S4 -- "Submit for Review" --> S6{"Validation Passed?"}
    S6 -- "No" --> S7["Show Inline Field & Photo Count Errors"]
    S6 -- "Yes" --> S8["Status: Pending Approval"]
    S8 --> A1["Admin Reviews in SCR-08"]
    A1 -- "Reject + Reason" --> S9["Status: Rejected (Seller Edits & Resubmits)"]
    A1 -- "Approve" --> S10["Status: Available (Live on SCR-01 & SCR-03)"]
    S10 --> S11["Seller Updates Status -> Reserved"]
    S10 --> S12["Seller Updates Status -> Sold (Confirm Modal)"]
    S11 --> S12
    S12 --> S13["Hide from Default Search + Lock Spec/Price Edit + Auto-Cancel Pending Appointments"]
```

---

## 4. Core User Flow 3 — Platform Admin Moderation & Master Data Control (`FT-13`, `FT-14`)

```mermaid
flowchart LR
    AD1["Open SCR-08 Moderation Queue"] --> AD2["Inspect Pending Approval Listing (Specs, Price, ODO, Legal, Photos)"]
    AD2 --> AD3{"Meets Quality Standards?"}
    AD3 -- "Approve" --> AD4["Transition to Available -> Immediately Searchable"]
    AD3 -- "Reject" --> AD5["Require Rejection Reason -> Transition to Rejected"]
    AD1 --> AD6["Navigate to SCR-09 Master Data & Fee Console"]
    AD6 --> AD7["Add / Edit Makes, Models, Body Types, Provinces & VN Fee Rates"]
    AD7 --> AD8{"Deactivate Existing Record?"}
    AD8 -- "Yes" --> AD9["Set Inactive (No Hard-Delete; Historical Listings Preserved)"]

---

## 5. v1.1 Flow 1 — Buyer Comparison (`FT-08`, `BR-13`, `FR-13`)

```mermaid
flowchart LR
    C1["SCR-01 / SCR-05: select 2–3 public listings"] --> C2{"Selection 2–3 and Available/Reserved only?"}
    C2 -- "No" --> C3["Block: min 2 / max 3, public states only"]
    C2 -- "Yes" --> C4["SCR-10: Comparison table (COMP-11)"]
    C4 --> C5["Choose one shared Province for all on-road estimates (BR-06)"]
    C5 --> C6{"A compared car becomes Sold?"}
    C6 -- "Yes" --> C7["Show Sold overlay badge + disable booking CTA"]
    C6 -- "No" --> C8["Review specs, price deltas, shared-province cost"]
```

## 6. v1.1 Flow 2 — Stale/Fraud Report & Admin Triage (`FT-15`, `BR-14`, `BR-15`)

```mermaid
flowchart LR
    R1["Buyer on SCR-02"] --> R2["Click 'Report this listing' -> MODAL-04 (COMP-13)"]
    R2 --> R3{"Authenticated + mandatory category + no Open report?"}
    R3 -- "No" --> R4["Prompt login / show validation or existing report status"]
    R3 -- "Yes" --> R5["Report Open; 24h SLA starts"]
    R5 --> R6["Admin SCR-08 Reports tab -> COMP-14 drawer"]
    R6 --> R7{"Resolution"}
    R7 -- "Dismiss" --> R8["Resolved + audit entry"]
    R7 -- "Requeue for moderation" --> R9["Listing -> Pending Approval; Resolved + audit"]
    R7 -- "Reject listing" --> R10["Require reason (BR-05); Listing -> Rejected; Seller sees COMP-15"]
```

## 7. v1.1 Flow 3 — Price-Drop Alert (`FT-09`, `BR-16`)

```mermaid
flowchart LR
    P1["Seller edits Asking Price on SCR-07"] --> P2["Listing -> Pending Approval (BR-04)"]
    P2 --> P3{"Admin approves decrease?"}
    P3 -- "No (rejected / unchanged)" --> P4["No alert"]
    P3 -- "Yes, returns to Available" --> P5["Create Unread alert for wishlisting buyers (COMP-12)"]
    P5 --> P6{"Existing Unread alert for same change?"}
    P6 -- "Yes" --> P7["Suppress duplicate"]
    P6 -- "No" --> P8["Badge + deep link on SCR-05 / nav; buyer opens -> Read (G3 KPI)"]
```

> **Prototype scope note:** these flows are specification-only in this release. `apps/prototype/` remains the accepted v1.0 walkthrough and is intentionally unchanged.

## 8. v2.0 Flow 1 — Deposit Hold → Inspection → Escrow Release (`FT-17`, `FT-18`, `BR-18`–`BR-20`)

```mermaid
flowchart LR
    D1["Buyer on SCR-02 (verified dealer listing)"] --> D2["MODAL-05: confirm sandbox deposit (5%, clamp 1M–20M)"]
    D2 --> D3{"Hold created idempotently?"}
    D3 -- "No (already HELD / unverified)" --> D4["Return existing hold / block with KYC message"]
    D3 -- "Yes" --> D5["Deposit HELD; listing reserved-hold; 48h clock starts"]
    D5 --> D6["MODAL-06 / SCR-12: book inspection slot"]
    D6 --> D7["Inspector uploads structured result (external actor)"]
    D7 --> D8{"Result?"}
    D8 -- "COMPLETED (PASS)" --> D9["Trust badge on SCR-02; SCR-14 release unlocked"]
    D8 -- "FAILED (critical)" --> D10["Refund path opened (admin, reason required)"]
    D9 --> D11["Offline handover -> Admin releases escrow -> RELEASED + ledger"]
    D5 -- "48h expires" --> D12["Auto REFUNDED (system reason)"]
```

## 9. v2.0 Flow 2 — Real-Time Listing Chat (`FT-12`, `BR-21`)

```mermaid
flowchart LR
    M1["Buyer opens chat from SCR-02"] --> M2{"Thread exists for buyer+seller+listing?"}
    M2 -- "No" --> M3["Create thread (participants only)"]
    M2 -- "Yes" --> M4["Open existing thread"]
    M3 --> M5["SCR-13: send/receive via WebSocket (<=1000 chars)"]
    M4 --> M5
    M5 --> M6{"Listing Sold?"}
    M6 -- "Yes" --> M7["Thread CLOSED (read-only history)"]
    M6 -- "No" --> M8["Abuse/rate-limit? -> inline error + admin moderation read"]
```

## 10. v2.0 Flow 3 — Dealer KYC & Admin Escrow Console (`FT-19`, `BR-19`, `BR-22`)

```mermaid
flowchart LR
    K1["Dealer submits KYC docs (SCR-06)"] --> K2["Admin SCR-14: review"]
    K2 --> K3{"Decision"}
    K3 -- "Approve" --> K4["VERIFIED badge; deposits unlocked"]
    K3 -- "Reject (reason required)" --> K5["REJECTED + reason; resubmit allowed"]
    K2 --> K6["Escrow queue: RELEASE only if inspection COMPLETED"]
    K6 --> K7{"Action"}
    K7 -- "Release" --> K8["RELEASED + ledger entry"]
    K7 -- "Refund (reason)" --> K9["REFUNDED + ledger entry; dispute clock <=7d"]
```

> **Prototype scope note (v2.0):** specification-only. `apps/prototype/` remains the accepted v1.0 walkthrough and is intentionally unchanged.
