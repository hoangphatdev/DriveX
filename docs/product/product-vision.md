# Product Vision: DriveX

## 1. Executive Summary
* **Product Name:** DriveX
* **Domain:** Automotive Marketplace & Car Trading Web Platform (Vietnam Market)
* **Business Model:** Hybrid Marketplace (B2C Dealership / Showroom Inventory + C2C Individual Seller Listings) — unchanged from `DEC-01`
* **Vehicle Segment:** Used Cars (Master Data remains extensible for New Cars in future releases)
* **Current Release:** **v1.1 — Conversion, Retention & Trust Optimization** (v1.0 MVP accepted and tagged `v1.0.0` on 2026-12-14)

## 2. Problem Statement
* **Who is affected (Who):** Car Buyers (Guests & Registered Buyers), Individual Car Sellers, Car Dealerships / Showrooms, and Platform Moderators in Vietnam.
* **Current Problem (What):**
  * Buyers frequently encounter "bait-and-switch" or stale listings (cars already sold weeks ago still advertised), lack transparency on true mileage (ODO) and inspection/legal status, and struggle to calculate actual on-road ownership costs in Vietnam.
  * Even after finding a candidate, buyers must manually align disparate specifications and prices across tabs, and have no way to be told when a saved car becomes cheaper.
  * Individual sellers and dealerships lack a standardized vehicle specification entry workflow and struggle to manage fragmented viewing/test-drive requests across phone calls and messaging apps.
* **Impact of the Problem (Impact):** Wasted buyer time verifying availability, high distrust in online used-car listings, inaccurate budget planning due to hidden registration/tax fees, and missed or overlapping leads for dealerships.
* **Limitations of Current Workarounds:** Browsing unmoderated social media groups and fragmented classified websites, calling individual sellers repeatedly to check vehicle availability, comparing specs in spreadsheets, manually calculating transfer taxes/license fees, and tracking viewing appointments in notebooks.

## 3. Product Vision Statement
> "For **used-car buyers and sellers in Vietnam** who struggle with **stale or unverified listings, opaque vehicle history/on-road costs, and fragmented comparison and appointment scheduling**, **DriveX** is a **responsive online automotive marketplace web platform** that **enables standardized vehicle discovery, transparent Vietnam on-road cost estimation, side-by-side decision support, trusted listing reporting, and centralized test-drive booking**. Unlike **unmoderated social media groups and traditional classified ads**, DriveX provides **100% admin-moderated listings, standardized technical & legal specifications, real-time inventory status tracking (`Available / Reserved / Sold`), in-app price-drop alerts, and an auditable reporting workflow**."

## 4. Core Value Proposition
* **For Car Buyers (Guest & Registered Buyer):** Discover verified used cars with standardized specs and legal/inspection status, estimate total Vietnam on-road costs by province, compare 2–3 shortlisted vehicles side by side, receive in-app alerts when a wishlisted car drops in price, report stale/fraudulent listings, and book viewing/test-drive appointments in under 3 minutes.
* **For Sellers / Dealerships (Individual Seller & Verified Dealer):** Publish listings rapidly using standardized Master Data templates, showcase active inventory on a public profile, manage test-drive appointments from one centralized dashboard, update availability status (`Available / Reserved / Sold`) in real time, and (stretch) view listing-performance metrics.
* **For Platform Admins:** Enforce marketplace trust through mandatory pre-publication listing moderation (`100%` review gate), a report-triage queue with a 24-hour SLA and audit trail, and central maintenance of Makes, Models, Body Types, Provinces, and Vietnam on-road fee schedules.

---

# Part III — v2.0 Transaction & Trust Vision (Locked 2026-12-14)

## 5. v2.0 Product Vision Statement
> "For **Vietnamese used-car buyers, individual sellers and dealerships** who can find and book a car but still **fear paying a deposit to a stranger, hidden accident/flood history, and slow back-and-forth coordination**, **DriveX** is a **transaction-enabled automotive marketplace web platform** that **adds refundable reservation deposits with escrow, third-party inspection booking, real-time buyer–seller messaging and dealer conversion analytics on top of its verified listing and test-drive core**. Unlike **social-media classifieds and unmoderated marketplaces**, DriveX provides **protected payments, auditable inspection outcomes, and a single trusted workflow from discovery to handover**."

## 6. v2.0 Core Value Proposition
* **For Car Buyers:** Reserve a shortlisted car with a refundable deposit held in escrow, require a third-party inspection before release, message the seller in real time, and see verified inspection status on the listing.
* **For Sellers / Dealerships:** Receive deposits without exposing bank/card data, manage inspection slots, reply to high-intent buyers instantly, and track view → booking → deposit conversion per listing.
* **For Platform Admins:** Verify dealer KYC before deposits are accepted, hold/release/refund escrow with a complete audit trail, resolve disputes within 7 days, and moderate chat abuse.

**v2.0 boundary:** web responsive only (`DEC-15`); native mobile, New Car inventory and EMI financing are deferred to v2.1.
