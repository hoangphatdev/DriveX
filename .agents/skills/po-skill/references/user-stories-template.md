# User Stories & Acceptance Criteria: DriveX

## EP-02: Car Inventory & Listing Management

### US-01: Create a New Car Listing (Linked to: `FT-03`)
* **User Story:**  
  **As a** Seller / Dealer,  
  **I want to** create a vehicle listing with mandatory standardized technical specifications and real photos,  
  **so that** prospective buyers have transparent, reliable information before contacting me.
* **Acceptance Criteria (AC):**
  * **Given** an authenticated seller opens the "Post a Car" form,  
    **When** the seller fills in all required fields (*Make, Model, Manufacturing Year, Mileage/ODO, Transmission, Fuel Type, Asking Price, City/Location*) and uploads between `[3]` and `[15]` photos,  
    **Then** the system saves the listing with status `Pending Approval` and notifies the seller that it is awaiting admin review.
  * **Given** the seller leaves a mandatory field empty or enters a non-positive value ($\le 0$) for Price or ODO,  
    **When** the seller clicks "Submit for Review",  
    **Then** the system blocks submission and displays inline validation error messages on the invalid fields.
* **Business Rules & Edge Cases:**
  * Listings in `Draft` or `Pending Approval` status MUST NOT appear in public search results.
  * If a seller modifies critical fields (*Asking Price, ODO, Manufacturing Year*) on an already approved (`Available`) listing, its status automatically reverts to `Pending Approval` for re-verification.

---

### US-02: Update Vehicle Sale Status (Linked to: `FT-04`)
* **User Story:**  
  **As a** Seller / Dealer,  
  **I want to** update a vehicle's status to *Reserved* or *Sold*,  
  **so that** buyers know its real-time availability and I avoid inquiries for unavailable cars.
* **Acceptance Criteria (AC):**
  * **Given** a listing is currently in `Available` status,  
    **When** the seller changes its status to `Sold`,  
    **Then** the system removes the car from default active search results and disables new test-drive bookings for that listing.
* **Business Rules & Edge Cases:**
  * When a vehicle transitions to `Sold`, all existing `Pending` test-drive requests for that vehicle automatically transition to `Cancelled` with the system reason *"Vehicle has been sold"*.

---

## EP-03: Search, Filtering & Vehicle Discovery
*(Continue documenting `US-XX` following this exact structure for all Features in MVP scope)*
