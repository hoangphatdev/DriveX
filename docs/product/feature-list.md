# Feature List: DriveX

> **Naming Convention:** `EP-XX` for Epics (Modules) and `FT-XX` for Features.

## Feature Breakdown by Epic

| Feature ID | Epic / Module | Feature Name | Target Actor | Core Business Description | Scope Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FT-01** | EP-01: Auth & Profile | User Registration, Authentication & RBAC | Guest, Buyer, Seller/Dealer, Admin | Register (choosing Buyer or Individual/Dealership Seller), log in, manage personal profile, and enforce role-based access control | In-Scope (MVP) |
| **FT-02** | EP-01: Auth & Profile | Seller / Dealership Profile & Public Storefront | Guest, Buyer, Seller/Dealer | Display seller/showroom contact details, address/province, description, and active inventory (`Available` / `Reserved`) | In-Scope (MVP) |
| **FT-03** | EP-02: Car Inventory | Standardized Used Car Listing Creation & Editing | Seller / Dealer | Create and edit used-car listings with mandatory standardized specs, legal/inspection status, and 3–15 real photos | In-Scope (MVP) |
| **FT-04** | EP-02: Car Inventory | Vehicle Status Lifecycle Management | Seller / Dealer | Transition listing states (*Draft $\rightarrow$ Pending Approval $\rightarrow$ Available $\rightarrow$ Reserved $\rightarrow$ Sold*) with real-time visibility rules | In-Scope (MVP) |
| **FT-05** | EP-03: Search & Discovery | Multi-Criteria Search, Filtering & Sorting | Guest, Buyer | Search by keyword; filter by make, model, year, price range (VND), ODO, transmission, fuel, body type, and province; sort results | In-Scope (MVP) |
| **FT-06** | EP-03: Search & Discovery | Vehicle Detail Page & Vietnam On-Road Cost Estimator | Guest, Buyer | View full specs, photo gallery, legal/inspection info, and calculate itemized Vietnam used-car on-road costs by province | In-Scope (MVP) |
| **FT-07** | EP-03: Search & Discovery | Saved Vehicles (Wishlist) | Registered Buyer | Save and remove favorite vehicles to a personal Wishlist to track availability and pricing | In-Scope (MVP) |
| **FT-08** | EP-03: Search & Discovery | Side-by-Side Vehicle Comparison | Guest, Buyer | Compare technical specs and pricing of 2–3 vehicles side by side | Post-MVP (v1.1) |
| **FT-09** | EP-03: Search & Discovery | Automated Price-Drop Alerts | Registered Buyer | Notify buyers automatically when a saved vehicle in their Wishlist decreases in price | Post-MVP (v1.1) |
| **FT-10** | EP-04: Lead & Test-Drive | Test-Drive & Viewing Appointment Booking | Registered Buyer | Select preferred date/time and submit a viewing/test-drive request for `Available` or `Reserved` vehicles (blocked on `Sold`) | In-Scope (MVP) |
| **FT-11** | EP-04: Lead & Test-Drive | Seller Appointment & Lead Management | Seller / Dealer | View incoming requests, confirm, decline (with reason), or mark completed; auto-cancel pending requests when a car turns `Sold` | In-Scope (MVP) |
| **FT-12** | EP-04: Lead & Test-Drive | In-App Real-Time Messaging | Buyer, Seller/Dealer | Real-time web chat between prospective buyers and sellers/dealers | Post-MVP (v1.1) |
| **FT-13** | EP-05: Admin Moderation | Admin Listing Moderation Workflow | Platform Admin | Review `Pending Approval` listings and approve (`Available`) or reject (`Rejected` with mandatory feedback) | In-Scope (MVP) |
| **FT-14** | EP-05: Admin Moderation | Vehicle Master Data & Vietnam Fee Management | Platform Admin | Manage standardized Makes, Models, Body Types, Provinces, and Vietnam On-Road Cost fee parameters | In-Scope (MVP) |
| **FT-15** | EP-05: Admin Moderation | Listing Fraud / Stale Report Management | Buyer, Admin | Allow buyers to report fake or already-sold listings for Admin investigation and takedown | Post-MVP (v1.1) |
