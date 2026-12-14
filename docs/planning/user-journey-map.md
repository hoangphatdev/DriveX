# User Journey Maps: DriveX

> **Scope Alignment:** Mapped strictly to locked `v1.0` MVP workflows across `SCR-01`–`SCR-09`, `MODAL-01`–`MODAL-03`, and Business Rules `BR-01`–`BR-12` in `docs/planning/prd.md`.

---

## 1. Journey Map 1 — Car Buyer (End-to-End Discovery to Test Drive)

- **Actor:** Car Buyer — Guest transitioning to Registered Buyer (e.g., *Minh Tuan Nguyen*, 31, HCMC, budget 450–700M VNĐ).
- **Scenario:** Searching for a verified used car in Vietnam within budget, calculating true regional on-road ownership costs, shortlisting favorites, and scheduling a test-drive appointment in under 3 minutes (`Goal 1`).

| Stage | 1. Discovery & Multi-Criteria Filtering | 2. Evaluation & On-Road Cost Check | 3. Wishlist & Test-Drive Scheduling | 4. Confirmation & Offline Viewing Outcome |
| :--- | :--- | :--- | :--- | :--- |
| **User Actions** | Opens DriveX (`SCR-01`), enters keyword, selects Make (*Mazda*), dependent Model (*CX-5*), Body Type, Price Range (`500M–800M VNĐ`), Max ODO, and Province (*Ho Chi Minh City*), and sorts results. | Clicks `CarCard` to open Vehicle Detail (`SCR-02`); inspects 3–15 photos (`COMP-08`), standardized specs (`COMP-05`), legal/inspection box, Seller badge (`SCR-03`), and selects target registration Province in `OnRoadCalculator` (`COMP-06`). | Clicks **Save to Wishlist** or **Book Test Drive**. If Guest, registers/logs in as `Buyer` (`SCR-04`) and returns to `SCR-02`. Selects future date, time slot, and confirms phone in `MODAL-01` on an `Available` car. | Tracks appointment status (`Pending` → `Confirmed` / `Declined` / `Cancelled`) in Buyer Dashboard (`SCR-05`); visits Seller address for offline inspection & test drive. |
| **Touchpoints** | `SCR-01` (`COMP-01`, `COMP-02` Filter Sidebar, `COMP-03` CarCard) | `SCR-02` (`COMP-04` StatusBadge, `COMP-05`, `COMP-06`, `COMP-08`), `SCR-03` Storefront | `SCR-04` Auth/Register, `MODAL-01` (`COMP-07` TestDriveModal) | `SCR-05` Buyer Dashboard (*Wishlist* & *My Appointments* tabs) |
| **Thoughts & Feelings** | _"Finally I don't have to scroll past cars that were already sold weeks ago."_ | _"Seeing the exact 2% transfer tax and regional plate fee in VNĐ helps me verify my true budget immediately."_ | _"Booking a slot takes seconds without calling five showrooms or losing my place after login."_ | _"If the car sells before my appointment, at least I know immediately instead of wasting a trip across the city."_ |
| **Pain Points / Risks** | Empty search dead-ends; inconsistent prices or hidden sold cars polluting results. | Confusion over whether a `Reserved` car can still be booked; unclear legal/inspection validity. | Duplicate accidental submissions; Guest losing vehicle context during sign-in; non-Buyer role confusion. | Wasted commute if a car sells while an appointment is `Pending` or `Confirmed`. |
| **System Opportunities (`BR` / `NFR`)** | Exclude `Draft`/`Pending`/`Rejected`/`Sold` (`BR-01`); `< 500ms` filter response (`NFR-01`); one-click Reset Filters (`FR-06`). | Live Master Data fee calculation (`BR-06`); exact `tabular-nums` VND (`BR-12`); clear `Available`/`Reserved` status (`COMP-04`). | Preserve return target on login; enforce `Available`-only booking & max 1 active booking per car (`BR-07`); Wishlist retains `Sold` badge (`BR-11`). | Auto-cancel `Pending` & `Confirmed` bookings with `"Vehicle has been sold"` reason (`BR-08`); Buyer can cancel active booking anytime (`FR-09`). |

---

## 2. Journey Map 2 — Seller / Dealership (Listing Creation to Sale Closure)

- **Actor:** Individual Seller (e.g., *Thao Vy Pham*, Da Nang, max 3 `Available` cars) & Verified Dealership Manager (e.g., *Hoang Nam Tran*, Hanoi, unlimited inventory).
- **Scenario:** Creating a standardized used-car listing, passing 100% Admin moderation, managing incoming buyer test-drive leads, and closing the offline sale cleanly (`Goal 2` & `Goal 3`).

