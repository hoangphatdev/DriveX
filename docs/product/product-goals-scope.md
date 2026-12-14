# Product Goals & Scope: DriveX

## 1. Product & Business Goals (SMART Goals)

### v1.0 Baseline (Accepted — retained as the locked foundation)
* **Goal 1 (Discovery & Booking Efficiency):** Buyers can search, filter used vehicles, review estimated Vietnam on-road costs, and submit a test-drive or viewing appointment request in **under 3 minutes**.
* **Goal 2 (Supply Quality & Moderation Integrity):** **100% of newly submitted and critically edited vehicle listings** undergo mandatory Admin moderation (`Pending Approval`) before becoming publicly visible (`Available`).
* **Goal 3 (Real-Time Inventory Accuracy):** Vehicle availability states (`Available`, `Reserved`, `Sold`) are updated in real time, guaranteeing **0% new test-drive bookings** on `Sold` vehicles and automatically cancelling pending appointments when a car is marked `Sold`.
* **Goal 4 (MVP Delivery Completeness):** Delivered an end-to-end full-stack Responsive Web Application for the Vietnam used-car market within the project schedule by strictly locking scope to Option B (Lead Generation & Appointment Booking). **Status: ACCEPTED — tag `v1.0.0`, QA verdict `PASS`.**

### v1.1 Goals (Current Release)
* **Goal 1 (Decision Efficiency — G1):** A buyer can compare 2–3 shortlisted vehicles on standardized specs and a shared-province on-road cost estimate in **under 2 minutes**.
* **Goal 2 (Trust & Freshness — G2):** **≥80%** of buyer-submitted stale/fraud reports are triaged by an Admin within **24 hours**, with **100%** of resolutions persisted as an audit trail (actor, timestamp, action, reason).
* **Goal 3 (Retention — G3):** **≥30%** of wishlist vehicles with an approved price drop generate an in-app alert that is opened by the buyer within **7 days**.
* **Goal 4 (Quality Hardening — G4):** **0** new critical defects against business rules `BR-01`–`BR-12`; auth `429` behavior asserted in e2e; seller/admin mutation journeys browser-driven; full responsive/WCAG sweep passed at `375×812` and `1440×900`.

## 2. Locked Scope (In-Scope — v1.1)
*Only the modules and features listed below are permitted for design, architecture delta, and implementation in v1.1. All v1.0 scope remains in force as the baseline.*

1. **Side-by-Side Vehicle Comparison (`EP-03` — `FT-08`, `BL-12`):** Guest/Registered Buyer selects 2–3 public listings (`Available`/`Reserved`) and compares price, year, ODO, transmission, fuel, body type, province, legal status, and on-road cost using one shared province (`US-15`).
2. **Stale / Fraud Reporting & Admin Triage (`EP-05` — `FT-15`, `BL-13`):** Buyer submits a report with mandatory reason category and optional note (`US-16`); Admin resolves via `Dismiss`, `Requeue for moderation`, or `Reject listing` with mandatory reason and audit trail (`US-17`).
3. **In-App Price-Drop Alerts (`EP-03` — `FT-09`, `BL-14`):** Alert is generated only after an Admin approves a price decrease for a wishlisted listing and it returns to `Available`; badge and deep link appear in wishlist/dashboard (`US-18`). In-app only.
4. **Quality Hardening (`BL-19`):** auth `429` e2e assertion; browser-driven seller/admin mutation journeys on generated data; Docker image-size tuning; full responsive/WCAG audit at `375×812` and `1440×900`.
5. **Stretch / Could-Have (`EP-04` — `FT-16`, `BL-18`):** Listing view and lead-conversion metrics for Dealers, without exposing viewer PII (`US-19`). Delivered only if Must-Have items are complete.

