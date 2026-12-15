# Opportunity Backlog: DriveX

## 1. Document Control
- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform (Vietnam used-car market)
- **Document Type:** Product Opportunity Backlog (PO discovery artifact)
- **Version:** v1.0
- **Date:** 2026-12-15
- **Owner:** Product Owner (with Senior PO skill facilitation)
- **Status:** Drafted from current project context; ready for PO review
- **Upstream / Related Artifacts:** `docs/product/product-vision.md`, `docs/product/product-goals-scope.md`, `docs/product/user-personas.md`, `docs/product/feature-list.md`, `docs/product/product-backlog.md`, `docs/product/decision-log.md`, `docs/product/roadmap.md`, `docs/planning/prd.md`

## 2. Purpose
This backlog captures candidate customer/business problems (opportunities) considered for DriveX before and across release planning. It explains **which problems were evaluated**, **why they matter**, and **how they map to product decisions/releases**. It complements the delivery-focused `product-backlog.md` (which tracks solution backlog items `BL-*`).

## 3. Scoring Rubric
- **Evidence Strength:** `High` (direct field evidence), `Medium` (proxy/desk + product signals), `Low` (assumption only)
- **Pain Severity / Business Value:** `High / Medium / Low`
- **Confidence:** `High / Medium / Low`
- **Reach:** Estimated share of target users affected (`High / Medium / Low`)
- **Decision:** `Selected`, `Selected (Later Release)`, `Explore`, `Parked`

## 4. Candidate Opportunity Backlog (>=3 Candidate Problems)

