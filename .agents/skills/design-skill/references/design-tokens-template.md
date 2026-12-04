# Design Tokens: DriveX

## 1. Color System

### A. Brand & Surface Tokens
| Token Name | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--color-primary-600` | `[#0F172A / #1D4ED8]` | Primary CTAs (Book Test Drive, Submit Listing), active states |
| `--color-primary-700` | `[#020617 / #1E40AF]` | Primary button hover state |
| `--color-accent-500` | `[#EA580C / #F59E0B]` | Highlighted price tags, featured badges, conversion accents |
| `--color-bg-canvas` | `[#F8FAFC]` | Main page background |
| `--color-bg-surface` | `[#FFFFFF]` | Car cards, modals, filter sidebars, data tables |
| `--color-border-subtle` | `[#E2E8F0]` | Card borders, table dividers, input outlines |

### B. Text Hierarchy Tokens
| Token Name | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--color-text-primary` | `[#0F172A]` | Car titles, asking prices, section headings |
| `--color-text-secondary` | `[#475569]` | Technical specs (ODO, Year, Transmission), metadata |
| `--color-text-muted` | `[#94A3B8]` | Placeholders, disabled labels, timestamps |

### C. Automotive Lifecycle & Semantic Tokens
| Token Name | Background | Text / Border | Domain State Mapping |
| :--- | :--- | :--- | :--- |
| `--status-available` | `#DCFCE7` | `#166534` | `Available` (Verified & ready for test drive) |
| `--status-reserved` | `#FEF3C7` | `#92400E` | `Reserved` (Deposit placed / hold active) |
| `--status-sold` | `#F1F5F9` | `#475569` | `Sold` (Archived / booking disabled) |
| `--status-pending` | `#DBEAFE` | `#1E40AF` | `Pending Approval` (Awaiting Admin review) |
| `--status-rejected` | `#FEE2E2` | `#991B1B` | `Rejected` (Validation/moderation failed) |

---

## 2. Typography Scale
* **Primary Font Family:** `Inter, system-ui, -apple-system, sans-serif` (Tabular numbers `font-variant-numeric: tabular-nums` required for prices and ODO metrics).
* **Scale Definition:**
  * `H1 (Page Title):` `28px / 36px`, Weight `700`
  * `H2 (Section / Car Detail Title):` `22px / 30px`, Weight `700`
  * `H3 (Card Title / Modal Header):` `18px / 26px`, Weight `600`
  * `Price Display:` `20px / 28px`, Weight `700` (Accent/Primary color)
  * `Body Base:` `14px / 22px`, Weight `400`
  * `Spec Caption / Badge:` `12px / 16px`, Weight `500`

---

## 3. Spacing, Radius & Elevation
* **Spacing Grid:** Base `4px` unit (`4px, 8px, 12px, 16px, 24px, 32px, 48px`).
* **Border Radius:**
  * `Inputs / Buttons:` `8px`
  * `Car Cards / Panels:` `12px`
  * `Status Badges / Spec Pills:` `9999px` (Full pill)
* **Elevation:**
  * `Card Default:` `0 1px 3px rgba(15, 23, 42, 0.08)`
  * `Card Hover:` `0 10px 15px -3px rgba(15, 23, 42, 0.10)`
  * `Modal / Drawer:` `0 20px 25px -5px rgba(15, 23, 42, 0.15)`

---

## 4. Responsive Breakpoints
* `Mobile:` `< 768px` (Single-column car feed, collapsible filter drawer)
* `Tablet:` `768px – 1023px` (2-column car grid)
* `Desktop:` `>= 1024px` (Persistent left filter sidebar + 3-column car grid, max container `1280px`)
