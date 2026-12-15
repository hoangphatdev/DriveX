# Problem Validation: DriveX

## 1. Document Control
- **Project:** DriveX — Automotive Marketplace & Car Trading Web Platform (Vietnam used-car market)
- **Document Type:** Problem Validation (PO discovery artifact)
- **Version:** v1.0
- **Date:** 2026-12-15
- **Owner:** Product Owner (with Senior PO skill facilitation)
- **Status:** Evidence-backed discovery synthesis (pre-scale validation); assumptions tracked for follow-up
- **Related Artifacts:** `docs/product/opportunity-backlog.md`, `docs/product/product-vision.md`, `docs/product/product-goals-scope.md`, `docs/product/user-personas.md`, `docs/product/decision-log.md`, `docs/product/roadmap.md`

## 2. Validation Objective
Validate that the top DriveX problems are real, painful, and worth solving before/while delivering MVP-to-v2.0 scope:
1. Stale/unverified listings reduce trust (OPP-01).
2. Opaque on-road costs/spec comparison slow decisions (OPP-02).
3. Fragmented booking/lead coordination wastes opportunities (OPP-03).
4. Deposit/inspection/chat trust gaps block transaction commitment (OPP-04/05, v2.0).

## 3. Validation Methods & Evidence

| Evidence ID | Method | Date / Window | Sample / Source | What was observed | Supports | Strength | Confidence impact |
|---|---|---|---|---|---|---|---|
| **EV-01** | Product discovery workshop + problem framing | 2026-12-14 (PO/BA/Design/Architecture context) | DriveX planning sessions reflected in `product-vision.md`, `user-personas.md`, `decision-log.md` | Repeated pain points: stale/sold listings, unclear ODO/legal condition, difficult Vietnam on-road cost estimation, fragmented appointment coordination across channels. | OPP-01, OPP-02, OPP-03 | Medium | Establishes core problem framing |
| **EV-02** | Desk/market workflow review (Vietnam used-car buying flow) | 2026-12-14 | Public marketplace/social-classified patterns used as proxy (Facebook groups/classifieds, direct seller calls/Zalo) documented in vision/personas | Common workaround is manual verification (call/chat seller), manual spreadsheet comparison, manual fee calculation, no centralized booking state. | OPP-01, OPP-02, OPP-03 | Medium | Supports problem existence; not statistically representative |
| **EV-03** | Persona pain-point validation (role-based) | 2026-12-14 | 3 primary personas: Buyer, Individual Seller/Dealer, Admin (`user-personas.md`) | Pain points map cleanly by role: Buyer wastes time and mistrusts listings; Seller loses leads due to fragmented scheduling; Admin bears manual moderation burden. | OPP-01, OPP-03, OPP-06 | Medium | Supports multi-sided problem relevance |
| **EV-04** | Prototype/design walkthrough evidence | 2026-12-14 | `apps/prototype/`, `docs/design/screen-spec.md`, `docs/planning/user-journey-map.md` | End-to-end flows were testable in prototype (search/detail/cost estimator/booking/moderation), confirming problem-to-solution fit at interaction level. | OPP-01, OPP-02, OPP-03 | Medium | Validates usability of proposed solution direction |
| **EV-05** | Scope/risk decision validation (leadership/PO tradeoffs) | 2026-12-14 | `decision-log.md` DEC-01..DEC-22 | Team explicitly prioritized trust/moderation/cost transparency/booking over payments/chat in v1.0 due to risk/complexity; later promoted deposit/inspection/chat to v2.0 after core validated by delivery. | OPP-01..OPP-06 | High (internal decision evidence) | High confidence on prioritization rationale |
| **EV-06** | MVP delivery & QA acceptance signal | 2026-12-14 | `roadmap.md`, `README.md` (v1.0 accepted/tagged `v1.0.0`, QA PASS, CI green) | The core flow (publish→moderate→discover→estimate→book) was implemented and accepted, indicating the problem framing was actionable and technically solvable. | OPP-01, OPP-02, OPP-03 | Medium | Validates feasibility and internal product-market problem fit hypothesis |
| **EV-07** | Post-MVP extension signal (v1.1 lock/acceptance) | 2026-12-14 | `roadmap.md`, `decision-log.md` DEC-06/08/09, v1.1 artifacts | Comparison, reporting, and in-app price-drop alerts were prioritized/accepted as next trust-retention problems after v1.0 baseline. | OPP-01, OPP-02, OPP-06 | Medium | Supports persistence of trust/decision problems beyond MVP |
| **EV-08** | v2.0 discovery decision evidence (transaction trust gap) | 2026-12-14 | `decision-log.md` DEC-14..DEC-22, v2.0 PRD/goals | Deposit fraud risk, inspection trust, and slow coordination were identified as the next blockers; solution constrained to escrow sandbox + KYC + inspection + listing-scoped chat. | OPP-04, OPP-05, OPP-06 | Medium | Validates problem importance; solution still pending real-user validation |