| Stage | 1. Standardized Listing Creation | 2. Admin Moderation & Go-Live | 3. Lead & Appointment Handling | 4. Reservation & Sale Closure |
| :--- | :--- | :--- | :--- | :--- |
| **User Actions** | Registers as Individual Seller or Dealership (`SCR-04`), opens Seller Dashboard (`SCR-06`), clicks **+ Post New Car** (`SCR-07`), fills Master Data specs, uploads 3–15 real photos (`JPG/PNG/WEBP <= 5MB`), saves `Draft` or clicks **Submit for Review**. | Monitors `Pending Approval` in `SCR-06`. If `Rejected`, reads Admin feedback banner, edits specs/photos (`SCR-07`), and resubmits. Once `Available`, edits minor description typos directly or critical fields (triggering re-review). | Opens *Incoming Test-Drive Leads* tab (`SCR-06`), reviews Buyer name, phone, requested date/slot, and note; clicks **Confirm**, **Decline** (entering reason in `MODAL-02`), or **Mark Completed** after the visit. | Updates car status to `Reserved` after offline deposit, then **Mark Sold** (`MODAL-03`) upon sale completion; inspects public `SCR-03` Storefront. |
| **Touchpoints** | `SCR-04`, `SCR-06` KPI Strip, `SCR-07` Listing Form (`COMP-08`) | `SCR-06` Inventory Tab, `SCR-08` Admin Moderation Queue, `MODAL-02` | `SCR-06` Appointments Tab (`COMP-04`, `COMP-09`), `MODAL-02` | `SCR-06` Status Controls (`COMP-09`), `MODAL-03` Sold Confirmation, `SCR-03` |
| **Thoughts & Feelings** | _"Dependent Make → Model dropdowns and clear photo counters save me from formatting errors."_ | _"Knowing exactly why a listing was rejected lets me fix the ODO photo right away."_ | _"Every buyer inquiry is structured in one dashboard instead of scattered across Zalo and notebooks."_ | _"Marking the car Sold immediately stops new inquiries and notifies waiting buyers automatically."_ |
| **Pain Points / Risks** | Losing partially entered forms; hitting unexpected quota caps for individual sellers; accidentally unpublishing an `Available` car. | Re-moderation confusion when editing minor text vs. price/ODO; stalled listings without reason. | Missing context on why a lead was declined; managing appointments on cars already sold. | Buyers still showing up for confirmed/pending visits after vehicle handover. |
| **System Opportunities (`BR` / `NFR`)** | Support `Draft` saving (`FR-04`); enforce `1990`–current year & `3–15` photo validation (`BR-02`); enforce 3-car `Available` cap for Individual Sellers (`BR-03`). | Mandatory rejection reason (`BR-05`); re-trigger `Pending Approval` ONLY on critical field edits (`BR-04`); disallow `Draft` revert on live cars. | Enforce mandatory decline reason (`BR-05`); clear Buyer contact & slot details (`FR-10`). | Atomic `Sold` transition (`NFR-04`): hide from search (`BR-01`), lock spec/price edits (`BR-04`), auto-cancel `Pending` & `Confirmed` bookings (`BR-08`). |

---

## 3. Journey Map 3 — Platform Admin (Moderation & Master Data Governance)

- **Actor:** Platform Administrator / Moderator (e.g., *Lan Anh Le*, DriveX Operations).
- **Scenario:** Maintaining 100% listing quality through pre-publication inspection and keeping Vietnam vehicle catalogs and regional fee schedules up to date (`Goal 2`).

| Stage | 1. Moderation Queue Triage | 2. Full Listing Inspection | 3. Approval / Rejection Decision | 4. Master Data & Vietnam Fee Maintenance |
| :--- | :--- | :--- | :--- | :--- |
| **User Actions** | Logs into `SCR-08` Moderation Queue, checks pending badge count, and filters queue by `Pending Approval`. | Opens Inspection Drawer (`SCR-08`) to verify all 3–15 photos, Make/Model/Year/ODO/Price consistency, and legal/inspection text. | Clicks **Approve** (publishing to `Available`) or **Reject** (entering specific actionable feedback in `MODAL-02`). | Navigates to `SCR-09`, adds/activates/deactivates `Makes`, `Models`, `Body Types`, and updates regional `Provinces` & Vietnam fee parameters. |
| **Touchpoints** | `COMP-01` Navbar Badge, `SCR-08` Queue Table (`COMP-10`) | `SCR-08` Inspection Slide-Over Drawer | `SCR-08` Actions, `MODAL-02` Reason Modal | `SCR-09` Master Data & Vietnam Fee Console (`COMP-10`) |
| **System Opportunities (`BR`)** | Default filter to `Pending Approval`; enforce `403 Forbidden` against non-Admins (`BR-09`, `NFR-03`). | Single-drawer view of all specs, photos, and seller type (`FR-11`). | Enforce mandatory rejection reason (`BR-05`) and Individual Seller 3-car quota check (`BR-03`). | Enforce soft-deactivation (`Active`/`Inactive`, no hard-delete) (`BR-10`); immediately propagate fee updates to `SCR-02` (`BR-06`). |

