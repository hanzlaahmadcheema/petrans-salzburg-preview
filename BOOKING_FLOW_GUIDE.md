# PETRANS Salzburg — Complete Booking Flow & Options Guide

This guide documents the full end-to-end booking experience on **petranstaxisalzburg.com**, including how a customer enters the booking flow, every option available in each step, and whether each transition stays on the same page or opens a new page.

---

## 1. How Customers Start a Booking (Entry Points)

Customers can start a booking from four places on the website:

1. **Homepage Hero Quick Booking Bar (`/index.html`)**
   - Customers can switch between **Private Transfer** and **8-Hour Day Tour**, select Pickup, Drop-off (or Tour), and Guests & Vehicle (`V-Class • Luxury Van`, `Vito or similar • Premium Van`, `E-Class • Premium Car`, `Renault or similar • Standard Van`).
   - Clicking **Book Now** / **Book This Tour** **opens a new page**: `/booking.html` with their selections pre-filled via URL parameters.
2. **Homepage Fleet Showcase (`#fleet` on `/index.html`)**
   - Customers can browse the 4 vehicles in order (`V-Class`, `Vito`, `E-Class`, `Renault`) and click **Book This Vehicle**, which **opens `/booking.html`** with that vehicle pre-selected.
3. **Navigation / Direct Link**
   - Clicking **Book Now** in the header or mobile menu **opens `/booking.html`**.
4. **24/7 AI Concierge Chat (Floating Bottom Bar)**
   - Available on every page. Customers can chat naturally to book a transfer or tour **without leaving the current page**; the AI collects route, date/time, vehicle, passengers, name, and phone, then creates the booking directly via `POST /api/bookings`.

---

## 2. Main Booking Flow on `/booking.html` (6-Step Interactive Stepper)

> **Does it open a new page between steps?**
> **No.** All 6 steps (`Step 1` through `Step 6`) run smoothly inside the **same page** (`/booking.html`) inside `#booking-stepper`. Clicking **Continue** advances to the next step pane, and clicking **Back** returns to the previous step pane without reloading the page.
>
> At the top of the page, an **`Aa+ Larger Text`** button (`toggleAccessibilityMode()`) is available at all times for senior / low-vision comfort.

---

### Step 1 of 6: Where & When? (`#step-pane-1`)
**How to proceed:** Fill in the trip details and click **Continue** (bottom right) to advance to **Step 2** on the same page.

**Options available in Step 1:**
1. **Choose Trip Type** (3 buttons):
   - **One-Way Transfer** *(default)*
   - **Return Trip (-5%)** — reveals the **Return Journey Details** section (`Return Pickup Date` and `Return Pickup Time`)
   - **8-Hour Day Tour** — hides the point-to-point route fields and shows the **Select Private Day Tour** dropdown
2. **If One-Way or Return Transfer is selected:**
   - **Pickup Location** text input + 3 quick-tap buttons:
     - `Salzburg Airport (SZG)`
     - `Salzburg Hbf Station`
     - `Salzburg Old Town`
   - **Where are you going? (Drop-off)** text input + 9 quick-tap destination buttons:
     - `Salzburg Airport (€45)` (5.5 km)
     - `Salzburg Old Town (€45)` (5.5 km)
     - `Hallstatt (73 km)`
     - `Zell am See (85 km)`
     - `Munich Airport (175 km)`
     - `Vienna (300 km)`
     - `Prague (375 km)`
     - `Innsbruck (185 km)`
     - `Bad Gastein (100 km)`
   - **Intermediate En-Route Stops** counter (`-` / `+`, `€20 / stop`) for grocery, ski hire pickup, or photo pauses.