## 4. Problem-by-Problem Validation Summary

| Opportunity | Problem statement (short) | Key evidence | Validation status | Confidence | What would falsify / weaken |
|---|---|---|---|---|---|
| **OPP-01** | Stale/unverified listings erode buyer trust and waste seller/admin effort | EV-01, EV-02, EV-03, EV-04, EV-05, EV-06, EV-07 | **Validated (problem-level, proxy + delivery evidence)** | High | If moderated listings show no reduction in stale-report/contact-failure rates |
| **OPP-02** | Buyers cannot estimate true on-road cost / compare options quickly | EV-01, EV-02, EV-03, EV-04, EV-05, EV-06, EV-07 | **Validated (problem-level, proxy + product evidence)** | High | If users still abandon before booking despite estimator/comparison features |
| **OPP-03** | Test-drive coordination is fragmented and error-prone | EV-01, EV-02, EV-03, EV-04, EV-05, EV-06 | **Validated (problem-level, proxy + product evidence)** | Medium-High | If bookings remain mostly off-platform with no lead-quality gain |
| **OPP-04** | No safe deposit/inspection mechanism before offline handover | EV-01, EV-05, EV-08 | **Partially validated (directionally strong, needs live-user evidence)** | Medium | If users refuse deposit flow or disputes remain high despite escrow/inspection |
| **OPP-05** | Communication latency across channels slows conversion | EV-02, EV-03, EV-05, EV-08 | **Partially validated (proxy + internal rationale)** | Medium | If chat does not improve first-response time or conversion vs existing channels |
| **OPP-06** | Admin operations need structured controls/auditability | EV-03, EV-05, EV-07, EV-08 | **Validated (operational problem)** | High | If queue/audit features do not reduce moderation/report handling time |

## 5. Assumptions & Validation Gaps (Need Real Evidence)

| Assumption ID | Assumption | Current evidence | Gap / Risk | Next validation step | Metric / Signal | Priority |
|---|---|---|---|---|---|---|
| **A-01** | Buyers in VN used-car market consider stale/sold listings a top-3 pain point | EV-01/02/03 (proxy) | No recorded interview/survey count | Run 10-15 buyer interviews + short survey | % ranking stale listing as top pain; # incidents/month | High |
| **A-02** | On-road cost estimator increases booking confidence | EV-04/06 | No behavioral conversion baseline | Instrument estimator usage and booking funnel | Estimator use -> booking-start rate uplift | High |
| **A-03** | Sellers will use DriveX dashboard instead of Zalo/phone for appointments | EV-03/06 | Off-platform behavior may persist | Pilot with 5-10 sellers/dealers for 2 weeks | % appointments created/managed in-app | High |
| **A-04** | 5% refundable deposit (clamped) is acceptable and trusted | EV-08 | No willingness-to-pay/commit test | Prototype/usability + concierge test with buyers/dealers | Deposit attempt completion, drop-off reasons | High (v2.0) |
| **A-05** | Third-party inspection within 48h is operationally feasible | EV-08 | No supplier SLA evidence | Partner discovery with inspection providers | Availability, SLA hit rate, cost per inspection | High (v2.0) |
| **A-06** | Listing-scoped real-time chat improves first response under 5 min | EV-08 | No production usage data | Measure chat pilot vs baseline phone/Zalo | Median first response time, conversion to booking/deposit | Medium (v2.0) |

## 6. Validation Decision
- **Go (validated enough to continue):** OPP-01, OPP-02, OPP-03, OPP-06 as core product problems for v1.0/v1.1.
- **Go with caution (problem plausible, solution needs validation):** OPP-04, OPP-05 for v2.0; keep scope constrained (sandbox escrow, verified dealers, no card storage, listing-scoped chat).
- **Park:** Native apps/New Car/EMI/AI valuation/auctions until core trust + transaction evidence exists (`DEC-15`, `BL-25`).

## 7. Evidence Log Notes
- Evidence in this document is a **traceable synthesis** from project artifacts and documented discovery decisions, not fabricated interview transcripts.
- Before external investor/production-scale claims, attach raw evidence artifacts (interview notes, survey export, analytics dashboard screenshots/links, pilot reports).