---

## 4. v1.1 Journey Delta — Car Buyer (Decision, Retention & Trust)

- **Actor:** Registered Buyer (same persona, now in repeat-visit mode).
- **Scenario:** Compare shortlisted cars, return after a price drop, and flag a stale/fraud listing — goals G1, G3, G2 (`BR-13`, `BR-16`, `BR-14`).

| Stage | 5. Shortlist & Compare | 6. Price-Drop Re-Engagement | 7. Trust Reporting |
| :--- | :--- | :--- | :--- |
| **User Actions** | Selects 2–3 `Available`/`Reserved` cars from Wishlist/search and opens the comparison view with one shared province. | Sees a badge on a wishlisted car whose price was approved lower; opens the alert and returns to the listing. | Submits a report with a mandatory category and optional note when a listing looks already sold or misrepresented. |
| **Touchpoints** | Comparison view (`BR-13`, `FR-13`) — screen ID to be assigned by Design Skill | In-app notification + Wishlist badge (`BR-16`, `FR-16`) | Report form on public listing (`BR-14`, `FR-14`) |
| **Thoughts & Feelings** | _"Finally I can line up ODO, year and real on-road cost in one place instead of three tabs."_ | _"The car I liked just dropped in price — I can act today."_ | _"I can flag a bait listing without calling anyone."_ |
| **Pain Points / Risks** | A compared car sells mid-review; >3 selections; inconsistent province assumptions. | Alert fatigue from duplicate changes; alert on a `Sold` listing. | Duplicate reports; free-text-only reports that cannot be triaged. |
| **System Opportunities** | `BR-13`: 2–3 public listings, shared-province `BR-06` estimate, `Sold` badge + disabled booking; `NFR-07 < 500ms`. | `BR-16`: post-approval generation, dedupe, deep link; `NFR-08 ≤60s`; `BR-11` Sold label retained. | `BR-14`: mandatory category, one open report per buyer+listing; `BR-15` Admin SLA ≤24h. |

---

## 5. v1.1 Journey Delta — Seller / Dealership

- **Actor:** Individual Seller and Verified Dealer, managing an already-live listing.

| Stage | 5. Report Outcome & Price Change | 6. Performance Review *(stretch)* |
| :--- | :--- | :--- |
| **User Actions** | Reads the Admin outcome reason on a reported listing; edits Asking Price, which re-enters `Pending Approval`; after approval the car returns to `Available`. | Reviews per-listing view and booking-conversion counts. |
| **Touchpoints** | Listing row/banner (`BR-15`), edit form (`BR-04`), alert trigger (`BR-16`) | Metrics view (`BR-17`, `FR-17`) |
| **Thoughts & Feelings** | _"I know exactly why it was flagged, and my price correction is back online quickly."_ | _"I can focus on the cars that actually generate visits."_ |
| **Pain Points / Risks** | Confusion if a price edit stayed live without review; no visibility into report outcome. | Viewer PII leakage; metrics delivered before Must-Haves pass. |
| **System Opportunities** | `BR-04` critical-field re-moderation (Price included); `BR-15` reason surfaced; `BR-16` alert only after approval. | `BR-17` aggregated counts only; `BL-18` stretch gate. |

---

## 6. v1.1 Journey Delta — Platform Admin (Report Triage)

- **Actor:** Platform Administrator / Moderator.

| Stage | 5. Report Queue Triage | 6. Resolution & Audit |
| :--- | :--- | :--- |
| **User Actions** | Opens the report queue alongside the moderation queue; reviews reason category, note, and target listing within the 24h SLA. | Chooses `Dismiss`, `Requeue for moderation`, or `Reject listing` (mandatory reason); the outcome is recorded. |
| **Touchpoints** | Report queue (`BR-14`, `BR-15`) | Resolution action + audit trail (`BR-05`, `BR-10`) |
| **Thoughts & Feelings** | _"Reports are structured, so I can decide fast instead of chasing context."_ | _"Every decision is traceable, and the Seller sees the reason."_ |
| **Pain Points / Risks** | Duplicate reports flooding the queue; reports on non-public listings. | Blank reasons; hard-deleting a listing to 'solve' a report. |
| **System Opportunities** | `BR-14` duplicate guard & public-only scope; `BR-15` SLA clock and audit entry; `BR-10` no hard-delete. | `BR-05` mandatory reason path reused; `NFR-03` admin-only `403`. |

