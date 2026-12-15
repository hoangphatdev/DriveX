# Initial Product Opportunity Canvas: DriveX

## 1. Document Control
- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform
- **Document Type:** Initial Product Opportunity Canvas (PO discovery artifact)
- **Version:** v1.0
- **Date:** 2026-12-15
- **Owner:** Product Owner (with Senior PO skill facilitation)
- **Status:** Initial canvas (locked context, validation follow-ups tracked)
- **Related Artifacts:** `docs/product/opportunity-backlog.md`, `docs/product/problem-validation.md`, `docs/product/product-vision.md`, `docs/product/product-goals-scope.md`, `docs/product/user-personas.md`, `docs/product/product-backlog.md`, `docs/product/decision-log.md`, `docs/product/roadmap.md`, `docs/planning/prd.md`

## 2. Canvas (Initial)

| Canvas Block | Content |
|---|---|
| **Opportunity Name** | Trusted, end-to-end used-car marketplace for Vietnam (discovery → booking → trusted transaction) |
| **Target Users / Customers** | Primary: (1) Used-car Buyers in Vietnam (Guest/Registered). (2) Individual Sellers and Verified Dealerships/Showrooms. Secondary: Platform Admin/Moderator. Future non-user actor: External Inspector (v2.0). |
| **Problem / Need** | Buyers face stale/fake listings, unclear ODO/legal condition, and hard-to-calculate Vietnam on-road costs. Sellers/dealers lose leads due to fragmented communication and manual appointment tracking. Admins lack scalable moderation/report/audit controls. In v2.0, trust gaps remain around deposit safety, vehicle condition verification, and real-time coordination. |
| **Current Alternatives / Workarounds** | Facebook groups/Zalo/phone calls, unmoderated classifieds, spreadsheets/notebooks for leads, manual tax/plate-fee calculation, bank-transfer screenshots for deposits, informal inspection photos, manual dispute handling. |
| **Why Now** | The v1.0 core loop is already delivered/accepted (`v1.0.0`) and v1.1 trust/retention scope is locked/accepted, proving the base workflow. The next biggest drop-off is transaction trust and coordination (v2.0 opportunity) before expanding to native apps/financing/new-car inventory. |
| **Proposed Solution (Opportunity Direction)** | A responsive web marketplace with: standardized listings + 100% admin moderation + real-time `Available/Reserved/Sold`; VN on-road cost estimator; booking/appointment management; comparison/reporting/price-drop alerts (v1.1); sandbox escrow deposit, third-party inspection, KYC, dispute audit trail, and listing-scoped real-time chat (v2.0). |
| **Value Proposition** | **Buyers:** find trustworthy cars, know true on-road cost, decide faster, book safely. **Sellers/Dealers:** publish structured inventory, manage leads centrally, convert higher-intent buyers with trust signals. **Admins:** enforce quality/compliance with auditable controls. |
| **Key Assumptions** | A1: Stale/unverified listings are a top buyer pain point. A2: Transparent VN on-road cost improves booking confidence. A3: Sellers will adopt in-app booking over Zalo/phone for tracked leads. A4: Refundable sandbox deposit model is trusted. A5: Inspections can be completed within 48h. A6: Real-time chat improves first response/conversion. |
| **Validation Evidence (Initial)** | EV-01..EV-08 in `problem-validation.md`: discovery workshop, market/workflow proxy review, persona pain mapping, prototype walkthrough, decision-log tradeoffs (DEC-01..22), v1.0 QA/CI acceptance, v1.1/v2.0 scope decisions. Evidence is directionally strong for OPP-01/02/03/06; partial for OPP-04/05. |
| **Metrics / Success Signals** | v1.0: search→estimate→book `<3 min`; 100% moderated public listings; 0 bookings on Sold. v1.1: compare `<2 min`; >=80% reports triaged in 24h with 100% audit; >=30% price-drop alerts opened in 7 days; 0 critical BR regressions. v2.0: >=30% confirmed test drives convert to deposit; 0 escrow release before inspection completed; 100% ledger reconciliation; >=80% deposit-paid listings inspected within 48h; median first chat reply <5 min. |
| **Risks / Constraints** | Trust/fraud risk, payment dispute/compliance risk, KYC/inspection operations dependency, real-time chat moderation, scope creep into native/financing. Constraints: responsive web only (v2.0), sandbox payments only/no PAN-CVV storage, v1 API additive, BR-01..BR-17 continuity. |
| **Dependencies** | Admin master data (makes/models/body/province/fees), moderation operations, seller onboarding/KYC process, sandbox payment gateway, third-party inspection partner workflow, WebSocket infrastructure, QA/DevOps gates. |
| **Out of Scope (Current)** | Native iOS/Android apps, New Car inventory, EMI/auto-loan financing, AI valuation, live auctions, full online vehicle purchase, real card data storage, email/push notification integrations in v1.1 (per decisions). |
| **Open Questions** | What is the real stale-listing/contact-failure rate today? What deposit amount optimizes trust vs conversion? Can inspection partners meet 48h SLA at target cost? Will dealers/sellers respond in-chat fast enough? What KYC evidence is minimum viable for dealer verification? |
| **Next Experiments / Validation Plan** | 1) Buyer/seller interviews (10-15 each) + survey on top pains. 2) Instrument estimator/compare/booking funnel in product analytics. 3) Pilot 5-10 dealers for appointment workflow adoption. 4) Concierge deposit+inspection pilot (sandbox) with verified dealers. 5) Measure chat first-response SLA in pilot. 6) Track moderation/report SLA and dispute aging. |
| **Decision / Recommendation** | **Proceed** with locked v1.0/v1.1 foundation and v2.0 Option A (deposit/escrow, inspection, KYC/dispute, listing chat, dealer funnel) under strict constraints. Do not expand to v2.1 items until A1-A6 validation signals are collected. |
| **Owner / Review Date** | PO owner: Repository owner. Next review: after v2.0 design/architecture delta or first pilot evidence checkpoint (2026-12-21). |
```

## 3. Opportunity -> Solution Mapping (Traceability)

| Opportunity | Canvas Problem | Solution Slice | Product/Planning Trace |
|---|---|---|---|
| OPP-01 | Stale/unverified listings | Standardized listing + moderation + lifecycle | `BL-02..BL-06`,`BL-13`; `BR-01..BR-05`,`BR-10`,`BR-14`,`BR-15`; `US-03..US-06`,`US-13`,`US-16`,`US-17` |
| OPP-02 | Cost/spec opacity | Search/filter/detail + estimator + compare + alerts | `BL-07..BL-09`,`BL-12`,`BL-14`; `BR-06`,`BR-12`,`BR-13`,`BR-16`; `US-07..US-09`,`US-15`,`US-18` |
| OPP-03 | Fragmented booking | Booking + seller dashboard + sale cascade | `BL-09`,`BL-10`; `BR-07`,`BR-08`; `US-11`,`US-12` |
| OPP-04 | Deposit/condition trust gap | Escrow deposit + inspection + KYC/dispute | `BL-20..BL-22`; `BR-18..BR-20`,`BR-22`; `US-20..US-22`,`US-24` |
| OPP-05 | Slow coordination | Listing-scoped real-time chat | `BL-23`; `BR-21`; `US-23` |
| OPP-06 | Admin governance burden | Master data, moderation/report queue, audit trail | `BL-02`,`BL-05`,`BL-13`,`BL-22`; `BR-05`,`BR-10`,`BR-15`,`BR-22`; `US-13`,`US-14`,`US-17`,`US-24` |
