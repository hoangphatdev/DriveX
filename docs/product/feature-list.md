# Feature List: DriveX

> **Naming Convention:** `EP-XX` for Epics (Modules) and `FT-XX` for Features.
> **Release status:** v1.0 accepted (`v1.0.0`); v1.1 accepted (`v1.1.0`); v2.0 scope locked under `DEC-14`. IDs are preserved across releases to keep traceability intact.

## Feature Breakdown by Epic

| Feature ID | Epic / Module | Feature Name | Target Actor | Core Business Description | Scope Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FT-01** | EP-01: Auth & Profile | User Registration, Authentication & RBAC | Guest, Buyer, Seller/Dealer, Admin | Register (Buyer or Individual/Dealership Seller), log in, manage profile, enforce role-based access | In-Scope (v1.0 — Accepted) |
| **FT-02** | EP-01: Auth & Profile | Seller / Dealership Profile & Public Storefront | Guest, Buyer, Seller/Dealer | Display contact details, address/province, description, and active inventory | In-Scope (v1.0 — Accepted) |
| **FT-03** | EP-02: Car Inventory | Standardized Used Car Listing Creation & Editing | Seller / Dealer | Create/edit listings with mandatory specs, legal/inspection status, 3–15 real photos | In-Scope (v1.0 — Accepted) |
| **FT-04** | EP-02: Car Inventory | Vehicle Status Lifecycle Management | Seller / Dealer | *Draft → Pending Approval → Available → Reserved → Sold* with real-time visibility rules | In-Scope (v1.0 — Accepted) |
| **FT-05** | EP-03: Search & Discovery | Multi-Criteria Search, Filtering & Sorting | Guest, Buyer | Keyword search; filter by make, model, price, year, ODO, transmission, fuel, body type, province | In-Scope (v1.0 — Accepted) |
| **FT-06** | EP-03: Search & Discovery | Vehicle Detail Page & Vietnam On-Road Cost Estimator | Guest, Buyer | Full specs, photo gallery, legal info, itemized VN on-road cost by province | In-Scope (v1.0 — Accepted) |
| **FT-07** | EP-03: Search & Discovery | Saved Vehicles (Wishlist) | Registered Buyer | Save/remove favorite vehicles and track availability/pricing | In-Scope (v1.0 — Accepted) |
| **FT-08** | EP-03: Search & Discovery | Side-by-Side Vehicle Comparison (2–3) | Guest, Buyer | Compare standardized specs and shared-province on-road cost of 2–3 public listings | **In-Scope (v1.1 — Must-Have)** |
| **FT-09** | EP-03: Search & Discovery | Automated Price-Drop Alerts | Registered Buyer | In-app alert when an admin-approved price decrease makes a wishlisted listing `Available` again | **In-Scope (v1.1 — Must-Have)** |
| **FT-10** | EP-04: Lead & Test-Drive | Test-Drive & Viewing Appointment Booking | Registered Buyer | Book date/time slot for `Available`/`Reserved` cars; blocked on `Sold` | In-Scope (v1.0 — Accepted) |
| **FT-11** | EP-04: Lead & Test-Drive | Seller Appointment & Lead Management | Seller / Dealer | Confirm/decline (reason)/complete requests; auto-cancel pending on `Sold` | In-Scope (v1.0 — Accepted) |
| **FT-12** | EP-07: Communication | In-App Real-Time Messaging | Buyer, Seller/Dealer | Real-time web chat scoped to a listing | **In-Scope (v2.0 — Must-Have; `DEC-14`)** |
| **FT-13** | EP-05: Admin Moderation | Admin Listing Moderation Workflow | Platform Admin | Approve or reject (mandatory reason) pending/critically edited listings | In-Scope (v1.0 — Accepted) |
| **FT-14** | EP-05: Admin Moderation | Vehicle Master Data & Vietnam Fee Management | Platform Admin | Manage Makes, Models, Body Types, Provinces, and fee parameters | In-Scope (v1.0 — Accepted) |
| **FT-15** | EP-05: Admin Moderation | Listing Fraud / Stale Report Management | Buyer, Admin | Buyer reports fake/stale listings; Admin triages with 24h SLA and audit trail | **In-Scope (v1.1 — Must-Have)** |
| **FT-16** | EP-08: Dealer Insight | Listing View & Booking/Deposit Conversion Analytics | Seller / Dealer | View → booking → deposit funnel per listing without viewer PII | **In-Scope (v2.0 — Should-Have; promoted from v1.1 stretch, `DEC-14`)** |
| **FT-17** | EP-06: Transactions | Refundable Reservation Deposit & Escrow | Registered Buyer, Seller/Dealer, Admin | Sandbox refundable deposit held in escrow; listing becomes reserved while held; no card data stored | **In-Scope (v2.0 — Must-Have)** |
| **FT-18** | EP-06: Transactions | Third-Party Inspection Booking & Result | Buyer, Seller/Dealer, Admin, External Inspector | Book an independent inspection after a held deposit; structured result attached to the listing and gates escrow release | **In-Scope (v2.0 — Must-Have)** |
| **FT-19** | EP-05: Admin Moderation | Dealer KYC & Escrow/Dispute Console | Platform Admin | Verify dealer KYC before deposits; authorize escrow release/refund and resolve disputes with mandatory reason and audit trail | **In-Scope (v2.0 — Must-Have)** |
| **FT-20** | EP-06: Transactions | New Car Inventory | Seller/Dealer, Buyer | New-car listings segment | **Deferred → v2.1 (`DEC-15`)** |
| **FT-21** | EP-06: Transactions | Auto-loan EMI Calculator | Buyer | Monthly instalment estimate | **Deferred → v2.1 (`DEC-15`)** |

> **Non-feature release item:** `BL-19` (quality hardening: auth `429` e2e assertion, browser-driven seller/admin journeys, Docker image-size tuning, full WCAG sweep) is a release-quality backlog item and has no `FT-XX` ID by design. Native mobile apps are a platform item (`BL-25`), not an `FT-XX` feature, and are deferred to v2.1 (`DEC-15`).
