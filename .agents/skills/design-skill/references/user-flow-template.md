# Sitemap & User Flows: DriveX

## 1. Global Sitemap (Information Architecture)

```mermaid
flowchart TD
    Home["SCR-01: Home & Vehicle Marketplace"] --> Detail["SCR-02: Vehicle Detail & On-Road Calculator"]
    Home --> Auth["SCR-03: Login / Register"]
    Detail --> Booking["MODAL-01: Test-Drive Booking"]
    
    Auth --> BuyerDash["SCR-04: Buyer Dashboard (Appointments & Saved)"]
    Auth --> SellerDash["SCR-05: Seller / Showroom Inventory"]
    Auth --> AdminDash["SCR-06: Admin Moderation & Master Data"]
    
    SellerDash --> PostCar["SCR-07: Create / Edit Car Listing"]
```

---

## 2. Core User Flow 1 — Buyer Discovery & Test-Drive Booking (`FT-05`, `FT-06`, `FT-08`)

```mermaid
flowchart LR
    A[Enter Marketplace] --> B[Apply Filters: Make, Price, Year, ODO]
    B --> C{Matching Cars?}
    C -- No --> D[Show Empty State + Reset Filter CTA]
    C -- Yes --> E[Select Car Card]
    E --> F[View Specs, Photos & On-Road Cost]
    F --> G{Car Status == Available?}
    G -- No: Sold/Reserved --> H[Disable Booking Button & Show Notice]
    G -- Yes --> I[Click 'Book Test Drive']
    I --> J{Authenticated?}
    J -- No --> K[Prompt Login / Quick Contact]
    J -- Yes --> L[Select Date/Time & Submit]
    L --> M[Appointment Created: Pending Seller Confirmation]
```

---

## 3. Core User Flow 2 — Seller Listing & Lifecycle Management (`FT-03`, `FT-04`, `FT-09`)

```mermaid
flowchart LR
    S1[Open Seller Dashboard] --> S2[Click 'Post New Car']
    S2 --> S3[Fill Specs & Upload 3-15 Photos]
    S3 --> S4{Valid Input?}
    S4 -- No --> S5[Show Inline Validation Errors]
    S4 -- Yes --> S6[Save as 'Pending Approval']
    S6 --> A1[Admin Reviews Listing]
    A1 -- Rejected --> S7[Status: 'Rejected' + Reason Shown]
    A1 -- Approved --> S8[Status: 'Available' - Live on Marketplace]
    S8 --> S9[Seller Updates Status: 'Reserved' -> 'Sold']
    S9 --> S10[Hide from Active Search & Cancel Pending Bookings]
```
