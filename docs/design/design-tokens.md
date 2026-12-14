# Design Tokens: DriveX

> **Theme Direction:** Clean Trustworthy Light Mode (`#F8FAFC` canvas, `#FFFFFF` elevated surfaces, Deep Automotive Navy `#1E3A8A` primary accent, and semantic automotive lifecycle colors).

---

## 1. Color System

### A. Brand & Surface Tokens
| Token Name | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--color-primary-600` | `#1E3A8A` | Primary CTAs (*Book Test Drive*, *Submit for Review*, *Approve*), active nav & focus highlights |
| `--color-primary-700` | `#172554` | Primary button hover/pressed state |
| `--color-primary-50` | `#EFF6FF` | Subtle active tab backgrounds, informational callouts |
| `--color-accent-600` | `#0284C7` | Secondary interactive links (Seller Storefront link, spec highlights) |
| `--color-bg-canvas` | `#F8FAFC` | Main page background across Desktop & Mobile Web |
| `--color-bg-surface` | `#FFFFFF` | Car cards, filter sidebar, modals, estimator panel, data tables |
| `--color-bg-subtle` | `#F1F5F9` | Table headers, secondary card footers, spec pill backgrounds |
| `--color-border-subtle` | `#E2E8F0` | Card borders, table dividers, input outlines |
| `--color-border-strong` | `#CBD5E1` | Input hover borders, divider emphasis |

### B. Text Hierarchy Tokens
| Token Name | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--color-text-primary` | `#0F172A` | Vehicle titles, asking prices (VND), section headings |
| `--color-text-secondary` | `#475569` | Technical specs (ODO, Year, Transmission, Fuel, Province), descriptions |
| `--color-text-muted` | `#94A3B8` | Input placeholders, disabled CTA labels, reference disclaimers, timestamps |

### C. Automotive Listing Lifecycle Tokens
| Token Name | Background | Text | Border | Domain State Mapping |
| :--- | :--- | :--- | :--- | :--- |
| `--status-available` | `#DCFCE7` | `#166534` | `#BBF7D0` | `Available` — Admin-approved & open for test-drive booking |
| `--status-reserved` | `#FEF3C7` | `#92400E` | `#FDE68A` | `Reserved` — Hold/deposit in progress offline; still viewable & bookable with notice |
| `--status-sold` | `#F1F5F9` | `#475569` | `#CBD5E1` | `Sold` — Hidden from default search; booking disabled (`0%` new bookings) |
| `--status-pending` | `#DBEAFE` | `#1E40AF` | `#BFDBFE` | `Pending Approval` — Awaiting mandatory Admin moderation review |
| `--status-rejected` | `#FEE2E2` | `#991B1B` | `#FECACA` | `Rejected` — Moderation failed; displays Admin rejection reason to Seller |
| `--status-draft` | `#F3F4F6` | `#374151` | `#E5E7EB` | `Draft` — Saved privately by Seller before submission |

### D. Appointment & Master Data Semantic Tokens
| Token Name | Background | Text | Border | Domain State Mapping |
| :--- | :--- | :--- | :--- | :--- |
| `--appt-pending` | `#DBEAFE` | `#1E40AF` | `#BFDBFE` | `Pending` — Awaiting Seller confirmation |
| `--appt-confirmed` | `#DCFCE7` | `#166534` | `#BBF7D0` | `Confirmed` — Scheduled viewing/test drive |
| `--appt-declined` | `#FEE2E2` | `#991B1B` | `#FECACA` | `Declined` — Rejected by Seller (displays mandatory reason) |
| `--appt-completed` | `#CCFBF1` | `#115E59` | `#99F6E4` | `Completed` — Viewing/test drive finished |
| `--appt-cancelled` | `#F1F5F9` | `#475569` | `#CBD5E1` | `Cancelled` — Cancelled by Buyer or auto-cancelled when vehicle turns `Sold` |
| `--master-active` | `#DCFCE7` | `#166534` | `#BBF7D0` | `Active` — Selectable in listing form, filters, and cost estimator |
| `--master-inactive` | `#F1F5F9` | `#64748B` | `#CBD5E1` | `Inactive` — Soft-deactivated; preserved for historical listings only |

---