3. **If 8-Hour Day Tour is selected:**
   - **Select Private Day Tour** dropdown:
     - Hallstatt & Salzkammergut Lakes (8 Hours) — Flat `€450.00`
     - Sound of Music & Salzburg Lakes (8 Hours) — Flat `€450.00`
     - Salzburg City Tour (From `€70/hr` • Min 3h: `€210.00`)
     - Innsbruck and Swarovski Day Tour (8–9 Hours) — Flat `€600.00`
     - Kaprun and Zell am See Day Tour (8 Hours) — Flat `€500.00`
     - Eagles Nest & Berchtesgaden (6–8 Hours) — Flat `€450.00`
     - Grossglockner High Alpine Glacier Road (8–9 Hours) — Flat `€550.00`
     - Werfen Ice Caves & Fortress (8 Hours) — Flat `€450.00`
     - Zell am See & Kaprun Alpine Glacier (8 Hours) — Flat `€500.00`
     - Bad Gastein Thermal & Waterfall (8 Hours) — Flat `€500.00`
     - Swarovski Crystal Worlds & Hall in Tirol (8 Hours) — Flat `€550.00`
     - Innsbruck & Tyrolean Alps Highlights (8–9 Hours) — Flat `€600.00`
4. **Date & Time:**
   - **Pickup Date** (`date` picker)
   - **Pickup Time (CET)** (`time` picker, default `14:30`)
5. **Flight Number (Optional):**
   - Text input (e.g., `OS 915` or `LH 1104`) with **60m Free Waiting** badge for airport arrivals.
6. **Return Journey Details** *(only shown if `Return Trip (-5%)` is selected)*:
   - **Return Pickup Date** & **Return Pickup Time**.

---

### Step 2 of 6: Choose Your Vehicle (`#step-pane-2`)
**How to proceed:** Tap a vehicle card, adjust passenger/luggage counts, and click **Continue** to advance to **Step 3** on the same page (or **Back** to return to Step 1).

**Options available in Step 2 (in exact display order):**
1. **Mercedes V-Class** — **Luxury Van** *(default selected)*
   - Rate: **`€2.80 / km`**
   - Capacity: **Max 6 Passengers**, **6 Large Suitcases**
2. **Mercedes Vito (or similar van)** — **Premium Van**
   - Rate: **`€2.60 / km`**
   - Capacity: **Max 8 Passengers**, **4MATIC All-Wheel**
3. **Mercedes E-Class** — **Premium Car**
   - Rate: **`€2.50 / km`**
   - Capacity: **Max 3 Passengers**, **2 Large + 2 Cabin Bags**
4. **Renault (or similar van)** — **Standard Van**
   - Rate: **`€2.50 / km`**
   - Capacity: **Max 8 Passengers**, **8 Large Suitcases**

**Passenger & Luggage Counters:**
- **Adult Passengers** (`-` / `+`)
- **Large Suitcases** (`-` / `+`)
- **Cabin Bags / Hand Luggage** (`-` / `+`)
- *Automatic guards:* Selecting more than 3 passengers or 2 suitcases with E-Class shows a yellow **Upgrade to V-Class** banner; exceeding 8 passengers shows a multi-van dispatch notice.

---

### Step 3 of 6: Free Extras & Child Seats (`#step-pane-3`)
**How to proceed:** Choose any complimentary extras and click **Continue** to advance to **Step 4** on the same page (or **Back** to return to Step 2).

**Options available in Step 3:**
1. **Infant & Child Safety Seats (100% Free, Austrian StVO Compliant):**
   - **Baby Capsule (0–13 kg)** (`-` / `+`)
   - **Child Seat (9–18 kg)** (`-` / `+`)
   - **Booster (15–36 kg)** (`-` / `+`)
2. **Ski & Snowboard Equipment:**
   - Counter (`-` / `+`) — free transport in V-Class / Vito / Renault vans.
3. **Complimentary Austrian Mineral Water** *(only shown when `8-Hour Day Tour` was selected in Step 1)*:
   - **Still Natural Alpine Water** *(default)*
   - **Sparkling Mineral Water**

---

### Step 4 of 6: Your Contact Details (`#step-pane-4`)
**How to proceed:** Enter passenger contact details and click **Continue** to validate and advance to **Step 5** on the same page (or **Back** to return to Step 3).