---

## 7. v2.0 Journey Delta — Car Buyer (Deposit, Inspection & Chat)

- **Actor:** Registered Buyer; verified-dealer listings only for deposits.

| Stage | 8. Deposit Hold | 9. Inspection & Trust | 10. Chat, Release/Refund Outcome |
| :--- | :--- | :--- | :--- |
| **User Actions** | Pays sandbox deposit (5%, clamped) on a verified dealer's car; sees reserved-hold badge and 48h countdown. | Books inspection slot; receives structured result and trust badge. | Chats in real time with the dealer; after `COMPLETED`, handover proceeds offline and admin releases escrow — or requests refund with reason on failure/expiry. |
| **Touchpoints** | Listing detail deposit action (`BR-18`) | Inspection booking + result view (`BR-20`) | Listing chat thread (`BR-21`), deposit status (`BR-19`) |
| **Thoughts & Feelings** | _"My money is held by the platform, not sent to a stranger's account."_ | _"I see accident/flood findings before I commit the rest offline."_ | _"Answers come in minutes inside the listing, not across Zalo threads."_ |
| **Pain Points / Risks** | Deposit amount confusion; double charge on retry; dealer not yet verified. | Inspector delay beyond 48h; ambiguous `FAILED` severity. | Release attempted before completion; dispute without evidence. |
| **System Opportunities** | Idempotent hold + cap (`BR-18`, `NFR-11`); expiry auto-refund. | 48h SLA clock from `HELD` (OBJ-11); badge only on `COMPLETED`. | Release guard (`BR-19`); reasoned refund; chat p95 <1s (`NFR-12`). |

---

## 8. v2.0 Journey Delta — Seller / Dealership (KYC, Deposit & Funnel)

| Stage | 7. KYC Verification | 8. Deposit & Inspection Coordination | 9. Chat & Funnel Review |
| :--- | :--- | :--- | :--- |
| **User Actions** | Submits dealer documents; fixes deficiencies after a reasoned rejection. | Accepts held deposits on own listings; presents the car for inspection; follows result. | Replies in listing threads; reviews view → booking → deposit funnel per listing. |
| **Touchpoints** | KYC submission (`BR-22`) | Deposit/inspection status (`BR-18`, `BR-20`) | Chat (`BR-21`), analytics (`FR-23`) |
| **Thoughts & Feelings** | _"One verification unlocks deposits without card handling."_ | _"The car is held and the inspection is scheduled — no-shows drop."_ | _"I can see which listings actually convert to money held."_ |
| **Pain Points / Risks** | KYC rejection loops; unverified dealer blocked at checkout. | Inspection no-show/failure; hold expiry before attendance. | Abusive chat; funnel data disputes. |
| **System Opportunities** | Audit + mandatory reject reason (`BR-22`). | Hold expiry/refund path (`BR-19`); structured result (`BR-20`). | Participant-only threads (`BR-21`); aggregated funnel, no PII (`BR-17`). |

---

## 9. v2.0 Journey Delta — Platform Admin (KYC, Escrow & Disputes)

| Stage | 7. KYC Review | 8. Escrow & Dispute Decisions | 9. Chat Moderation |
| :--- | :--- | :--- | :--- |
| **User Actions** | Reviews dealer documents; verifies or rejects with reason. | Releases only after `COMPLETED`; refunds with reason; works disputes within 7 days. | Reads flagged threads, applies limits/removals with audit note. |
| **Touchpoints** | KYC console (`FR-22`) | Escrow/dispute console (`FR-19`) | Chat moderation (`FR-21`) |
| **Thoughts & Feelings** | _"Only legitimate showrooms can take buyer money."_ | _"Every đồng has a ledger entry I can defend."_ | _"Abuse is visible in context, inside the listing thread."_ |
| **Pain Points / Risks** | Forged documents; queue backlog vs 48h holds. | Double-release races; gateway webhook duplicates. | Off-platform scam attempts inside chat. |
| **System Opportunities** | Append-only audit (`NFR-14`). | Exactly-once webhook + concurrency guard (`NFR-11`, `NFR-13`). | Moderation read access + rate limits (`BR-21`). |