## 3. Strictly Out-of-Scope Exclusions (v1.1)
*Downstream Agents are STRICTLY FORBIDDEN from designing screens or writing code for the following items:*
* **In-App Real-Time Messaging (`FT-12`):** Deferred to **v2.0** (`DEC-07`); WebSocket/presence infrastructure and chat moderation exceed the v1.1 effort budget.
* **Email / Push Notification Integrations:** v1.1 alerts are **in-app only** (`DEC-08`); no third-party email or push provider.
* **Online Deposit / Escrow Payment Gateway:** Still excluded (`DEC-03`); transactions finalize offline after test drives.
* **Native iOS / Android Mobile Applications:** Still excluded (`DEC-04`); responsive web only.
* **New Car Sales, Live Bidding Auctions & AI Automated Valuation:** Excluded; Master Data remains extensible for New Cars in future releases.
* **Third-Party Physical Vehicle Inspection Service:** Excluded; condition relies on seller-declared fields and Admin review.

## 4. Project Constraints
* **Platform:** Responsive Web Application (Desktop & Mobile Web only).
* **API Compatibility:** v1 changes are **additive only**; no breaking change to existing v1 contracts (`api-spec.md`) or persisted lifecycle states.
* **Business Rule Continuity:** `BR-01`–`BR-12` remain binding. Price edits still trigger `Pending Approval` re-moderation (`BR-04`); reports require a mandatory reason (`BR-05`); no hard-delete of listings or master data (`BR-10`).
* **Target Market & Localization:** Vietnam market — VND currency, Vietnamese Provinces/Cities, Vietnam-specific used-car on-road fee formulas.
* **Timeline & Resources:** Scope locked to Option A (`DEC-06`); delivery in vertical slices with QA gates after each slice.

---

# Part III — v2.0 Goals & Scope (Locked 2026-12-14)

## 5. v2.0 SMART Goals
* **G1 (Transaction Safety):** **≥30%** of confirmed test drives convert to a refundable deposit; **0** escrow releases before the related inspection is `COMPLETED`.
* **G2 (Financial Integrity):** **100%** of deposit/escrow movements reconcile against a ledger; **0** unresolved disputes older than **7 days**; **no** real card data stored on DriveX systems.
* **G3 (Vehicle Trust):** **≥80%** of deposit-paid listings have a completed third-party inspection within **48 hours**, with the result attached to the listing.
* **G4 (Engagement):** median first seller reply in real-time chat **< 5 minutes**; dealer analytics show view → booking → deposit conversion per listing.

## 6. v2.0 In-Scope
1. **Transactions (`EP-06`):** refundable reservation deposit, escrow hold/release/refund, sandbox payment gateway integration, immutable ledger (`FT-17`, `BL-20`).
2. **Inspection (`EP-06`):** third-party inspection booking, result upload and listing trust badge; release guard (`FT-18`, `BL-21`).
3. **Admin Governance (`EP-05`):** dealer KYC, refund/dispute queue, escrow release authorization, chat moderation (`FT-19`, `BL-22`).
4. **Communication (`EP-07`):** real-time Buyer–Seller messaging scoped to a listing (`FT-12`, `BL-23`).
5. **Dealer Insight (`EP-08`):** view → booking → deposit conversion analytics (`FT-16`, `BL-24`, `Should-Have`).

## 7. v2.0 Strictly Out-of-Scope
* Native iOS/Android applications, New Car inventory, auto-loan EMI calculator (`DEC-15`, target v2.1).
* Full online vehicle purchase payment; deposits only, final payment remains offline after inspection/handover.
* AI valuation, live auctions, storage of real card numbers/PAN, third-party lending decisions.

## 8. v2.0 Constraints
* **Platform:** responsive web application only; WebSocket gateway is permitted for messaging.
* **Payment:** sandbox gateway (VNPay/MoMo class) only in dev/demo; no real money and no card data persisted.
* **Compliance:** dealer KYC required before receiving deposits; reason mandatory for every refund/dispute decision; audit trail immutable.
* **Rule continuity:** `BR-01`–`BR-17` remain binding; v2.0 adds `BR-18`–`BR-22` additively.
