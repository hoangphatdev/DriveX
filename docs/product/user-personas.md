# User Personas: DriveX

## 1. Primary Persona 1 — Car Buyer (Guest & Registered Buyer)
* **Representative Name:** Minh Tuan Nguyen
* **Demographics:** 31 years old, Software Engineer in Ho Chi Minh City, looking to buy a used sedan or crossover with a budget of 450–700 million VND.
* **Tech Proficiency:** Moderate to High — researches specifications online, compares pricing in spreadsheets, and uses both desktop and mobile web browsers.
* **Goals:**
  * Find a used car within budget that has transparent mileage (ODO), legal/inspection status, and verified real-world photos.
  * Estimate total Vietnam on-road costs (transfer tax, plate fees, road maintenance, insurance) by province before visiting the seller.
  * Save shortlisted cars to a Wishlist and book viewing/test-drive appointments online in under 3 minutes.
  * **v1.1:** Compare 2–3 shortlisted cars side by side in under 2 minutes; be notified in-app when a saved car drops in price; report a listing that is stale or suspicious.
* **Pain Points:**
  * Wasting time calling about "bait-and-switch" or stale listings that were already sold weeks earlier.
  * Incomplete specifications and hidden ownership transfer costs on social media posts.
  * Disorganized appointment scheduling when contacting multiple individual sellers or showrooms.
  * **v1.1:** Aligning specs/prices across many browser tabs; no signal when a wishlisted car becomes cheaper; no safe way to flag a fraudulent listing.
* **Current Workarounds:** Browsing Facebook automotive groups and unmoderated classifieds, messaging sellers individually to verify availability, comparing specs in spreadsheets, and manually calculating registration fees.

## 2. Primary Persona 2 — Individual Seller / Dealership Manager (Seller / Dealer)
* **Representative Name:**
  * *B2C Dealership:* Hoang Nam Tran (36 years old, Used-Car Showroom Sales Manager in Hanoi managing 15–30 vehicles simultaneously).
  * *C2C Individual:* Thao Vy Pham (34 years old, Office Employee in Da Nang selling her personal family car).
* **Demographics:** Operates across major Vietnamese cities; manages between 1 listing (C2C) and 30+ active listings (B2C Showroom).
* **Tech Proficiency:** Basic to Moderate — comfortable with standard web forms and dashboards, prefers guided dropdowns over free-form data entry.
* **Goals:**
  * Publish used-car listings quickly using standardized Make/Model/Spec dropdowns and photo uploaders.
  * Reach high-intent buyers and manage all incoming viewing/test-drive requests from a single centralized dashboard.
  * Update vehicle status (`Available / Reserved / Sold`) in real time to avoid wasted inquiries and maintain showroom credibility.
  * **v1.1:** Understand when one of their listings was reported, and see (stretch) view/booking-conversion metrics to prioritize follow-up.
* **Pain Points:**
  * Re-entering repetitive technical specifications manually across multiple platforms.
  * Losing track of customer test-drive appointments scattered across phone calls, Zalo messages, and paper notebooks.
  * **v1.1:** No visibility into why a listing was taken down or which listings attract serious buyers.
* **Current Workarounds:** Posting unstructured ads on social media marketplaces and tracking test-drive schedules in Excel sheets or notebooks.

## 3. Secondary Persona — Platform Administrator / Moderator (Platform Admin)
* **Representative Name:** Lan Anh Le (27 years old, DriveX Marketplace Operations & Moderation Specialist).
* **Demographics:** Full-time platform operator responsible for supply quality, anti-fraud moderation, and Master Data accuracy in Vietnam.
* **Tech Proficiency:** High — proficient with admin back-office tools, structured review queues, and configuration tables.
* **Goals:**
  * Ensure `100%` of publicly visible listings contain accurate standardized specifications, 3–15 clear real-world photos, and realistic pricing/ODO values.
  * Maintain accurate Master Data (Makes, Models, Body Types, Provinces, and Vietnam On-Road Fee schedules) so listing forms, search filters, and cost calculators stay reliable.
  * **v1.1:** Triage buyer-reported stale/fraud listings within 24 hours with a clear, auditable resolution and consistent seller feedback.
* **Pain Points:**
  * High manual review overhead when sellers submit incomplete specs or blurry/stock photos without structured rejection feedback.
  * Outdated vehicle catalogs or regional fee rates causing inaccurate buyer estimates.
  * **v1.1:** Reports arriving outside the moderation queue with no SLA tracking or resolution history.
* **Current Workarounds:** Reviewing unstructured listings manually via spreadsheets or chat without formal state-transition audit trails.

---

# Part III — v2.0 Persona Deltas

## 4. Car Buyer — v2.0
* **New Goals:** Reserve a shortlisted car with a small refundable deposit; require an independent inspection result before money is released; message the seller instantly; see inspection status on the listing.
* **New Pain Points:** Fear of losing a deposit to a fake/stale listing; lack of accident/flood verification; slow phone/Zalo coordination; no visibility into whether a seller is legitimate.
* **Current Workarounds:** Cash handover before viewing, informal photos from sellers, repeated phone calls to confirm availability.

## 5. Individual Seller / Dealership Manager — v2.0
* **New Goals:** Accept deposits without handling card data, schedule third-party inspection, reply to buyers in real time, and measure which listings convert to deposits.
* **New Pain Points:** Deposits sent to personal accounts with no proof; buyers disappearing after a booking; no funnel visibility; KYC paperwork repeated manually.
* **Current Workarounds:** Bank transfers with screenshots, manual appointment diaries, spreadsheet conversion tracking.

## 6. Platform Administrator / Moderator — v2.0
* **New Goals:** Verify dealer KYC before deposit acceptance, hold/release/refund escrow with reason and audit trail, resolve disputes within 7 days, and moderate chat abuse.
* **New Pain Points:** No ledger to reconcile gateway settlements; disputed deposits without evidence; fraudulent dealers; abusive/off-platform scam messages.
* **Current Workarounds:** Manual spreadsheet reconciliation and email-based dispute handling.

## 7. External Inspector (non-user actor)
* Receives booking requests, attends the vehicle, and uploads a structured result (accident/flood/ODO/fitness). The Platform Admin remains the accountable on-platform actor; the inspector has no buyer/seller permissions.