| Opp ID | Candidate Problem (Opportunity) | Affected Users | Current Workaround / Pain Evidence (Summary) | Impact if Unsolved | Opportunity Hypothesis | Proposed Direction | Evidence Strength | Severity | Reach | Confidence | Decision | Release / Traceability |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **OPP-01** | Used-car listings are stale, inconsistent, or untrustworthy (bait-and-switch, sold cars still shown, unclear ODO/legal/photos). | Car Buyers, Sellers/Dealers, Platform Admin | Buyers verify availability manually via calls/messages; sellers repost unstructured ads; admins review manually. Proxy evidence: Vietnam social/classified used-car flows and DriveX discovery synthesis (`product-vision`, personas). | Wasted buyer time, distrust, low-quality leads, reputational risk for platform. | If DriveX standardizes listing data and enforces 100% admin moderation + real-time status, buyers will trust listings and contact only available cars. | Standardized listing schema, photo/spec validation, mandatory moderation, lifecycle states (`Available/Reserved/Sold`). | Medium | High | High | High | **Selected** | v1.0 (`DEC-01`,`DEC-02`) → `BL-02..BL-06`,`BL-13`; `BR-01..BR-05`,`BR-10`; `US-03..US-06`,`US-13`,`US-14` |
| **OPP-02** | Buyers cannot quickly understand true affordability because Vietnam on-road costs and key specs are opaque and hard to compare. | Car Buyers (Guest/Registered), Sellers | Buyers manually calculate transfer tax/plate/fees by province and compare cars in spreadsheets/tabs. Proxy evidence: persona pain points + v1.0/v1.1 goals. | Budget miscalculation, decision delay, drop-off before booking, lower conversion. | If DriveX shows transparent specs and a province-based on-road cost estimator (and later side-by-side comparison), buyers can decide and book within minutes. | VN on-road cost estimator, structured specs, search/filter, comparison, price-drop alerts. | Medium | High | High | High | **Selected** | v1.0 (`DEC-02`) → `BL-07..BL-09`; v1.1 (`DEC-06`) → `BL-12`,`BL-14`; `BR-06`,`BR-12`,`BR-13`,`BR-16`; `US-07..US-09`,`US-15`,`US-18` |
| **OPP-03** | Test-drive/viewing coordination is fragmented across calls/Zalo/notebooks, causing missed or conflicting appointments. | Buyers, Individual Sellers, Dealerships | Phone/Zalo/manual calendars; no shared status; sellers forget updates. Proxy evidence: personas + workflow mapping. | Missed leads, double-booking/no-show risk, poor buyer experience, slower sales cycle. | If DriveX provides in-platform booking with availability guards and a seller appointment dashboard, lead handling becomes trackable and faster. | Booking flow on `Available` listings, appointment state machine, seller dashboard, auto-cancel on `Sold`. | Medium | High | High | Medium | **Selected** | v1.0 (`DEC-02`) → `BL-09`,`BL-10`; `BR-07`,`BR-08`; `US-11`,`US-12` |
| **OPP-04** | Buyers hesitate to commit because there is no trusted way to reserve a car or verify condition before offline handover. | Buyers, Dealers, Platform Admin | Cash/bank-transfer screenshots to strangers; informal inspections; disputes handled manually. Proxy evidence: v2.0 decision framing (`DEC-14..17`). | Lost high-intent deals, fraud exposure, unresolved disputes, weak platform trust. | If DriveX offers refundable escrow deposits gated by verified dealers and third-party inspection results, buyers will commit safely and disputes will be auditable. | Sandbox deposit + escrow ledger, inspection booking/result, KYC gate, admin dispute console. | Medium | High | Medium | Medium | **Selected (Later Release)** | v2.0 (`DEC-14..17`,`DEC-19..22`) → `BL-20..BL-22`; `BR-18..BR-20`,`BR-22`; `US-20..US-22`,`US-24` |
| **OPP-05** | Buyer-seller communication is slow and scattered, reducing response speed for high-intent leads. | Buyers, Sellers/Dealers | Zalo/phone/SMS; context lost across channels; no listing-scoped history. Proxy evidence: v1.1 deferral and v2.0 promotion (`DEC-07`,`DEC-18`). | Slow first response, lower conversion, poor coordination before visit/deposit. | If DriveX provides listing-scoped real-time chat, buyers get faster answers and dealers convert more high-intent leads. | Real-time WebSocket chat scoped to listing, moderation/abuse guard, closed on `Sold`. | Medium | Medium | Medium | Medium | **Selected (Later Release)** | v2.0 (`DEC-18`) → `BL-23`; `BR-21`; `US-23` |
| **OPP-06** | Platform operators lack scalable controls for fraud/report handling and catalog/fee accuracy. | Platform Admin, Buyers, Sellers | Spreadsheet/chat moderation, no SLA/audit trail, manual fee/catalog updates. Proxy evidence: admin persona + v1.1 trust goals. | Slow moderation, inconsistent decisions, stale fee data, compliance/quality risk. | If admins get structured moderation/report queues and master-data controls with audit trails, marketplace quality can scale with lower risk. | Admin moderation queue, master data/fees, report triage SLA/audit, KYC/escrow console. | Medium | High | Medium | High | **Selected** | v1.0/v1.1/v2.0 → `BL-02`,`BL-05`,`BL-13`,`BL-22`; `BR-05`,`BR-10`,`BR-15`,`BR-22`; `US-13`,`US-14`,`US-16`,`US-17`,`US-24` |

## 5. Prioritization Outcome
- **Selected for v1.0 (core):** OPP-01, OPP-02, OPP-03, OPP-06 (foundation/moderation slice).
- **Selected for v1.1 (optimization):** OPP-01 trust extension (reporting), OPP-02 decision/retention extension (comparison, price-drop alerts), OPP-06 triage hardening.
- **Selected for v2.0 (transaction trust):** OPP-04, OPP-05, OPP-06 governance extension.
- **Not selected now (beyond current locked scope):** native apps, New Car inventory, EMI/financing, AI valuation, live auctions (`DEC-04`,`DEC-15`, `BL-25`).

## 6. Notes & Assumptions
- This backlog is grounded in the current DriveX product artifacts and decision log. It is not a claim of completed large-scale field research.
- Problem validation evidence and confidence levels are detailed in `docs/product/problem-validation.md`.
- Any new opportunity outside the locked scope requires a new PO decision-log entry.