## 2. Typography Scale & Numeric Rules
* **Primary Font Family:** `Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
* **Numeric Alignment Rule:** `font-variant-numeric: tabular-nums` is **MANDATORY** for all VND currency amounts, ODO (`km`) readings, manufacturing years, and itemized On-Road Cost Estimator rows.
* **VND Price Display Convention:**
  * **Listing Cards (`CarCard`):** Compact Vietnamese readability format (`685 triệu ₫` for `< 1 billion VND`, `1,15 tỷ ₫` for `>= 1 billion VND`).
  * **Vehicle Detail (`SCR-02`) & On-Road Cost Estimator (`COMP-06`):** Exact full VND format with thousand separators (`685.000.000 ₫`, `1.150.000.000 ₫`).
* **Scale Definition:**
  * `H1 (Page Title)`: `28px / 36px`, Weight `700`, Tracking `-0.02em`
  * `H2 (Section / Car Detail Title)`: `22px / 30px`, Weight `700`, Tracking `-0.015em`
  * `H3 (Card Title / Modal Header)`: `17px / 24px`, Weight `600`
  * `Price Display (Card)`: `20px / 28px`, Weight `700`, Color `--color-primary-600`
  * `Price Display (Detail)`: `26px / 34px`, Weight `700`, Color `--color-primary-600`
  * `Body Base`: `14px / 22px`, Weight `400`
  * `Label / Control`: `13px / 18px`, Weight `500`
  * `Spec Caption / Badge`: `12px / 16px`, Weight `500`

---

## 3. Spacing, Radius & Elevation
* **Spacing Grid:** Base `4px` unit (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `48px`). Spacious card padding (`20px`) and grid gaps (`24px`) support easy scanning on marketplace feeds.
* **Border Radius:**
  * `Inputs / Buttons / Dropdowns`: `8px`
  * `Car Cards / Surface Panels / Modals`: `12px`
  * `Status Badges / Spec Pills / Role Pills`: `9999px` (Full pill)
* **Elevation:**
  * `Card Default`: `0 1px 3px rgba(15, 23, 42, 0.08)`
  * `Card Hover`: `0 10px 15px -3px rgba(15, 23, 42, 0.10)`
  * `Modal / Drawer`: `0 20px 25px -5px rgba(15, 23, 42, 0.15)`

---

## 4. Responsive Breakpoints
* **Mobile Web (`375px` / `< 768px`):** Single-column spacious card feed, slide-over filter drawer, stacked gallery & spec table, sticky bottom action bar on `SCR-02` for *Book Test Drive*.
* **Tablet (`768px – 1023px`):** 2-column car grid, collapsible filter drawer.
* **Desktop (`1440px` / `>= 1024px`, max container `1280px`):** Persistent `280px` left filter sidebar + 2–3 column spacious `CarCard` grid; 65%/35% two-column layout on `SCR-02`.

---

## 5. v1.1 Additive Tokens (Design Delta — Specification Only)

> All v1.0 tokens above remain unchanged. These tokens serve the v1.1 comparison, reporting and retention flows (`BR-13`–`BR-16`). The prototype is intentionally **not** updated in this release; tokens are documentation-only until implementation.

| Token Name | Value | Usage / Domain Mapping |
| :--- | :--- | :--- |
| `--status-report-open` | bg `#FEF3C7` · text `#92400E` · border `#FDE68A` | Report `Open` in Admin queue (`BR-14`) |
| `--status-report-resolved` | bg `#DCFCE7` · text `#166534` · border `#BBF7D0` | Report `Resolved` with audit trail (`BR-15`) |
| `--color-alert-unread` | `#1E3A8A`, indicator dot `#0284C7` | Unread in-app price-drop badge (`BR-16`) |
| `--color-price-drop` | `#059669` | New lower price (`old → new`) in alert and comparison delta |
| `--comparison-divider` | `#E2E8F0` | Column separators in the 2–3 vehicle comparison table |
| `--comparison-sold-overlay` | `#F1F5F9` / `#475569` | `Sold` column treatment with disabled booking (`BR-13`) |

**Unchanged rules reaffirmed:** Inter family; `tabular-nums` mandatory for VND/ODO/year/cost; compact VND on cards vs exact VND on detail/estimator; 4px spacing grid; `8px` controls / `12px` panels / `9999px` pills; 1440px & 375px responsive targets (`NFR-09`).

---

## 6. v2.0 Additive Tokens (Specification Only)

> All tokens above remain unchanged. These tokens serve deposit/escrow, inspection, KYC and chat flows (`BR-18`–`BR-22`). No prototype update in this release.

| Token Name | Value | Usage / Domain Mapping |
| :--- | :--- | :--- |
| `--status-deposit-held` | bg `#FEF3C7` · text `#92400E` · border `#FDE68A` | Deposit `HELD` + 48h countdown (`BR-18`) |
| `--status-deposit-released` | bg `#DCFCE7` · text `#166534` · border `#BBF7D0` | Escrow `RELEASED` (`BR-19`) |
| `--status-deposit-refunded` | bg `#F1F5F9` · text `#475569` · border `#CBD5E1` | Escrow `REFUNDED` (`BR-19`) |
| `--status-inspection-scheduled` | bg `#DBEAFE` · text `#1E40AF` · border `#BFDBFE` | Inspection `SCHEDULED` (`BR-20`) |
| `--status-inspection-completed` | bg `#DCFCE7` · text `#166534` · border `#BBF7D0` | Inspection `COMPLETED` + trust badge (`BR-20`) |
| `--status-inspection-failed` | bg `#FEE2E2` · text `#991B1B` · border `#FECACA` | Inspection `FAILED` (`BR-20`) |
| `--status-kyc-pending` | bg `#FEF3C7` · text `#92400E` · border `#FDE68A` | Dealer KYC `PENDING` (`BR-22`) |
| `--status-kyc-verified` | bg `#DCFCE7` · text `#166534` · border `#BBF7D0` | Dealer KYC `VERIFIED` |
| `--status-kyc-rejected` | bg `#FEE2E2` · text `#991B1B` · border `#FECACA` | Dealer KYC `REJECTED` |
| `--chat-bubble-own` | bg `#1E3A8A` · text `#FFFFFF` | Outgoing real-time message (`BR-21`) |
| `--chat-bubble-other` | bg `#F1F5F9` · text `#0F172A` | Incoming real-time message |
| `--color-hold-countdown` | `#B45309` | 48h hold countdown; intensifies under 6h (`BR-18`) |

**Unchanged rules reaffirmed for v2.0:** Inter family; `tabular-nums` for all VND/ODO/timestamps; compact VND on cards vs exact VND on detail/deposit/ledger; 4px spacing; `8px`/`12px`/`9999px` radii; 1440px & 375px targets (`NFR-09`); `NFR-12` chat latency and `NFR-14` no-PAN display rules apply to every payment surface.