**Options available in Step 4:**
1. **Returning Client Autofill Banner** *(appears automatically if a saved profile is recognized, with a **Clear Form** button)*
2. **Lead Passenger Full Name** (required text input)
3. **Email Address** (required email input, for instant confirmation)
4. **Mobile Number (with country code)** (required tel input)
5. **Preferred Communication Channel** (radio buttons):
   - **WhatsApp & Email** *(default)*
   - **Email Only**
   - **Phone Call / SMS**
6. **Need a Business Invoice? (Austrian UStG § 11 Compliant)** (expandable toggle):
   - **Company Legal Name**
   - **VAT / UID Number** (e.g., `ATU12345678`)
   - **Billing Address / City**
7. **Special Driver Requests** (optional textarea for flight delays, luggage notes, or greeting signs)

---

### Step 5 of 6: Review & Confirm (`#step-pane-5`)
**How to proceed:** Review your route, vehicle, and final price, select your payment method, and click **Confirm Booking**. This submits the reservation to `POST /api/bookings` and displays **Step 6** on the same page.

**Options available in Step 5:**
1. **Route Summary Card:**
   - Displays service type, route (`Pickup → Dropoff`), date/time, and flight number.
   - **Edit Route** button opens an inline editor (`Pickup`, `Dropoff`, `Date`, `Time`, `Done`) without leaving Step 5.
2. **Selected Vehicle Card:**
   - Displays chosen vehicle, category, passenger/bag count.
   - **Switch Vehicle** button opens an inline quick-switcher without leaving Step 5.
3. **Financial Breakdown Box:**
   - **Base Distance Rate** (or Tour Flat Rate)
   - **Austrian Road Tolls & Highway Vignette** (`Included (€0.00)`)
   - **Discount Row** *(appears automatically when Return Trip `-5%` or Cash Payment `-5%` applies)*
   - **Austrian Passenger VAT (20%)**
   - **Guaranteed Fixed Total** (in `€`)
4. **Select Payment Method:**
   - **Card Payment (Visa / Mastercard / Debit)** *(default)* — Pay in-car by Visa, Mastercard, or Debit Card (online payment gateway coming soon; zero card details captured online).
   - **Cash to Driver (5% OFF)** — Pay EUR cash directly to the driver and get an instant **5% discount** on the total fare.

---

### Step 6 of 6: Submission Confirmation (`#step-pane-6`)
**What happens:** Displays the confirmed reservation request summary (no further form steps):
- **Booking Reference** (e.g., `PET-202612-001`)
- **Status:** `Pending Owner Confirmation`
- **Dispatch SLA:** `15–30 Minutes via WhatsApp / Email`
- **Route**, **Date & Time**, **Vehicle**, and **Total Fare**

**Action buttons in Step 6:**
- **Connect on WhatsApp Dispatch** — opens WhatsApp (`wa.me`) in a **new browser tab** with pre-filled booking reference details.
- **Book Another Transfer** — resets the stepper back to **Step 1** on the same page.

---

## 3. Alternative Multi-Page Booking Funnel (`/booking/*.html`)

The website also maintains a multi-page booking flow where **each step opens a separate HTML page** (passing booking state via URL query parameters and `localStorage` through `booking-state.js`):

1. **`/booking/vehicle.html`** — Choose from the 4 vehicles (`V-Class`, `Vito`, `E-Class`, `Renault`) → clicking **Continue** opens **`/booking/place.html`**.
2. **`/booking/place.html`** — Choose trip type, pickup, drop-off/tour, date/time, stops → clicking **Continue** opens **`/booking/details.html`**.
3. **`/booking/details.html`** — Enter passenger counts, child seats, ski gear, contact info, and invoicing → clicking **Continue** opens **`/booking/review.html`**.
4. **`/booking/review.html`** — Review full breakdown and choose payment method (`Card` or `Cash -5%`) → clicking **Confirm** submits to `/api/bookings` and opens **`/booking/confirmation.html`**.
5. **`/booking/confirmation.html`** — Displays booking reference, summary, and WhatsApp dispatch link.
