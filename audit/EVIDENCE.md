# BrowserOS evidence

## Fresh Step 3 German mobile review • isolated QA Preview • 17 December 2026

BrowserOS at 390×844 on the isolated Preview displayed the German Step 3 review for Mozartplatz 1 → Hallstatt Lahn Terminal, routed distance 79.3 km, V-Class. Independent calculation `79.3 × €2.80 = €222.04` matched the review total and sticky summary total; card payment was selected. The page contained only synthetic `Test User` / `test@example.com` contact data. No booking submission or payment redirect was attempted. [Screenshot](evidence/qa-preview-step3-de-review-79-3km-mobile-390-2026-12-17.jpg) · [Sanitized observation](evidence/qa-preview-step3-de-review-79-3km-mobile-390-2026-12-17.json). This one route does not establish broad calculator or booking-flow completion.

With the same trip, BrowserOS selected cash. Independent math was `€222.04 × 0.95 = €210.94` with half-up cent rounding. The review displayed a €11.10 discount and €210.94 total; the sticky summary also showed €210.94. [Cash screenshot](evidence/qa-preview-step3-de-cash-79-3km-mobile-390-2026-12-17.jpg) · [Sanitized observation](evidence/qa-preview-step3-de-cash-79-3km-mobile-390-2026-12-17.json). No booking was submitted.

## Fresh German return/cash matrix sample • isolated QA Preview • 17 December 2026

On the same 79.3 km Mozartplatz → Hallstatt route, BrowserOS selected RETURN and cash. Independent fare math used two distance legs, a 5% return discount, then 5% cash discount, rounding half-up at each stage. Step 2 vehicle cards exactly matched: V-Class €400.79, Vito €372.15, E-Class €357.85, Renault €357.85, Sprinter €500.98; sticky V-Class total was €400.79. [Full-page screenshot](evidence/qa-preview-step2-de-return-cash-79-3km-mobile-full-2026-12-17.jpg) · [sanitized observation](evidence/qa-preview-de-return-cash-79-3km-mobile-390-2026-12-17.json). The selected return date was one day before pickup; Weiter kept the form on Step 1 and showed the German correction “Die Rückfahrt muss nach der Abholung liegen.” [Validation screenshot](evidence/qa-preview-de-return-before-pickup-validation-mobile-390-2026-12-17.jpg) · [sanitized observation](evidence/qa-preview-de-return-before-pickup-2026-12-17.json). No booking/payment was submitted. This is one route sample; the complete required matrix remains open.

With the same route and dates, BrowserOS then added one intermediate stop. The calculator added €20 once for the whole return booking before discounts. Independent card arithmetic was `(2 × 79.3 km × rate + €20) × 0.95 × 0.95`, rounding half-up after each discount. Vehicle cards matched V-Class €418.84, Vito €390.20, E-Class €375.90, Renault €375.90 and Sprinter €519.03; Step 1 summary showed the single €20 stop, both distance legs and €45.24 total discounts, and sticky/vehicle V-Class total €418.84. [Full-page cards](evidence/qa-preview-step2-de-return-one-stop-cash-79-3km-mobile-full-2026-12-17.jpg) · [sanitized observation](evidence/qa-preview-de-return-one-stop-cash-79-3km-mobile-390-2026-12-17.json). No booking or payment was submitted.

The same BrowserOS route was repeated with three stops. Three €20 stops were added once before both discounts. The five cash totals matched independent calculation: V-Class €454.94, Vito €426.30, E-Class €412.00, Renault €412.00 and Sprinter €555.13. The step 1 breakdown showed €49.14 in combined discounts and a €454.94 V-Class sticky total. [Full-page vehicle cards](evidence/qa-preview-step2-de-return-3stops-cash-79-3km-mobile-full-2026-12-17.jpg) · [sanitized observation](evidence/qa-preview-de-return-3stops-cash-79-3km-mobile-390-2026-12-17.json). No booking/payment was submitted.

Two stops were also checked: the €40 stop charge was counted once across the return. Vehicle cards matched V-Class €436.89, Vito €408.25, E-Class €393.95, Renault €393.95 and Sprinter €537.08; the sticky total was €436.89. The combined discount was €47.19. [Full-page vehicle cards](evidence/qa-preview-step2-de-return-2stops-cash-79-3km-mobile-full-2026-12-17.jpg) · [sanitized observation](evidence/qa-preview-de-return-2stops-cash-79-3km-mobile-390-2026-12-17.json). No booking/payment was submitted.

Continuing that two-stop case, BrowserOS advanced to Step 3. The German review showed the same €47.19 discount and €436.89 total as the sticky summary, with only synthetic test contact data. [Step 3 screenshot](evidence/qa-preview-step3-de-return-2stops-cash-79-3km-mobile-390-2026-12-17.jpg) · [sanitized review observation](evidence/qa-preview-de-return-2stops-cash-review-79-3km-mobile-390-2026-12-17.json). No booking/payment was submitted.

## Fresh passenger capacity check • isolated QA Preview • 17 December 2026

On the same 390×844 German QA Preview, BrowserOS set four passengers and attempted Mercedes-Benz E-Class. Selection stayed on V-Class; the E-Class card showed no fare, and a visible alert explained its limit of three passengers, two large suitcases and two hand luggage pieces. Sticky V-Class total remained €436.89. [Screenshot](evidence/qa-preview-de-eclass-capacity-4p-mobile-390-2026-12-17.jpg) · [sanitized observation](evidence/qa-preview-de-eclass-capacity-4p-2026-12-17.json). No booking/payment was submitted. This one vehicle/party-size case does not establish all passenger or luggage edge cases.

BrowserOS also entered 16 Dec 2026 for pickup (audit date 17 Dec 2026) and clicked Weiter. The flow stayed on Step 1 and showed “Das Abholdatum darf nicht in der Vergangenheit liegen.” [Screenshot](evidence/qa-preview-de-past-date-validation-mobile-390-2026-12-17.jpg) · [sanitized observation](evidence/qa-preview-de-past-date-validation-2026-12-17.json). No booking or payment was submitted.

## Current READY QA Preview • German mobile flow to review • commit 292d34a • 17 December 2026

BrowserOS ran `/de/booking.html` at 390×844 CSS viewport. It selected the exact Photon pickup result for Ignaz-Harrer-Straße 45 and routed to Hallstatt Lahn Terminal (OSRM 85.8 km). `/api/locations/search`, OSRM and `/api/stripe/config` returned 200; config is test mode. The German vehicle cards and sticky total showed cash €228.23; selecting card repriced both to €240.24. Independent V-Class math: 85.8 × €2.80 = €240.24; cash 5% discount = €228.23 after cent rounding. Step 3 displayed German copy and synthetic Test User details. BrowserOS console read showed no errors or warnings. [Vehicle cards screenshot](evidence/preview-292d34a-de-card-vehicles-mobile-390-2026-12-17.jpg) · [card review screenshot](evidence/preview-292d34a-booking-review-de-card-mobile-390-2026-12-17.jpg) · [network and interaction trace](evidence/preview-292d34a-booking-de-mobile-390-2026-12-17.json).

Stopped before clicking online payment or booking request: no booking, payment or owner notification was sent. This verifies a German mobile-emulated flow through Step 3, not a native handset, desktop German, or a complete submission.

## Current READY QA Preview • EN desktop full flow and 4242 test success • commit 292d34a • 17 December 2026

BrowserOS at 1440×900 completed the English booking from a persisted draft through the Stripe-hosted Sandbox return. It selected the English Photon result for Ignaz-Harrer-Straße 45 → Hallstatt; the route was 85.8 km. All five vehicle cards were rendered, and Step 1, Step 2 and Step 3 totals agreed at €240.24 for V-Class. Stripe Checkout displayed a Sandbox badge. Test card 4242 completed successfully. The receipt showed PET-202612-032, `PAID ONLINE (STRIPE TEST MODE)`, and `PENDING OWNER CONFIRMATION`. An authenticated same-origin status read returned HTTP 200 with PaymentIntent `pi_3UniO1RxJA6ZJT1I0r612D2z`, EUR 240.24, `succeeded`, `PAID_TEST_MODE`, `PENDING_OWNER_CONFIRMATION`, and `NOT_SENT` / `dispatched:false`. The receipt explicitly told the user PETRANS had not been notified. Console read showed no errors or warnings. [Step 1](evidence/preview-292d34a-en-step1-desktop-1440-2026-12-17.jpg) · [vehicle cards](evidence/preview-292d34a-en-vehicle-cards-desktop-1440-2026-12-17.jpg) · [Step 3 review](evidence/preview-292d34a-en-review-desktop-1440-2026-12-17.jpg) · [confirmation](evidence/preview-292d34a-en-stripe-4242-confirmation-desktop-1440-2026-12-17.jpg) · [network, state and limitations](evidence/preview-292d34a-en-desktop-stripe-4242-2026-12-17.json).

Refresh, app Back, browser Back/Forward and switching to English retained the fake contact and route draft; the language UI and fare stayed consistent. The booking/payment were synthetic QA data only; Preview notifications were disabled. This proves one current-candidate desktop 4242 success, not Stripe Dashboard reconciliation, 3DS abandonment, decline, tampering, duplicate submission, webhook replay, refund, or native handset behavior. No card numbers or CVC were stored in repository evidence.

## Current READY QA Preview • declined card to cash recovery • commit 292d34a • 17 December 2026

BrowserOS desktop flow used synthetic Test User data for airport → Hallstatt (82 km), V-Class. Stripe TEST Checkout visibly returned “Your card has insufficient funds” for the designated decline test card. Returning to PETRANS showed “Payment was not completed. Retry secure Stripe Checkout or switch to Cash to Driver (−5%).” The authenticated read-only session-status endpoint returned HTTP 200, `mode=test`, booking `PENDING_OWNER_CONFIRMATION`, `PENDING_ONLINE_PAYMENT`, notification `NOT_SENT` / `dispatched:false`; no payment success was recorded. Selecting Cash changed the review and sticky total together from €229.60 to €218.12 (5% = €11.48). Confirming in the isolated QA deployment produced receipt PET-202612-033 for €218.12, `PENDING OWNER CONFIRMATION`, and an explicit “PETRANS has not been notified yet” notice. [Cash repricing](evidence/preview-292d34a-stripe-decline-cash-reprice-desktop-1440-2026-12-17.jpg) · [saved cash confirmation](evidence/preview-292d34a-stripe-decline-cash-confirmation-desktop-1440-2026-12-17.jpg).

The Stripe decline error screenshot was visible in BrowserOS during the run but was not persisted as a repository image; this is an evidence packaging gap. Checkout session `cs_test_a0zf82Z6mJvgNJeJi1K3t03SV264nlrdz64vAJRTn9pw3rx8e6ror5lCa6` was returned by the authenticated status endpoint; the deployed response does not include the PaymentIntent ID, so the decline PI identifier remains unverified. No card number/CVC was saved. The accepted cash receipt is evidence of the cash booking's final owner-pending state; the status read before conversion proves the prior card attempt remained unpaid.

## Current READY QA Preview • 3DS challenge completion • commit 292d34a • 17 December 2026

BrowserOS completed a fresh synthetic Airport → Hallstatt V-Class payment on desktop. Stripe Checkout visibly presented its 3D Secure 2 test challenge for test card 4000 0025 0000 3155; selecting Complete returned to a receipt. Reference PET-202612-034; authenticated same-origin `/api/stripe/session-status` and `/api/stripe/payment-intent-status` returned HTTP 200; session `paid`, PaymentIntent `pi_3UnihFRxJA6ZJT1I13Pf0CZx` `succeeded`, EUR 229.60, booking `PAID_TEST_MODE` / `PENDING_OWNER_CONFIRMATION`, notification `NOT_SENT` / `dispatched:false`. Receipt screenshot displays paid-in-test-mode and pending-owner-confirmation states. [Challenge screenshot](evidence/preview-292d34a-stripe-3ds-challenge-desktop-1440-2026-12-17.jpg) · [success receipt](evidence/preview-292d34a-stripe-3ds-success-desktop-1440-2026-12-17.jpg) · [sanitized status trace](evidence/preview-292d34a-stripe-3ds-complete-2026-12-17.json). No abandonment/failure variant, webhook replay, dashboard reconciliation, or console capture in this run.

## Latest READY Preview location + 3-step review • commit fc76e8f • 17 December 2026

At the live isolated Preview, BrowserOS selected Photon results for “Ignaz Harrer Straße 45, Salzburg” and “Hallstatt Lahn Terminal”. Both `/api/locations/search` calls returned HTTP 200; OSRM routing for Airport → Lahnstraße returned HTTP 200 and 81.9 km. Step 2 V-Class showed €229.32. Step 3 with synthetic Test User contact data and Cash to Driver showed €217.85 in both detailed review and sticky summary. The 82 km acceptance benchmark expects €229.60 / €218.12, leaving a distance rounding decision unresolved. The final Confirm Booking button was not clicked, and no booking, payment or notification request was sent. Viewport was 1676×1029, not 390×844. [Suggestion screenshot](evidence/preview-fc76e8f-location-suggestions-desktop-2026-12-17.jpg) · [Step 1 route](evidence/preview-fc76e8f-airport-hallstatt-step1-desktop-2026-12-17.jpg) · [Step 2 vehicle cards](evidence/preview-fc76e8f-airport-hallstatt-vclass-step2-desktop-2026-12-17.jpg) · [Step 3 review](evidence/preview-fc76e8f-airport-hallstatt-cash-review-step3-desktop-2026-12-17.jpg) · [Browser/network trace](evidence/preview-fc76e8f-location-flow-desktop-2026-12-17.json).

The same current revision then received a **390×844 CSS viewport** follow-up. In mobile layout, the real Ignaz address search returned two suggestions, the first selection succeeded, and a new Ignaz → Hallstatt route resolved to 85.7 km / €227.96 V-Class cash; OSRM returned 200. The document/body width stayed 390 px. At Step 2, attempting E-Class with four passengers left V-Class selected and displayed the exact max-3 warning; the fare did not change. Step 3 with the earlier Airport route rendered at mobile width with the synthetic details, €217.85 review and sticky total. BrowserOS console read reported no errors or warnings. The flow was first reached at desktop width then revisited in mobile emulation; this is not a fresh end-to-end booking interaction started at 390×844. No Confirm Booking click, database write, payment or notification occurred. [Mobile address suggestion](evidence/preview-fc76e8f-location-suggestions-mobile-390-2026-12-17.jpg) · [mobile selected route](evidence/preview-fc76e8f-location-route-mobile-390-2026-12-17.jpg) · [capacity warning](evidence/preview-fc76e8f-eclass-capacity-mobile-390-2026-12-17.jpg) · [Step 1](evidence/preview-fc76e8f-step1-mobile-390-2026-12-17.jpg) · [Step 3 contact](evidence/preview-fc76e8f-step3-mobile-contact-390-2026-12-17.jpg) · [Step 3 total](evidence/preview-fc76e8f-step3-mobile-cash-total-390-2026-12-17.jpg).

## Notification failure receipt state

Local Express loopback, BrowserOS 17 December 2026. A synthetic receipt rendered in German at 390×844 and English at 1440×900 with `NOT_SENT` / `dispatched:false`. Both displayed an explicit saved-but-not-notified warning and PET reference; the 15–30 minute dispatch promise was hidden. A synthetic `ACCEPTED` state cleared the warning and restored the SLA. [German screenshot](evidence/notification-not-sent-local-de-390.jpg) · [English screenshot](evidence/notification-not-sent-local-en-1440.jpg) · [sanitized state record](evidence/notification-not-sent-local.json). The read-only fixture blocked all POST/PUT/PATCH/DELETE requests. The receipt view was injected in the browser without creating a booking or calling payment/notification providers. This verifies local presentation only; Preview deployment, browser DevTools console capture, and actual owner delivery remain unverified.

## Fresh public-alias failure reproduction

BrowserOS rechecked the user-supplied public alias on 17 December 2026 at a 1676×1029 CSS viewport (screenshot raster 1668×1029). Replacing pickup with “Ignaz Harrer Straße Salzburg” produced no suggestions or address-search request. The prior Airport → Hallstatt summary stayed at 5.5 km and €42.75 cash. BrowserOS console read captured `ReferenceError: KNOWN_PLACES is not defined` at `/locations.js:833`, plus the Tailwind CDN production warning. The READY QA alias loaded with no console warnings/errors during the same read-only check. [Public-alias screenshot](evidence/current-alias-search-stale-fare-2026-12-17.jpg) · [sanitized observation](evidence/current-alias-search-stale-fare-2026-12-17.json). No booking or payment was attempted. This confirms the public target is stale/broken; it does not verify the latest local work on Preview.

## Photon transient failure and local retry fix

BrowserOS on isolated Preview URL `4wfwnuncn` reproduced `/api/locations/search` HTTP 503 for “Ignaz Harrer Straße Salzburg”; the UI showed an unavailable message and cleared the fare. A same-origin diagnostic retry returned HTTP 200 with an Ignaz-Harrer-Straße result, and a repeat UI query for “Ignaz Harrer Straße 45, Salzburg” returned HTTP 200 with two suggestions. Selecting the exact address produced an OSRM HTTP 200 route to Salzburg Old Town, 2.6 km, flat €45. This shows intermittent search failure on that Preview; the original failing response had no direct body evidence beyond its status and UI. [503 state](evidence/qa-preview-photon-503-before-retry-2026-12-17.jpg) · [successful selected route](evidence/qa-preview-photon-route-current-2026-12-17.jpg) · [sanitized trace](evidence/qa-preview-photon-transient-503-2026-12-17.json).

Workspace `locations.js` now retries one HTTP 503 after 200 ms before showing the unavailable message. BrowserOS verified a forced first 503 followed by a real local Express/Photon HTTP 200, visible suggestions, selection, OSRM HTTP 200, an 85.8 km Hallstatt route and V-Class cash total €228.23. Browser console had no errors or warnings. [Local recovery screenshot](evidence/local-photon-transient-retry-route-2026-12-17.jpg) · [sanitized test record](evidence/location-search-transient-retry-local-2026-12-17.json). Local only; this fix is not deployed to the Preview or public alias. The original public alias also has its separate `KNOWN_PLACES` startup exception.

17 December 2026. See [report](REPORT.md) for scope and interpretation. These captures span multiple local revisions. The first before-fix images remain for comparison. Only the browser frame or tab was exercised. JSON contains selected DOM, error and network fields where available. A missing diagnostic link means no paired trace was saved. Provider check results are in [test intents](evidence/stripe-test-intents.json). The guards file contains isolated Node test output.

- EUR-only Checkout verification, isolated Preview commit `cc6e2f0`: [BrowserOS Stripe hosted Checkout screenshot](evidence/preview-cc6e2f0-stripe-eur-only-checkout-1676x1029.jpg). Synthetic €229.60 EUR session; no local-currency selector; stopped before card entry/payment. Captured viewport was 1676×1029; requested 1440×900 verification remains open.
- Current Preview hosted Checkout success: [booking confirmation, 1668×1029 capture](evidence/preview-cc6e2f0-stripe-4242-confirmation-1668x1029.jpg) · [Stripe test Dashboard, 1661×1029 capture](evidence/preview-cc6e2f0-stripe-4242-dashboard-1661x1029.jpg). PaymentIntent `pi_3Una39RxJA6ZJT1I0Ex8a6G9`, €229.60 EUR, Succeeded; booking `PET-202612-028` is `PAID_TEST_MODE` and `PENDING_OWNER_CONFIRMATION`. Neither capture uses the requested 390×844 mobile viewport.
- Current Preview 3DS success: [Stripe 3DS challenge](evidence/preview-cc6e2f0-stripe-3ds-challenge-1676x1029.jpg) · [booking confirmation](evidence/preview-cc6e2f0-stripe-3ds-confirmation-1668x1029.jpg) · [Stripe test Dashboard](evidence/preview-cc6e2f0-stripe-3ds-dashboard-1661x1029.jpg). `PET-202612-029`, PaymentIntent `pi_3UnaA4RxJA6ZJT1I1AgijQw0`, €229.60 EUR, Succeeded; booking is `PAID_TEST_MODE` / `PENDING_OWNER_CONFIRMATION`. Complete challenge only; abandonment remains untested.
- Current Preview Stripe connectivity failure and recovery, synthetic `PET-202612-030`: [redacted Checkout provider-error screenshot](evidence/preview-cc6e2f0-stripe-3ds-provider-failure-1676x1029.png) · [same-booking retry screenshot](evidence/preview-cc6e2f0-stripe-retry-state-1676x1029.png) · [sanitized BrowserOS status/console/network record](evidence/preview-cc6e2f0-stripe-3ds-provider-failure-retry.json). Test-mode status endpoint returned 200 with Checkout session `open`, `PENDING_ONLINE_PAYMENT`, `PENDING_OWNER_CONFIRMATION`, €229.60 EUR and no PaymentIntent ID. Stripe UI reported provider connectivity trouble; no 3DS challenge appeared. A follow-up 9995 attempt on the same session likewise produced no observable insufficient-funds response or PaymentIntent; do not count decline as passed. Retry returned to the same booking and kept its action. BrowserOS console was clean; cross-origin Resource Timing status 0 is not a confirmed HTTP failure, and the raw network request is unavailable. Neither 3DS failure nor decline was verified.
- Original production alias content drift, 17 December: BrowserOS screenshot [shows three invented testimonial cards, five-star icons and “Verified Client” claims](evidence/production-alias-testimonials-2026-12-17.jpg); [sanitized content/console comparison](evidence/production-alias-content-stale-2026-12-17.json). The QA Preview returned no testimonial/name/star matches and no console errors. The original alias still logged `KNOWN_PLACES is not defined` in `/locations.js:833` plus the Tailwind CDN warning. The owner had already confirmed the address and authorized removing the testimonials/ratings on 14 December; the decision is settled, but the old production deployment remains stale. Screenshot viewport was 1668×1029.
- Fresh isolated Preview API smoke, 17 December: BrowserOS read `/api/health` and `/api/stripe/config` (both HTTP 200; Stripe configured in test mode) and sent the supported POST to `/api/locations/search` for a Salzburg street address (HTTP 200 with a Photon result and coordinates). A direct GET to the search path returned `Cannot GET`; this is expected because the endpoint is POST-only and the UI uses POST. [Sanitized request/response record](evidence/preview-29fc98a-api-smoke-2026-12-17.json). No booking or payment request was sent.
- Fresh mobile booking and refresh check, READY isolated Preview commit `29fc98a` / deployment URL ending `owast19f5`, BrowserOS 390×844: Airport → Hallstatt resolved as 82 km / about 1h 12m. Independent 5%-cash calculations matched all visible vehicle-card prices: V-Class €218.12, Vito €202.54, E-Class €194.75, Renault €194.75, Sprinter €272.65; sticky estimates at Steps 1–3 all showed €218.12 for the selected V-Class. Synthetic `Test User` details and the selected V-Class, route, 18 Dec 2026 12:00 pickup and OS123 flight were restored after same-tab refresh; the wizard restarted at Step 1 and the route was recalculated before the current fare appeared. Past-time validation showed “Choose a future pickup time in Salzburg.” and stayed on Step 1. [Step 1](evidence/preview-owast19f5-booking-step1-calc-hallstatt-mobile-390-2026-12-17.jpg) · [Step 2 cards](evidence/preview-owast19f5-booking-step2-calc-hallstatt-vclass-mobile-390-2026-12-17.jpg) · [Step 3](evidence/preview-owast19f5-booking-step3-testdata-mobile-390-2026-12-17.jpg) · [refresh restored](evidence/preview-owast19f5-booking-refresh-restored-step3-mobile-390-2026-12-17.jpg) · [past-time validation](evidence/preview-owast19f5-past-pickup-block-mobile-390-2026-12-17.jpg) · [sanitized trace](evidence/preview-owast19f5-booking-mobile-refresh-2026-12-17.json). BrowserOS resource timing recorded both route requests as 200 (598 ms and 969 ms). This test did not exercise a fresh address search, desktop or German flow; browser console capture was unavailable. No booking, payment or notification was submitted.
- German flow on the same Preview revision, BrowserOS 390×844: `/de/booking.html` restored the future Airport → Hallstatt draft, showed five localized vehicle cards with cash amounts V-Class €218.12, Vito €202.54, E-Class €194.75, Renault €194.75 and Sprinter €272.65, then reached Step 3 with German contact labels, extras, payment options, CTA, and sticky €218.12 total. Synthetic Test User / test@example.com / +43 660 000 0000 was entered; final booking was not submitted. [German Step 3 screenshot](evidence/preview-owast19f5-german-step3-synthetic-mobile-390-2026-12-17.jpg). This is a German mobile happy-path check only; German invalid-field, airport validation and desktop cases remain open. Browser console was not captured.
- German email validation, same Preview revision and 390×844: BrowserOS shows the intentionally invalid `not-an-email` in the email field. Read-only DOM validity reports `type=email`, `valid=false`, and the browser-specific correction message “Please include an '@'”; no booking/payment request appears in the page's resource timings. [Screenshot](evidence/preview-owast19f5-de-invalid-email-mobile-390-2026-12-17.jpg). The final “Buchung anfragen” action was not clicked: automatic approval review rejected it because submission could reach the owner. Therefore the client-side submit-handler error state is unverified; this evidence proves only native email input validity, not full German submit validation.
- German desktop review, same Preview revision, BrowserOS 1440×900: no horizontal overflow (`scrollWidth` 1432 ≤ `innerWidth` 1440); the review shows Airport → Hallstatt Lahn Terminal, 82 km, V-Class, €229.60 base, €11.48 cash discount and €218.12 final estimate. Synthetic contact fields only; email was invalid in this capture and no submission occurred. [Screenshot](evidence/preview-owast19f5-de-review-desktop-1440-2026-12-17.jpg). This checks German desktop layout and fare summary only; console capture, valid-field desktop submit, and payment remain unverified.
- English desktop booking flow, same Preview revision, BrowserOS 1440×900: the restored Airport → Hallstatt draft passed Step 1, vehicle Step 2, and synthetic Test User review Step 3. V-Class review shows 82 km, €229.60 base fare, €11.48 cash discount and €218.12 total. DOM viewport check reports `scrollWidth` 1432 ≤ `innerWidth` 1440, zero booking API resource requests and no overflow. [Step 3 screenshot](evidence/preview-owast19f5-en-review-desktop-1440-2026-12-17.jpg). No confirmation/payment was submitted; console capture and payment checks remain separate.
- Airport → Old Town city-fare check, same Preview revision, BrowserOS 1440×900: all five Step 2 vehicle cards showed €42.75 cash (independent expectation €45 − 5% = €42.75). On Step 3, switching to card showed the flat €45.00 base fare, Airport → Salzburg City Center / Old Town, 5.3 km; no payment request was made. [Card review screenshot](evidence/preview-owast19f5-airport-oldtown-card-review-desktop-1440-2026-12-17.jpg). This verifies the one-way city flat fare in card and cash modes on desktop; return city fares, stops and tour scenarios remain separate.
- Salzburg City Tour hourly fare, same Preview revision, BrowserOS 1440×900: selecting 3h showed €210 on Step 2 and €210 in card mode on review; switching to cash showed €199.50. At 4h, with cash selected, Step 2 and Step 3 showed €266 (independently expected €280 − €14 cash discount). At 8h, Step 2 showed €532 cash and review displayed €560 base, −€28 (5%), €532 total. [8h review screenshot](evidence/preview-owast19f5-city-tour-8h-cash-review-desktop-1440-2026-12-17.jpg). No booking/payment request or submission occurred. 3h/4h screenshots, 4h card mode and each separate flat-price tour selection remain unverified.
- Return + three-stop + cash calculation, same Preview revision, BrowserOS 1440×900: step 1/2/3 retained Airport → Hallstatt 82 km, 3 stops, 4 passengers, V-Class, and €468.58 total. All five vehicle cards matched independent half-up-cent calculations. Formula for V-Class: (€229.60 × 2 + €60 stops) = €519.20; return discount 5% gives €493.24; cash discount 5% gives €468.578 → €468.58. The review explicitly shows each leg €229.60, stops €60 once, and discount order “5% off the round trip, then 5% off the cash total”; total line shows €50.62 combined discounts. Vito €438.98; E-Class/Renault €424.18; Sprinter €572.19. [Step 2 cards and breakdown](evidence/preview-owast19f5-return-3-stops-step2-desktop-1440-2026-12-17.jpg) · [Step 3 review](evidence/preview-owast19f5-return-3-stops-step3-desktop-1440-2026-12-17.jpg). No booking or payment request occurred. Pickup 18 Dec 2026 12:00 and return 13:37 the same day was a price-calculation fixture; trip feasibility/time-spacing was not assessed.
- Current-revision E-Class capacity guard, same 4-passenger draft, BrowserOS 1440×900: selecting the 3-seat E-Class left the V-Class selected and €468.58 total unchanged, displayed “Mercedes-Benz E-Class fits up to 3 passengers, 2 large bags and 2 cabin bags. Choose another vehicle or reduce the selected quantity.” [Screenshot](evidence/preview-owast19f5-eclass-capacity-block-return-mobile-desktop-1440-2026-12-17.jpg). No booking/payment request occurred.
- Current production deployment and latest QA homepage retest, 17 December: BrowserOS opened production deployment `dpl_CVcQnvbBFxjMb2GmocBhVVnVvuCG` (commit `a1322dc`) and confirmed “VERIFIED CLIENT TESTIMONIALS” and three “Verified Client” labels remain on the deployed homepage; `locations.js` returned HTTP 200. [Production screenshot](evidence/production-alias-current-home-2026-12-17.jpg) · [deployment/DOM record](evidence/production-alias-current-home-2026-12-17.json). The same session opened latest QA Preview commit `29fc98a`: headline reads “Travel Salzburg EU & The Alps in Mercedes Luxury”, no review claim matches were found, and the owner-confirmed address plus `tel:+436601640064`, `https://wa.me/436601640064`, and `mailto:info@petranstaxisalzburg.com` targets were present. [QA screenshot](evidence/preview-29fc98a-homepage-desktop-1676x1029.jpg) · [DOM/link record](evidence/preview-29fc98a-homepage-desktop-2026-12-17.json). Both screenshots are 1676×1029 BrowserOS desktop frames; console was not captured during this check.
- The latest QA German homepage was also inspected at `/de/` in BrowserOS: German title and heading were present, the owner-confirmed address appeared, and no review/testimonial/rating claim lines matched. [German screenshot](evidence/preview-29fc98a-homepage-de-desktop-1676x1029.jpg) · [DOM record](evidence/preview-29fc98a-homepage-de-desktop-2026-12-17.json). This is a desktop content spot-check only; console and German booking flow are separate checks.
- Multilingual AI claim, QA commit `29fc98a`: BrowserOS chat header says “Online (EN / DE / HI / UR)”. Sending a Devanagari question through the English UI returned an English reply; `/api/chat` returned 200. Direct `lang=hi` and `lang=ur` requests both returned the same Romanized fallback text, not distinct Hindi and Urdu responses. [Browser screenshot](evidence/preview-29fc98a-ai-hindi-ui-desktop-1676x1029.jpg) · [sanitized request/response record](evidence/preview-29fc98a-ai-hindi-ui-desktop-2026-12-17.json). The main site and booking language selectors remain EN/DE only. No booking/payment was submitted.
- Current production location-search failure and QA retest, 17 December: On production deployment `dpl_CVcQnvbBFxjMb2GmocBhVVnVvuCG`, BrowserOS typed “Ignaz Harrer Straße 45, Salzburg” into pickup. No suggestions or address-search request appeared, while the right-hand summary remained Airport → Hallstatt at 5.5 km and €42.75 cash despite the changed pickup text. The loaded production `/locations.js` returned 200; a read-only script fetch showed undeclared `KNOWN_PLACES` at line 833. Direct read-only API probes returned `/api/health` 200, `/api/stripe/config` 200 in test mode, and `/api/locations/search` 404 (`Cannot GET /api/locations/search`). [Production screenshot](evidence/production-alias-location-search-current-desktop-2026-12-17.jpg) · [network/DOM evidence and console limitation](evidence/production-alias-location-search-current-desktop-2026-12-17.json). On READY QA commit `29fc98a`, the same real address returned two suggestions via `/api/locations/search` 200; selecting the street result routed to Hallstatt at 85.8 km and €228.23 cash (`€240.24 − €12.01`). OSRM returned 200; injected page-error and console-error listeners captured none during the action. [Suggestion screenshot](evidence/preview-29fc98a-location-suggestions-desktop-1676x1029.jpg) · [selected route screenshot](evidence/preview-29fc98a-location-route-desktop-1676x1029.jpg) · [browser trace](evidence/preview-29fc98a-location-search-desktop-2026-12-17.json). This latest-revision check was desktop 1676×1029; mobile address evidence remains the earlier QA commit `5a5d4b9`.
- Session-only contact storage, READY QA Preview commit `29fc98a` (`dpl_EnKk7SHcetQJ3FZvwFkisLit5p8j`): [synthetic cash confirmation screenshot](evidence/preview-29fc98a-session-only-confirmation-1676x1029.jpg) · [BrowserOS storage/HTTP/console and test record](evidence/preview-29fc98a-session-only-contact-2026-12-17.json). The synthetic `PET-202612-031` booking returned HTTP 201 and €218.12 cash. BrowserOS observed no persistent localStorage profile, same-tab refresh restored fields from sessionStorage, and a fresh tab had no profile/contact prefill. Console clean; QA notifications off and no WhatsApp dispatch click. Viewport 1676×1029, not mobile.

- Latest live address-search retest, READY QA Preview commit `5a5d4b9`, deployment `dpl_BwTNYSUAUf4KNsLpa9VqyYvzYufX`: BrowserOS mobile 390×844 returned a real Ignaz-Harrer-Straße suggestion, selected it, and recomputed 86.4 km / €229.82 V-Class cash to Hallstatt. A nonsense address cleared the estimate and was blocked at Continue with a clear choose-a-suggestion-or-pin instruction; no booking/payment requests or console errors. [Suggestion screenshot](evidence/preview-5a5d4b9-address-suggestion-ignaz-mobile-390.jpg) · [nonsense-address screenshot](evidence/preview-5a5d4b9-address-nonsense-mobile-390.jpg) · [blocked-progression screenshot](evidence/preview-5a5d4b9-address-validation-block-mobile-390.jpg) · [record](evidence/preview-5a5d4b9-location-search-mobile-390.json). One earlier diagnostic API request returned 503 before a retry returned 200; this pass does not establish a sustained outage. Map pin placement and independent route-distance benchmarking remain open.

- Latest AI quote localization, READY QA Preview commit `5a5d4b9`: German Hallstatt quote at 390×844 [screenshot](evidence/preview-5a5d4b9-ai-hallstatt-german-mobile-390.jpg) · [trace](evidence/preview-5a5d4b9-ai-hallstatt-german-mobile-390.json) and English at 1440×900 [screenshot](evidence/preview-5a5d4b9-ai-hallstatt-english-desktop-1440.jpg) · [trace](evidence/preview-5a5d4b9-ai-hallstatt-english-desktop-1440.json). Both `/api/chat` calls returned HTTP 200 in about 1.9s with 82.1 km and matching vehicle prices. German fare/van labels are localized; both browser consoles had no errors/warnings and neither viewport had horizontal overflow. These are chatbot quote checks only; full booking/payment flows were not retested on this revision. The 82.1 km route differs by €0.28 from the approximate 82 km benchmark; confirm distance precision before treating that example as an exact acceptance value.
- Latest booking validation smoke, READY QA Preview commit `5a5d4b9`: [390×844 screenshot](evidence/preview-5a5d4b9-booking-airport-flight-validation-mobile-390.jpg) · [BrowserOS trace](evidence/preview-5a5d4b9-booking-airport-flight-validation-mobile-390.json). Existing browser draft restored a real OSRM route at 82 km and €218.12 cash; empty required flight number kept the form at Step 1 with an actionable message. Main booking scripts and route returned HTTP 200, console was clear, and no horizontal overflow. No booking/payment submitted. This is not a clean-profile persistence test.
- Latest current-revision capacity retest, READY QA Preview commit `5a5d4b9`: [vehicle cards](evidence/preview-5a5d4b9-vehicle-cards-mobile-390.jpg) · [browser trace](evidence/preview-5a5d4b9-vehicle-cards-mobile-390.json) and [four-passenger E-Class rejection screenshot](evidence/preview-5a5d4b9-eclass-capacity-block-mobile-390.jpg) · [trace](evidence/preview-5a5d4b9-eclass-capacity-block-mobile-390.json). At 390×844, the four-category mobile fare cards matched the €218.12 sticky total for the selected V-Class; E-Class was blocked with its 3-passenger/2-large-bag/2-cabin-bag limit and the prior V-Class total remained. The owner subsequently approved the advertised 12-seat Sprinter at €3.50/km; its real availability, baggage limit and pricing behavior remain to be verified. Console clean; no overflow; no booking/payment submitted.
- Latest Step 3 review, READY QA Preview commit `5a5d4b9`: synthetic Test User / test@example.com / +43 660 000 0000, future 18 Dec 2026 at 12:00, Airport → Hallstatt, four passengers, V-Class, cash, 82 km. [390×844 review screenshot](evidence/preview-5a5d4b9-step3-review-mobile-390.jpg) · [BrowserOS record](evidence/preview-5a5d4b9-step3-review-mobile-390.json). Step 1, sticky summary and Step 3 review all displayed €218.12, split as €229.60 − €11.48. Browser console was clean and no overflow; no booking/payment request occurred because final confirmation was withheld. Latest-revision DE/desktop/card parity remain unverified.
- Latest Step 3 validation on the same Preview: invalid email [screenshot](evidence/preview-5a5d4b9-invalid-email-validation-mobile-390.jpg) · [trace](evidence/preview-5a5d4b9-invalid-email-validation-mobile-390.json); invalid phone [screenshot](evidence/preview-5a5d4b9-invalid-phone-validation-mobile-390.jpg) · [trace](evidence/preview-5a5d4b9-invalid-phone-validation-mobile-390.json). Each attempt stopped client-side at Step 3 with a specific correction; no booking/payment API request occurred, console clean. No submit.
- Latest German booking review, READY Preview commit `5a5d4b9`: [390×844 screenshot](evidence/preview-5a5d4b9-step3-review-german-mobile-390.jpg) · [BrowserOS record](evidence/preview-5a5d4b9-step3-review-german-mobile-390.json). Same synthetic future draft was switched to DE, reopened at step 1, and advanced again to Step 3. Labels/review were German; 82 km V-Class review and sticky summary both showed €218.12. No booking/payment request, console error or mobile overflow. German desktop, card, invalid-field and submit paths remain unverified.
- Latest German desktop review, same READY Preview: [1440×900 screenshot](evidence/preview-5a5d4b9-step3-review-german-desktop-1440.jpg) · [BrowserOS record](evidence/preview-5a5d4b9-step3-review-german-desktop-1440.json). The review and sticky total both remained €218.12, German labels were rendered without horizontal overflow, and console was clear. This checks only the DE Step 3 review; no final submit.

[Deployment identity](evidence/vercel-deployment.json) · [Local fixture output](evidence/guards.txt)

- AI transfer-intent fix, READY Preview commit `3997996`: [English desktop screenshot](evidence/preview-3997996-ai-transfer-en-desktop.jpg) · [German desktop screenshot](evidence/preview-3997996-ai-transfer-de-desktop.jpg) · [English 390×844 CSS iframe screenshot](evidence/preview-3997996-ai-transfer-en-mobile-390.jpg) · [German 390×844 CSS iframe screenshot](evidence/preview-3997996-ai-transfer-de-mobile-390.jpg) · [BrowserOS/network/console record](evidence/preview-3997996-ai-transfer-desktop.json). All four `/api/chat` requests returned HTTP 200 with the corrected localized transfer answer. Native-device behavior and target desktop 1440×900 remain unverified.
- AI tour-intent regression, same Preview commit: [English 390×844 Hallstatt tour](evidence/preview-3997996-ai-hallstatt-tour-en-mobile-390.jpg) · [German 390×844 Hallstatt tour](evidence/preview-3997996-ai-hallstatt-tour-de-mobile-390.jpg) · [responses and HTTP timings](evidence/preview-3997996-ai-transfer-desktop.json). Both `/api/chat` replies and the displayed tour cards retained the €450 flat 8-hour tour offer.

## Preview

| Case | Screen | Evidence |
|---|---|---|
| preview-i7-browseros-mobile-390 • fresh Preview payment and calculator smoke, 17 Dec 2026 | [City cash fare](evidence/preview-i7-city-fare-mobile-390.png) · [E-Class capacity warning](evidence/preview-i7-eclass-capacity-block-mobile-390.png) · [invalid-address guard](evidence/preview-i7-nonsense-address-validation-mobile-390.png) · [card review](evidence/preview-i7-review-stripe-mobile-390.png) · [Stripe-hosted form](evidence/preview-i7-stripe-checkout-form-mobile-390.png) · [test-paid confirmation still pending owner](evidence/preview-i7-confirmation-paid-mobile-390.png) | [Stripe PaymentIntent, amount/status/metadata, config response, location/OSRM network entries and limitations](evidence/preview-i7-browseros-mobile-stripe-success-2026-12-17.json) |
| preview-i7-de-booking-browseros • German synthetic cash flow | [Capacity block](evidence/preview-i7-de-capacity-block-mobile-390.png) · [390×844 review](evidence/preview-i7-de-review-mobile-390.png) · [390×844 confirmation](evidence/preview-i7-de-confirmation-mobile-390.png) · [1440×900 review](evidence/preview-i7-de-review-desktop-1440.png) | [German locale, HTTP 201, booking reference/status and limits](evidence/preview-i7-de-booking-browseros-2026-12-17.json) |
| preview-132e92a-currency-mobile-390 | [English step-1 estimate](evidence/preview-132e92a-en-currency-mobile-390.jpg) · [German step-1 estimate](evidence/preview-132e92a-de-currency-mobile-390.jpg) | [English observation](evidence/preview-132e92a-en-currency-mobile-390.json) · [German observation](evidence/preview-132e92a-de-currency-mobile-390.json) |
| preview-23cd0dd-en-review-capacity-mobile-390 | [Capacity rejection](evidence/preview-23cd0dd-en-capacity-mobile-390.jpg) · [E-Class review](evidence/preview-23cd0dd-en-eclass-review-mobile-390.jpg) | [Capacity and review observations](evidence/preview-23cd0dd-en-capacity-mobile-390.json) · [Review total](evidence/preview-23cd0dd-en-eclass-review-mobile-390.json) |
| preview-23cd0dd-en-empty-name-mobile-390 | [Inline error](evidence/preview-23cd0dd-en-empty-name-mobile-390.jpg) | [Validation observation](evidence/preview-23cd0dd-en-empty-name-mobile-390.json) |
| preview-e341-3ds-mobile-390 | [Challenge](evidence/preview-e341-3ds-challenge-mobile-390.jpg) · [failed challenge and retry](evidence/preview-e341-3ds-fail-retry-mobile-390.jpg) · [retry success](evidence/preview-e341-3ds-retry-success-mobile-390.jpg) | [Challenge success](evidence/preview-e341-3ds-success-mobile-390.json) · [failure state](evidence/preview-e341-3ds-fail-retry-mobile-390.json) · [same-PI retry readback](evidence/preview-e341-3ds-retry-success-mobile-390.json) |
| preview-b1bfca6-stripe-9995-cash-mobile-390 | [Decline state](evidence/preview-b1bfca6-stripe-decline-mobile-390.png) · [same-reference receipt](evidence/preview-b1bfca6-stripe-decline-cash-confirmation-mobile-390.jpg) · [cash total and terms](evidence/preview-b1bfca6-stripe-decline-cash-details-mobile-390.jpg) | [BrowserOS, API status and sanitized network evidence](evidence/preview-b1bfca6-stripe-9995-cash-mobile-390.json) |
| preview-b1bfca6-fleet-cards-mobile-390 | [Full-page step-2 cards](evidence/preview-b1bfca6-fleet-cards-mobile-390.webp) | [BrowserOS inventory and independent source comparison](evidence/preview-b1bfca6-fleet-cards-mobile-390.json) |
| preview-b1bfca6-stripe-amount-tamper-mobile-390 | [Tampered request rejection](evidence/preview-b1bfca6-stripe-amount-tamper-mobile-390.jpg) · [untampered retry form](evidence/preview-b1bfca6-stripe-amount-tamper-retry-mobile-390.jpg) | [BrowserOS network statuses, authenticated booking state and test mode](evidence/preview-b1bfca6-stripe-amount-tamper-mobile-390.json) |
| preview-b1bfca6-location-flow-mobile-390 | [Photon suggestions](evidence/preview-b1bfca6-location-suggestions-mobile-390.jpg) · [selected route](evidence/preview-b1bfca6-location-route-mobile-390.jpg) · [nonsense address](evidence/preview-b1bfca6-location-nonsense-mobile-390.jpg) · [map pin route](evidence/preview-b1bfca6-map-pin-route-mobile-390.jpg) | [BrowserOS search, reverse geocoding, OSRM and fare evidence](evidence/preview-b1bfca6-location-flow-mobile-390.json) |
| preview-47933f8-airport-hallstatt-calculator-mobile-390 | [Step-2 vehicle cards and sticky cash total](evidence/preview-47933f8-hallstatt-vclass-vehicles-mobile-390.jpg) · [card-mode review](evidence/preview-47933f8-hallstatt-vclass-card-review-mobile-390.jpg) · [cash-fallback review](evidence/preview-47933f8-hallstatt-vclass-review-mobile-390.jpg) | [BrowserOS route, OSRM status, exact four-vehicle calculator matrix and Stripe fallback trace](evidence/preview-47933f8-hallstatt-calculator-mobile-390.json) |
| Stripe sandbox endpoint for QA Preview | [Active branch-alias endpoint; signing secret masked](evidence/stripe-test-webhook-destination-20261216.jpg) | [Endpoint ID, selected events, health and missing-credentials boundary](evidence/stripe-webhook-setup-20261216.json) |
| Latest Vercel Stripe variable inventory | [Sanitized names, scopes, timestamps and latest Preview deployment](evidence/vercel-stripe-env-metadata-2026-12-16.json) | Secret values remain unread; runtime configuration still requires BrowserOS recheck |
| Stripe key hygiene and full npm audit | [Sanitized key-prefix scan](evidence/stripe-key-hygiene-2026-12-16.json) · [full npm audit: zero vulnerabilities](evidence/npm-audit-2026-12-16.txt) · [initial sandbox DNS failures](evidence/npm-audit-network-failure-2026-12-16.txt) | Local key is test mode and ignored; Vercel values were not decrypted |
| Repository vs Vercel framework inventory | [Tracked file inventory and mismatch](evidence/repo-nextjs-inventory-2026-12-16.txt) | Current repo has no root Next.js app; owner confirmation remains open |
| Current QA branch deployment smoke, commit `abb862c` | — | [BrowserOS health, booking HTML and Stripe config](evidence/preview-abb862c-browseros-smoke.json) |
| preview-8223e2d-location-dedup-mobile-390 | [390×844 suggestions and selected route](evidence/preview-8223e2d-location-dedup-mobile-390.jpg) | [BrowserOS dedupe, HTTP 200, route distance and fare](evidence/preview-8223e2d-location-dedup-mobile-390.json) |
| preview-91be02f-location-mobile-390 | [All four suggestions visible](evidence/preview-91be02f-location-suggestions-mobile-390.jpg) · [selected route and fare](evidence/preview-91be02f-location-route-mobile-390.jpg) | [BrowserOS viewport, popup bounds, HTTP status and fare calculation](evidence/preview-91be02f-location-mobile-390.json) |
| preview-91be02f-de-location-suggestions-mobile-390-before | [German popup partly covered by the fare bar](evidence/preview-91be02f-de-location-suggestions-mobile-390-before.jpg) | [DE overlay reproduction; follow-up fix retest pending](REPORT.md) |
| preview-2b9448e-de-location-mobile-390 | [German suggestions visible](evidence/preview-2b9448e-de-location-suggestions-mobile-390.jpg) · [selected German route](evidence/preview-2b9448e-de-location-route-mobile-390.jpg) | [BrowserOS labels, popup bounds, HTTP 200, localized fare and language check](evidence/preview-2b9448e-de-location-mobile-390.json) |
| preview-2b9448e-calculator-mobile-390 | [City card review](evidence/preview-2b9448e-city-review-card-mobile-390.jpg) · [82 km V-Class cards](evidence/preview-2b9448e-hallstatt-card-vehicles-mobile-390.jpg) · [E-Class capacity guard](evidence/preview-2b9448e-eclass-capacity-block-mobile-390.jpg) · [3-stop return cash review](evidence/preview-2b9448e-hallstatt-renault-return-3stops-cash-review-mobile-390.jpg) · [Zell tour cash quote](evidence/preview-2b9448e-tour-zell-am-see-cash-mobile-390.jpg) · [Vienna route](evidence/preview-2b9448e-vienna-route-mobile-390.jpg) · [Prague route](evidence/preview-2b9448e-prague-route-mobile-390.jpg) | [Complete 390×844 expected/actual calculator record and all screenshot names](evidence/preview-2b9448e-calculator-mobile-390.json) · [Detailed calculator matrix](../CALCULATOR.md) |
| preview-2b9448e-de-draft-restored-mobile-390 | [German Step 3 review after refresh/re-entry](evidence/preview-2b9448e-de-draft-restored-mobile-390.jpg) | [BrowserOS synthetic-flow and price record](evidence/preview-2b9448e-de-draft-restored-mobile-390.json) |
| ai-transfer-fallback-before-after | [Preview misrouted Hallstatt transfer](evidence/preview-2b9448e-ai-transfer-misroute-mobile-390.jpg) · [local English fixed response](evidence/local-ai-transfer-en-mobile-390.jpg) · [local German fixed response](evidence/local-ai-transfer-de-mobile-390.jpg) | [Preview network/console response and local BrowserOS + regression test evidence](evidence/ai-transfer-fallback-before-after.json) |
| preview-booking-desktop | [JPEG](evidence/preview-booking-desktop.jpg) | [JSON](evidence/preview-booking-desktop.json) |
| preview-booking-mobile | [JPEG](evidence/preview-booking-mobile.jpg) | [JSON](evidence/preview-booking-mobile.json) |
| preview-de-booking-desktop | [JPEG](evidence/preview-de-booking-desktop.jpg) | [JSON](evidence/preview-de-booking-desktop.json) |
| preview-de-booking-mobile | [JPEG](evidence/preview-de-booking-mobile.jpg) | [JSON](evidence/preview-de-booking-mobile.json) |
| preview-de-desktop-card-selected | [JPEG](evidence/preview-de-desktop-card-selected.jpg) | [JSON](evidence/preview-de-desktop-card-selected.json) |
| preview-de-desktop-continue | [JPEG](evidence/preview-de-desktop-continue.jpg) | [JSON](evidence/preview-de-desktop-continue.json) |
| preview-de-desktop-trip | [JPEG](evidence/preview-de-desktop-trip.jpg) | [JSON](evidence/preview-de-desktop-trip.json) |
| preview-de-home-desktop | [JPEG](evidence/preview-de-home-desktop.jpg) | [JSON](evidence/preview-de-home-desktop.json) |
| preview-de-home-mobile | [JPEG](evidence/preview-de-home-mobile.jpg) | [JSON](evidence/preview-de-home-mobile.json) |
| preview-de-mobile-card-selected | [JPEG](evidence/preview-de-mobile-card-selected.jpg) | [JSON](evidence/preview-de-mobile-card-selected.json) |
| preview-de-mobile-continue-recheck | [JPEG](evidence/preview-de-mobile-continue-recheck.jpg) | [JSON](evidence/preview-de-mobile-continue-recheck.json) |
| preview-de-mobile-recheck | [JPEG](evidence/preview-de-mobile-recheck.jpg) | [JSON](evidence/preview-de-mobile-recheck.json) |
| preview-de-mobile-trip | [JPEG](evidence/preview-de-mobile-trip.jpg) | [JSON](evidence/preview-de-mobile-trip.json) |
| preview-en-desktop-card-selected | [JPEG](evidence/preview-en-desktop-card-selected.jpg) | [JSON](evidence/preview-en-desktop-card-selected.json) |
| preview-en-desktop-continue | [JPEG](evidence/preview-en-desktop-continue.jpg) | [JSON](evidence/preview-en-desktop-continue.json) |
| preview-en-desktop-trip | [JPEG](evidence/preview-en-desktop-trip.jpg) | [JSON](evidence/preview-en-desktop-trip.json) |
| preview-en-mobile-card-selected | [JPEG](evidence/preview-en-mobile-card-selected.jpg) | [JSON](evidence/preview-en-mobile-card-selected.json) |
| preview-en-mobile-continue | [JPEG](evidence/preview-en-mobile-continue.jpg) | [JSON](evidence/preview-en-mobile-continue.json) |
| preview-en-mobile-trip | [JPEG](evidence/preview-en-mobile-trip.jpg) | [JSON](evidence/preview-en-mobile-trip.json) |
| preview-hallstatt-de-review | [JPEG](evidence/preview-hallstatt-de-review.jpg) | [JSON](evidence/preview-hallstatt-de-review.json) |
| preview-home-desktop | [JPEG](evidence/preview-home-desktop.jpg) | [JSON](evidence/preview-home-desktop.json) |
| preview-home-mobile | [JPEG](evidence/preview-home-mobile.jpg) | [JSON](evidence/preview-home-mobile.json) |
| preview-links | — | [JSON](evidence/preview-links.json) |
| preview-mobile-performance | — | [JSON](evidence/preview-mobile-performance.json) |
| preview-search-ignaz-mobile | [JPEG](evidence/preview-search-ignaz-mobile.jpg) | [JSON](evidence/preview-search-ignaz-mobile.json) |
| preview-aec4663-en-booking-mobile-390 | [capacity screen](evidence/preview-aec4663-en-capacity-mobile-390.webp) · [review screen](evidence/preview-aec4663-en-review-mobile-390.webp) | [BrowserOS flow, fare, capacity and refresh evidence](evidence/preview-aec4663-en-booking-mobile-390.json) |
| preview-aec4663-location-pin-before-fix-mobile-390 | [map pin screen](evidence/preview-aec4663-location-pin-mobile-390.webp) · [after apply](evidence/preview-latest-location-pin-applied-mobile-390.webp) | [BrowserOS CORS failure evidence](evidence/preview-aec4663-location-pin-before-fix-mobile-390.json) |
| preview-9163905-default-time-mobile-390 | [JPEG](evidence/preview-9163905-default-time-mobile-390.jpg) | [BrowserOS fresh default, local time and fare](evidence/preview-9163905-default-time-mobile-390.json) |
| preview-41977d8-stale-draft-mobile-390 | [JPEG](evidence/preview-41977d8-expired-draft-warning-mobile-390.jpg) | [BrowserOS stale draft, warning and recomputed fare](evidence/preview-41977d8-stale-draft-mobile-390.json) |
| preview-41977d8-cash-booking-mobile-390 | [Vehicle cards](evidence/preview-41977d8-vehicle-cards-mobile-390.jpg) · [review form](evidence/preview-41977d8-review-form-mobile-390.jpg) · [confirmation](evidence/preview-41977d8-cash-confirmation-mobile-390.jpg) | [BrowserOS booking receipt and API checks](evidence/preview-41977d8-cash-booking-mobile-390.json) |
| preview-41977d8-location-failure-mobile-390 | [Search 503](evidence/preview-41977d8-address-search-503-mobile-390.jpg) · [pin fallback](evidence/preview-41977d8-pin-fallback-503-mobile-390.jpg) | [BrowserOS network statuses and page errors](evidence/preview-41977d8-location-failure-mobile-390.json) |
| preview-8849597-address-search-desktop | [selected address and route](evidence/preview-8849597-address-search-desktop.jpg) · [suggestion list](evidence/preview-8849597-address-suggestions-desktop.jpg) · [nonsense address fallback](evidence/preview-8849597-nonsense-address-desktop.jpg) | [BrowserOS selections, route totals and fetch statuses](evidence/preview-8849597-address-search-desktop.json) |
| preview-8849597-stripe-4242-recovery | [Payment Element](evidence/preview-8849597-stripe-element-desktop.jpg) · [error after successful test payment](evidence/preview-8849597-stripe-4242-error-after-success-desktop.jpg) · [reconciled confirmation](evidence/preview-8849597-stripe-4242-reconciled-confirmation-desktop.jpg) | [PaymentIntent, browser/API statuses and QA flags](evidence/preview-8849597-stripe-4242-ui-mismatch-desktop.json) |

## Local

| Case | Screen | Evidence |
|---|---|---|
| local-current-browseros-mobile-390 | [Pickup search and fare](evidence/local-current-route-search-mobile-390.png) · [vehicle step](evidence/local-current-vehicle-cards-mobile-390.png) · [Sprinter selected (at capture time, before owner approval)](evidence/local-sprinter-selectable-mobile-390.png) | [BrowserOS addresses, resource statuses, card prices and console note](evidence/local-current-browseros-mobile-390.json) · [current local test summary](evidence/local-current-test-summary-20261216.json) |
| local-ai-de-capacity | [JPEG](evidence/local-ai-de-capacity.jpg) | [JSON](evidence/local-ai-de-capacity.json) |
| local-ai-de-hallstatt | [JPEG](evidence/local-ai-de-hallstatt.jpg) | [JSON](evidence/local-ai-de-hallstatt.json) |
| local-ai-de-handoff | [JPEG](evidence/local-ai-de-handoff.jpg) | [JSON](evidence/local-ai-de-handoff.json) |
| local-ai-de-home | [JPEG](evidence/local-ai-de-home.jpg) | [JSON](evidence/local-ai-de-home.json) |
| local-ai-de-notes | [JPEG](evidence/local-ai-de-notes.jpg) | [JSON](evidence/local-ai-de-notes.json) |
| local-ai-de-retest-hallstatt | [JPEG](evidence/local-ai-de-retest-hallstatt.jpg) | [JSON](evidence/local-ai-de-retest-hallstatt.json) |
| local-ai-de-retest-home | [JPEG](evidence/local-ai-de-retest-home.jpg) | [JSON](evidence/local-ai-de-retest-home.json) |
| local-ai-de-retest-vehicle | [JPEG](evidence/local-ai-de-retest-vehicle.jpg) | [JSON](evidence/local-ai-de-retest-vehicle.json) |
| local-ai-en-capacity | [JPEG](evidence/local-ai-en-capacity.jpg) | [JSON](evidence/local-ai-en-capacity.json) |
| local-reverse-geocode-proxy | — | [isolated test output](evidence/reverse-geocode-test.txt) |
| local-ai-en-hallstatt | [JPEG](evidence/local-ai-en-hallstatt.jpg) | [JSON](evidence/local-ai-en-hallstatt.json) |
| local-ai-en-handoff | [JPEG](evidence/local-ai-en-handoff.jpg) | [JSON](evidence/local-ai-en-handoff.json) |
| local-ai-en-home | [JPEG](evidence/local-ai-en-home.jpg) | [JSON](evidence/local-ai-en-home.json) |
| local-ai-en-notes | [JPEG](evidence/local-ai-en-notes.jpg) | [JSON](evidence/local-ai-en-notes.json) |
| local-ai-en-retest-hallstatt | [JPEG](evidence/local-ai-en-retest-hallstatt.jpg) | [JSON](evidence/local-ai-en-retest-hallstatt.json) |
| local-ai-en-retest-home | [JPEG](evidence/local-ai-en-retest-home.jpg) | [JSON](evidence/local-ai-en-retest-home.json) |
| local-ai-en-retest-vehicle | [JPEG](evidence/local-ai-en-retest-vehicle.jpg) | [JSON](evidence/local-ai-en-retest-vehicle.json) |
| local-airport-flight-required-mobile | [JPEG](evidence/local-airport-flight-required-mobile.jpg) | [JSON](evidence/local-airport-flight-required-mobile.json) |
| local-bad-email-mobile | [JPEG](evidence/local-bad-email-mobile.jpg) | [JSON](evidence/local-bad-email-mobile.json) |
| local-bad-phone-mobile | [JPEG](evidence/local-bad-phone-mobile.jpg) | [JSON](evidence/local-bad-phone-mobile.json) |
| local-blank-mobile | [JPEG](evidence/local-blank-mobile.jpg) | [JSON](evidence/local-blank-mobile.json) |
| local-booking-mobile | [JPEG](evidence/local-booking-mobile.jpg) | [JSON](evidence/local-booking-mobile.json) |
| local-cash-submit-mobile | [JPEG](evidence/local-cash-submit-mobile.jpg) | [JSON](evidence/local-cash-submit-mobile.json) |
| local-city-card-mobile | [JPEG](evidence/local-city-card-mobile.jpg) | [JSON](evidence/local-city-card-mobile.json) |
| local-city-cash-mobile | [JPEG](evidence/local-city-cash-mobile.jpg) | [JSON](evidence/local-city-cash-mobile.json) |
| local-city-vehicles-mobile | [JPEG](evidence/local-city-vehicles-mobile.jpg) | [JSON](evidence/local-city-vehicles-mobile.json) |
| local-de-capacity-blocked | [JPEG](evidence/local-de-capacity-blocked.jpg) | [JSON](evidence/local-de-capacity-blocked.json) |
| local-de-capacity-trip | [JPEG](evidence/local-de-capacity-trip.jpg) | [JSON](evidence/local-de-capacity-trip.json) |
| local-de-capacity-vehicles | [JPEG](evidence/local-de-capacity-vehicles.jpg) | [JSON](evidence/local-de-capacity-vehicles.json) |
| local-de-city3-card-review | [JPEG](evidence/local-de-city3-card-review.jpg) | [JSON](evidence/local-de-city3-card-review.json) |
| local-de-city3-cash-review | [JPEG](evidence/local-de-city3-cash-review.jpg) | [JSON](evidence/local-de-city3-cash-review.json) |
| local-de-city3-vehicles | [JPEG](evidence/local-de-city3-vehicles.jpg) | [JSON](evidence/local-de-city3-vehicles.json) |
| local-de-city4-card-review | [JPEG](evidence/local-de-city4-card-review.jpg) | [JSON](evidence/local-de-city4-card-review.json) |
| local-de-city4-cash-review | [JPEG](evidence/local-de-city4-cash-review.jpg) | [JSON](evidence/local-de-city4-cash-review.json) |
| local-de-city4-vehicles | [JPEG](evidence/local-de-city4-vehicles.jpg) | [JSON](evidence/local-de-city4-vehicles.json) |
| local-de-city8-card-review | [JPEG](evidence/local-de-city8-card-review.jpg) | [JSON](evidence/local-de-city8-card-review.json) |
| local-de-city8-cash-review | [JPEG](evidence/local-de-city8-cash-review.jpg) | [JSON](evidence/local-de-city8-cash-review.json) |
| local-de-city8-vehicles | [JPEG](evidence/local-de-city8-vehicles.jpg) | [JSON](evidence/local-de-city8-vehicles.json) |
| local-de-desktop-home | [JPEG](evidence/local-de-desktop-home.jpg) | [JSON](evidence/local-de-desktop-home.json) |
| local-de-desktop-review | [JPEG](evidence/local-de-desktop-review.jpg) | [JSON](evidence/local-de-desktop-review.json) |
| local-de-desktop-trip | [JPEG](evidence/local-de-desktop-trip.jpg) | [JSON](evidence/local-de-desktop-trip.json) |
| local-de-desktop-vehicles | [JPEG](evidence/local-de-desktop-vehicles.jpg) | [JSON](evidence/local-de-desktop-vehicles.json) |
| local-de-desktop-widget | [JPEG](evidence/local-de-desktop-widget.jpg) | [JSON](evidence/local-de-desktop-widget.json) |
| local-de-mobile-confirmation | [JPEG](evidence/local-de-mobile-confirmation.jpg) | [JSON](evidence/local-de-mobile-confirmation.json) |
| local-de-mobile-home | [JPEG](evidence/local-de-mobile-home.jpg) | [JSON](evidence/local-de-mobile-home.json) |
| local-de-mobile-review | [JPEG](evidence/local-de-mobile-review.jpg) | [JSON](evidence/local-de-mobile-review.json) |
| local-de-mobile-trip | [JPEG](evidence/local-de-mobile-trip.jpg) | [JSON](evidence/local-de-mobile-trip.json) |
| local-de-mobile-vehicles | [JPEG](evidence/local-de-mobile-vehicles.jpg) | [JSON](evidence/local-de-mobile-vehicles.json) |
| local-de-mobile-widget | [JPEG](evidence/local-de-mobile-widget.jpg) | [JSON](evidence/local-de-mobile-widget.json) |
| local-de-refresh-hours | [JPEG](evidence/local-de-refresh-hours.jpg) | [JSON](evidence/local-de-refresh-hours.json) |
| local-de-refresh-tour4 | [JPEG](evidence/local-de-refresh-tour4.jpg) | [JSON](evidence/local-de-refresh-tour4.json) |
| local-de-retake-back | [JPEG](evidence/local-de-retake-back.jpg) | [JSON](evidence/local-de-retake-back.json) |
| local-de-retake-block | [JPEG](evidence/local-de-retake-block.jpg) | [JSON](evidence/local-de-retake-block.json) |
| local-de-retake-draft | [JPEG](evidence/local-de-retake-draft.jpg) | [JSON](evidence/local-de-retake-draft.json) |
| local-de-retake-forward | [JPEG](evidence/local-de-retake-forward.jpg) | [JSON](evidence/local-de-retake-forward.json) |
| local-de-retake-reopen | [JPEG](evidence/local-de-retake-reopen.jpg) | [JSON](evidence/local-de-retake-reopen.json) |
| local-de-retake-review | [JPEG](evidence/local-de-retake-review.jpg) | [JSON](evidence/local-de-retake-review.json) |
| local-de-retake-trip | [JPEG](evidence/local-de-retake-trip.jpg) | [JSON](evidence/local-de-retake-trip.json) |
| local-de-tour4-review | [JPEG](evidence/local-de-tour4-review.jpg) | [JSON](evidence/local-de-tour4-review.json) |
| local-en-desktop-home | [JPEG](evidence/local-en-desktop-home.jpg) | [JSON](evidence/local-en-desktop-home.json) |
| local-en-desktop-review | [JPEG](evidence/local-en-desktop-review.jpg) | [JSON](evidence/local-en-desktop-review.json) |
| local-en-desktop-trip | [JPEG](evidence/local-en-desktop-trip.jpg) | [JSON](evidence/local-en-desktop-trip.json) |
| local-en-desktop-vehicles | [JPEG](evidence/local-en-desktop-vehicles.jpg) | [JSON](evidence/local-en-desktop-vehicles.json) |
| local-en-desktop-widget | [JPEG](evidence/local-en-desktop-widget.jpg) | [JSON](evidence/local-en-desktop-widget.json) |
| local-en-draft | [JPEG](evidence/local-en-draft.jpg) | [JSON](evidence/local-en-draft.json) |
| local-en-mobile-confirmation | [JPEG](evidence/local-en-mobile-confirmation.jpg) | [JSON](evidence/local-en-mobile-confirmation.json) |
| local-en-mobile-home | [JPEG](evidence/local-en-mobile-home.jpg) | [JSON](evidence/local-en-mobile-home.json) |
| local-en-mobile-review | [JPEG](evidence/local-en-mobile-review.jpg) | [JSON](evidence/local-en-mobile-review.json) |
| local-en-mobile-trip | [JPEG](evidence/local-en-mobile-trip.jpg) | [JSON](evidence/local-en-mobile-trip.json) |
| local-en-mobile-vehicles | [JPEG](evidence/local-en-mobile-vehicles.jpg) | [JSON](evidence/local-en-mobile-vehicles.json) |
| local-en-mobile-widget | [JPEG](evidence/local-en-mobile-widget.jpg) | [JSON](evidence/local-en-mobile-widget.json) |
| local-hallstatt-card-mobile | [JPEG](evidence/local-hallstatt-card-mobile.jpg) | [JSON](evidence/local-hallstatt-card-mobile.json) |
| local-hallstatt-review-mobile | [JPEG](evidence/local-hallstatt-review-mobile.jpg) | [JSON](evidence/local-hallstatt-review-mobile.json) |
| local-hallstatt-vehicles-mobile | [JPEG](evidence/local-hallstatt-vehicles-mobile.jpg) | [JSON](evidence/local-hallstatt-vehicles-mobile.json) |
| local-ignaz-mobile | [JPEG](evidence/local-ignaz-mobile.jpg) | [JSON](evidence/local-ignaz-mobile.json) |
| local-map-pin-mobile | [JPEG](evidence/local-map-pin-mobile.jpg) | [JSON](evidence/local-map-pin-mobile.json) |
| local-map-selected-mobile | [JPEG](evidence/local-map-selected-mobile.jpg) | [JSON](evidence/local-map-selected-mobile.json) |
| local-nonsense-mobile | [JPEG](evidence/local-nonsense-mobile.jpg) | [JSON](evidence/local-nonsense-mobile.json) |
| local-one-way-mobile | [JPEG](evidence/local-one-way-mobile.jpg) | [JSON](evidence/local-one-way-mobile.json) |
| local-past-date-mobile | [JPEG](evidence/local-past-date-mobile.jpg) | [JSON](evidence/local-past-date-mobile.json) |
| local-prague-mobile | [JPEG](evidence/local-prague-mobile.jpg) | [JSON](evidence/local-prague-mobile.json) |
| local-qa-30min-trip | [JPEG](evidence/local-qa-30min-trip.jpg) | [JSON](evidence/local-qa-30min-trip.json) |
| local-qa-30min-vehicles | [JPEG](evidence/local-qa-30min-vehicles.jpg) | [JSON](evidence/local-qa-30min-vehicles.json) |
| local-qa-e-class-card | [JPEG](evidence/local-qa-e-class-card.jpg) | [JSON](evidence/local-qa-e-class-card.json) |
| local-qa-e-class-cash | [JPEG](evidence/local-qa-e-class-cash.jpg) | [JSON](evidence/local-qa-e-class-cash.json) |
| local-qa-e-class-vehicles | [JPEG](evidence/local-qa-e-class-vehicles.jpg) | [JSON](evidence/local-qa-e-class-vehicles.json) |
| local-qa-extras | [JPEG](evidence/local-qa-extras.jpg) | [JSON](evidence/local-qa-extras.json) |
| local-qa-hallstatt-vehicles | [JPEG](evidence/local-qa-hallstatt-vehicles.jpg) | [JSON](evidence/local-qa-hallstatt-vehicles.json) |
| local-qa-hard-refresh | [JPEG](evidence/local-qa-hard-refresh.jpg) | [JSON](evidence/local-qa-hard-refresh.json) |
| local-qa-notes-after | [JPEG](evidence/local-qa-notes-after.jpg) | [JSON](evidence/local-qa-notes-after.json) |
| local-qa-notes-before | [JPEG](evidence/local-qa-notes-before.jpg) | [JSON](evidence/local-qa-notes-before.json) |
| local-qa-renault-card | [JPEG](evidence/local-qa-renault-card.jpg) | [JSON](evidence/local-qa-renault-card.json) |
| local-qa-renault-cash | [JPEG](evidence/local-qa-renault-cash.jpg) | [JSON](evidence/local-qa-renault-cash.json) |
| local-qa-renault-vehicles | [JPEG](evidence/local-qa-renault-vehicles.jpg) | [JSON](evidence/local-qa-renault-vehicles.json) |
| local-qa-return-cash-review | [JPEG](evidence/local-qa-return-cash-review.jpg) | [JSON](evidence/local-qa-return-cash-review.json) |
| local-qa-return-stops | [JPEG](evidence/local-qa-return-stops.jpg) | [JSON](evidence/local-qa-return-stops.json) |
| local-qa-stop1-review | [JPEG](evidence/local-qa-stop1-review.jpg) | [JSON](evidence/local-qa-stop1-review.json) |
| local-qa-stop1-vehicles | [JPEG](evidence/local-qa-stop1-vehicles.jpg) | [JSON](evidence/local-qa-stop1-vehicles.json) |
| local-qa-stop2-review | [JPEG](evidence/local-qa-stop2-review.jpg) | [JSON](evidence/local-qa-stop2-review.json) |
| local-qa-stop2-vehicles | [JPEG](evidence/local-qa-stop2-vehicles.jpg) | [JSON](evidence/local-qa-stop2-vehicles.json) |
| local-qa-stop3-review | [JPEG](evidence/local-qa-stop3-review.jpg) | [JSON](evidence/local-qa-stop3-review.json) |
| local-qa-stop3-vehicles | [JPEG](evidence/local-qa-stop3-vehicles.jpg) | [JSON](evidence/local-qa-stop3-vehicles.json) |
| local-qa-trip | [JPEG](evidence/local-qa-trip.jpg) | [JSON](evidence/local-qa-trip.json) |
| local-qa-v-class-card | [JPEG](evidence/local-qa-v-class-card.jpg) | [JSON](evidence/local-qa-v-class-card.json) |
| local-qa-v-class-cash | [JPEG](evidence/local-qa-v-class-cash.jpg) | [JSON](evidence/local-qa-v-class-cash.json) |
| local-qa-v-class-vehicles | [JPEG](evidence/local-qa-v-class-vehicles.jpg) | [JSON](evidence/local-qa-v-class-vehicles.json) |
| local-qa-vito-card | [JPEG](evidence/local-qa-vito-card.jpg) | [JSON](evidence/local-qa-vito-card.json) |
| local-qa-vito-cash | [JPEG](evidence/local-qa-vito-cash.jpg) | [JSON](evidence/local-qa-vito-cash.json) |
| local-qa-vito-vehicles | [JPEG](evidence/local-qa-vito-vehicles.jpg) | [JSON](evidence/local-qa-vito-vehicles.json) |
| local-return-before-mobile | [JPEG](evidence/local-return-before-mobile.jpg) | [JSON](evidence/local-return-before-mobile.json) |
| local-return-card-mobile | [JPEG](evidence/local-return-card-mobile.jpg) | [JSON](evidence/local-return-card-mobile.json) |
| local-return-cash-mobile | [JPEG](evidence/local-return-cash-mobile.jpg) | [JSON](evidence/local-return-cash-mobile.json) |
| local-return-vehicles-mobile | [JPEG](evidence/local-return-vehicles-mobile.jpg) | [JSON](evidence/local-return-vehicles-mobile.json) |
| local-same-location-mobile | [JPEG](evidence/local-same-location-mobile.jpg) | [JSON](evidence/local-same-location-mobile.json) |
| local-stop-1-mobile | [JPEG](evidence/local-stop-1-mobile.jpg) | [JSON](evidence/local-stop-1-mobile.json) |
| local-stop-2-mobile | [JPEG](evidence/local-stop-2-mobile.jpg) | [JSON](evidence/local-stop-2-mobile.json) |
| local-stop-3-mobile | [JPEG](evidence/local-stop-3-mobile.jpg) | [JSON](evidence/local-stop-3-mobile.json) |
| local-stripe-3ds-abandon-init | [JPEG](evidence/local-stripe-3ds-abandon-init.jpg) | [JSON](evidence/local-stripe-3ds-abandon-init.json) |
| local-stripe-3ds-init | [JPEG](evidence/local-stripe-3ds-init.jpg) | [JSON](evidence/local-stripe-3ds-init.json) |
| local-stripe-decline-init | [JPEG](evidence/local-stripe-decline-init.jpg) | [JSON](evidence/local-stripe-decline-init.json) |
| local-stripe-initialization | [JPEG](evidence/local-stripe-initialization.jpg) | [JSON](evidence/local-stripe-initialization.json) |
| local-stripe-new-request | [JPEG](evidence/local-stripe-new-request.jpg) | [JSON](evidence/local-stripe-new-request.json) |
| local-stripe-retry | [JPEG](evidence/local-stripe-retry.jpg) | [JSON](evidence/local-stripe-retry.json) |
| local-stripe-unconfigured-mobile | [JPEG](evidence/local-stripe-unconfigured-mobile.jpg) | [JSON](evidence/local-stripe-unconfigured-mobile.json) |
| local-tour-3-mobile | [JPEG](evidence/local-tour-3-mobile.jpg) | [JSON](evidence/local-tour-3-mobile.json) |
| local-tour-4-mobile | [JPEG](evidence/local-tour-4-mobile.jpg) | [JSON](evidence/local-tour-4-mobile.json) |
| local-tour-8-mobile | [JPEG](evidence/local-tour-8-mobile.jpg) | [JSON](evidence/local-tour-8-mobile.json) |
| local-tour-bad-gastein-mobile | [JPEG](evidence/local-tour-bad-gastein-mobile.jpg) | [JSON](evidence/local-tour-bad-gastein-mobile.json) |
| local-tour-eagles-nest-mobile | [JPEG](evidence/local-tour-eagles-nest-mobile.jpg) | [JSON](evidence/local-tour-eagles-nest-mobile.json) |
| local-tour-grossglockner-mobile | [JPEG](evidence/local-tour-grossglockner-mobile.jpg) | [JSON](evidence/local-tour-grossglockner-mobile.json) |
| local-tour-hallstatt-mobile | [JPEG](evidence/local-tour-hallstatt-mobile.jpg) | [JSON](evidence/local-tour-hallstatt-mobile.json) |
| local-tour-innsbruck-mobile | [JPEG](evidence/local-tour-innsbruck-mobile.jpg) | [JSON](evidence/local-tour-innsbruck-mobile.json) |
| local-tour-innsbruck-swarovski-mobile | [JPEG](evidence/local-tour-innsbruck-swarovski-mobile.jpg) | [JSON](evidence/local-tour-innsbruck-swarovski-mobile.json) |
| local-tour-kaprun-zell-am-see-mobile | [JPEG](evidence/local-tour-kaprun-zell-am-see-mobile.jpg) | [JSON](evidence/local-tour-kaprun-zell-am-see-mobile.json) |
| local-tour-sound-of-music-mobile | [JPEG](evidence/local-tour-sound-of-music-mobile.jpg) | [JSON](evidence/local-tour-sound-of-music-mobile.json) |
| local-tour-swarovski-crystal-worlds-mobile | [JPEG](evidence/local-tour-swarovski-crystal-worlds-mobile.jpg) | [JSON](evidence/local-tour-swarovski-crystal-worlds-mobile.json) |
| local-tour-werfen-ice-caves-mobile | [JPEG](evidence/local-tour-werfen-ice-caves-mobile.jpg) | [JSON](evidence/local-tour-werfen-ice-caves-mobile.json) |
| local-tour-zell-am-see-mobile | [JPEG](evidence/local-tour-zell-am-see-mobile.jpg) | [JSON](evidence/local-tour-zell-am-see-mobile.json) |
| local-vienna-mobile | [JPEG](evidence/local-vienna-mobile.jpg) | [JSON](evidence/local-vienna-mobile.json) |

## Stripe

| Case | Screen | Evidence |
|---|---|---|
| Preview 34f2a97 German empty airport flight validation | [JPEG](evidence/preview-34f2a97-de-empty-flight-desktop.jpg) | [BrowserOS JSON](evidence/preview-34f2a97-de-empty-flight-desktop.json) |
| Production-target alias location search and stale fare | [JPEG](evidence/production-alias-location-search-stale-fare-desktop.jpg) | [BrowserOS and Vercel JSON](evidence/production-alias-location-search-stale-fare-desktop.json) |
| Preview 34f2a97 empty airport flight validation | [JPEG](evidence/preview-34f2a97-empty-flight-desktop.jpg) | [BrowserOS JSON](evidence/preview-34f2a97-empty-flight-desktop.json) |
| Preview 34f2a97 deployed Express API smoke | — | [BrowserOS JSON](evidence/preview-34f2a97-api-smoke-browseros.json) |
| Preview 6c11ed6 post-fix 4242 success | [JPEG](evidence/preview-6c11ed6-stripe-4242-confirmation-desktop.jpg) | [JSON](evidence/preview-6c11ed6-stripe-4242-confirmation-desktop.json) |
| stripe-3ds-abandon-form | [JPEG](evidence/stripe-3ds-abandon-form.jpg) | — |
| stripe-3ds-abandon-result | [JPEG](evidence/stripe-3ds-abandon-result.jpg) | — |
| stripe-3ds-canceled | [JPEG](evidence/stripe-3ds-canceled.jpg) | [JSON](evidence/stripe-3ds-canceled.json) |
| stripe-3ds-confirmation | [JPEG](evidence/stripe-3ds-confirmation.jpg) | [JSON](evidence/stripe-3ds-confirmation.json) |
| stripe-3ds-form | [JPEG](evidence/stripe-3ds-form.jpg) | — |
| stripe-3ds-paid | [JPEG](evidence/stripe-3ds-paid.jpg) | [JSON](evidence/stripe-3ds-paid.json) |
| stripe-3ds-result | [JPEG](evidence/stripe-3ds-result.jpg) | — |
| stripe-decline-error | [JPEG](evidence/stripe-decline-error.jpg) | [JSON](evidence/stripe-decline-error.json) |
| stripe-decline-form | [JPEG](evidence/stripe-decline-form.jpg) | — |
| stripe-decline-result | [JPEG](evidence/stripe-decline-result.jpg) | — |
| stripe-success-confirmation | [JPEG](evidence/stripe-success-confirmation.jpg) | [JSON](evidence/stripe-success-confirmation.json) |
| stripe-success-form | [JPEG](evidence/stripe-success-form.jpg) | — |
| stripe-success-result | [JPEG](evidence/stripe-success-result.jpg) | — |
| stripe-switch-cash | [JPEG](evidence/stripe-switch-cash.jpg) | [JSON](evidence/stripe-switch-cash.json) |
| stripe-test-intents | — | [JSON](evidence/stripe-test-intents.json) |



## Local follow-up

[Tour and booking fixture suite](evidence/guards-tour.txt) · [Expanded final guard output](evidence/guards-final.txt)

Before and after comparisons span several workspace revisions. The status, race, malformed route, timeout and overlong address checks used controlled responses in the local browser. See the fixture field, where present. A status fixture is independent of Stripe. The DE limits file named vehicles captures the previous invalid address held at step 1. Use valid-vehicles for step 2. The EN help file named cash shows a restored card selection.

| Capture | Screenshot | Diagnostics |
|---|---|---|
| local-de-help-1440 | [JPEG](evidence/local-de-help-1440.jpg) | [JSON](evidence/local-de-help-1440.json) |
| local-de-help-768 | [JPEG](evidence/local-de-help-768.jpg) | [JSON](evidence/local-de-help-768.json) |
| local-de-help-card-drawer | [JPEG](evidence/local-de-help-card-drawer.jpg) | [JSON](evidence/local-de-help-card-drawer.json) |
| local-de-help-cash | [JPEG](evidence/local-de-help-cash.jpg) | [JSON](evidence/local-de-help-cash.json) |
| local-de-help-chat | [JPEG](evidence/local-de-help-chat.jpg) | [JSON](evidence/local-de-help-chat.json) |
| local-de-help-escape | [JPEG](evidence/local-de-help-escape.jpg) | [JSON](evidence/local-de-help-escape.json) |
| local-de-help-trip | [JPEG](evidence/local-de-help-trip.jpg) | [JSON](evidence/local-de-help-trip.json) |
| local-de-limits-desktop-address | [JPEG](evidence/local-de-limits-desktop-address.jpg) | [JSON](evidence/local-de-limits-desktop-address.json) |
| local-de-limits-desktop-blocked | [JPEG](evidence/local-de-limits-desktop-blocked.jpg) | [JSON](evidence/local-de-limits-desktop-blocked.json) |
| local-de-limits-desktop-chosen | [JPEG](evidence/local-de-limits-desktop-chosen.jpg) | [JSON](evidence/local-de-limits-desktop-chosen.json) |
| local-de-limits-desktop-fields | [JPEG](evidence/local-de-limits-desktop-fields.jpg) | [JSON](evidence/local-de-limits-desktop-fields.json) |
| local-de-limits-desktop-reopen | [JPEG](evidence/local-de-limits-desktop-reopen.jpg) | [JSON](evidence/local-de-limits-desktop-reopen.json) |
| local-de-limits-desktop-review | [JPEG](evidence/local-de-limits-desktop-review.jpg) | [JSON](evidence/local-de-limits-desktop-review.json) |
| local-de-limits-desktop-trip | [JPEG](evidence/local-de-limits-desktop-trip.jpg) | [JSON](evidence/local-de-limits-desktop-trip.json) |
| local-de-limits-desktop-valid-vehicles | [JPEG](evidence/local-de-limits-desktop-valid-vehicles.jpg) | [JSON](evidence/local-de-limits-desktop-valid-vehicles.json) |
| local-de-limits-desktop-vehicles | [JPEG](evidence/local-de-limits-desktop-vehicles.jpg) | [JSON](evidence/local-de-limits-desktop-vehicles.json) |
| local-de-status-390-base | [JPEG](evidence/local-de-status-390-base.jpg) | [JSON](evidence/local-de-status-390-base.json) |
| local-de-status-390-offline | [JPEG](evidence/local-de-status-390-offline.jpg) | [JSON](evidence/local-de-status-390-offline.json) |
| local-de-status-390-processing | [JPEG](evidence/local-de-status-390-processing.jpg) | [JSON](evidence/local-de-status-390-processing.json) |
| local-de-status-390-requires-payment-method | [JPEG](evidence/local-de-status-390-requires-payment-method.jpg) | [JSON](evidence/local-de-status-390-requires-payment-method.json) |
| local-de-tour-desktop-extras | [JPEG](evidence/local-de-tour-desktop-extras.jpg) | [JSON](evidence/local-de-tour-desktop-extras.json) |
| local-de-tour-desktop-flight | [JPEG](evidence/local-de-tour-desktop-flight.jpg) | [JSON](evidence/local-de-tour-desktop-flight.json) |
| local-de-tour-desktop-review | [JPEG](evidence/local-de-tour-desktop-review.jpg) | [JSON](evidence/local-de-tour-desktop-review.json) |
| local-de-tour-desktop-trip | [JPEG](evidence/local-de-tour-desktop-trip.jpg) | [JSON](evidence/local-de-tour-desktop-trip.json) |
| local-de-tour-desktop-vehicles | [JPEG](evidence/local-de-tour-desktop-vehicles.jpg) | [JSON](evidence/local-de-tour-desktop-vehicles.json) |
| local-de-tour-mobile-extras | [JPEG](evidence/local-de-tour-mobile-extras.jpg) | [JSON](evidence/local-de-tour-mobile-extras.json) |
| local-de-tour-mobile-flight | [JPEG](evidence/local-de-tour-mobile-flight.jpg) | [JSON](evidence/local-de-tour-mobile-flight.json) |
| local-de-tour-mobile-reopen | [JPEG](evidence/local-de-tour-mobile-reopen.jpg) | [JSON](evidence/local-de-tour-mobile-reopen.json) |
| local-de-tour-mobile-restored | [JPEG](evidence/local-de-tour-mobile-restored.jpg) | [JSON](evidence/local-de-tour-mobile-restored.json) |
| local-de-tour-mobile-review | [JPEG](evidence/local-de-tour-mobile-review.jpg) | [JSON](evidence/local-de-tour-mobile-review.json) |
| local-de-tour-mobile-trip | [JPEG](evidence/local-de-tour-mobile-trip.jpg) | [JSON](evidence/local-de-tour-mobile-trip.json) |
| local-de-tour-mobile-vehicles | [JPEG](evidence/local-de-tour-mobile-vehicles.jpg) | [JSON](evidence/local-de-tour-mobile-vehicles.json) |
| local-en-help-card-drawer | [JPEG](evidence/local-en-help-card-drawer.jpg) | [JSON](evidence/local-en-help-card-drawer.json) |
| local-en-help-cash | [JPEG](evidence/local-en-help-cash.jpg) | [JSON](evidence/local-en-help-cash.json) |
| local-en-help-chat | [JPEG](evidence/local-en-help-chat.jpg) | [JSON](evidence/local-en-help-chat.json) |
| local-en-help-escape | [JPEG](evidence/local-en-help-escape.jpg) | [JSON](evidence/local-en-help-escape.json) |
| local-en-help-trip | [JPEG](evidence/local-en-help-trip.jpg) | [JSON](evidence/local-en-help-trip.json) |
| local-en-limits-desktop-address | [JPEG](evidence/local-en-limits-desktop-address.jpg) | [JSON](evidence/local-en-limits-desktop-address.json) |
| local-en-limits-desktop-blocked | [JPEG](evidence/local-en-limits-desktop-blocked.jpg) | [JSON](evidence/local-en-limits-desktop-blocked.json) |
| local-en-limits-desktop-fields | [JPEG](evidence/local-en-limits-desktop-fields.jpg) | [JSON](evidence/local-en-limits-desktop-fields.json) |
| local-en-limits-desktop-review | [JPEG](evidence/local-en-limits-desktop-review.jpg) | [JSON](evidence/local-en-limits-desktop-review.json) |
| local-en-limits-desktop-trip | [JPEG](evidence/local-en-limits-desktop-trip.jpg) | [JSON](evidence/local-en-limits-desktop-trip.json) |
| local-en-limits-desktop-vehicles | [JPEG](evidence/local-en-limits-desktop-vehicles.jpg) | [JSON](evidence/local-en-limits-desktop-vehicles.json) |
| local-en-pin-reopen | [JPEG](evidence/local-en-pin-reopen.jpg) | [JSON](evidence/local-en-pin-reopen.json) |
| local-en-pin-shortcuts | [JPEG](evidence/local-en-pin-shortcuts.jpg) | [JSON](evidence/local-en-pin-shortcuts.json) |
| local-en-status-390-base | [JPEG](evidence/local-en-status-390-base.jpg) | [JSON](evidence/local-en-status-390-base.json) |
| local-en-status-390-offline | [JPEG](evidence/local-en-status-390-offline.jpg) | [JSON](evidence/local-en-status-390-offline.json) |
| local-en-status-390-processing | [JPEG](evidence/local-en-status-390-processing.jpg) | [JSON](evidence/local-en-status-390-processing.json) |
| local-en-status-390-requires-payment-method | [JPEG](evidence/local-en-status-390-requires-payment-method.jpg) | [JSON](evidence/local-en-status-390-requires-payment-method.json) |
| local-invalid-osrm-after | [JPEG](evidence/local-invalid-osrm-after.jpg) | [JSON](evidence/local-invalid-osrm-after.json) |
| local-invalid-osrm-before | [JPEG](evidence/local-invalid-osrm-before.jpg) | [JSON](evidence/local-invalid-osrm-before.json) |
| local-mobile-chat-before | [JPEG](evidence/local-mobile-chat-before.jpg) | [JSON](evidence/local-mobile-chat-before.json) |
| local-osrm-pending | [JPEG](evidence/local-osrm-pending.jpg) | [JSON](evidence/local-osrm-pending.json) |
| local-osrm-timeout | [JPEG](evidence/local-osrm-timeout.jpg) | [JSON](evidence/local-osrm-timeout.json) |
| local-payment-processing-before | [JPEG](evidence/local-payment-processing-before.jpg) | [JSON](evidence/local-payment-processing-before.json) |
| local-payment-status-base | [JPEG](evidence/local-payment-status-base.jpg) | [JSON](evidence/local-payment-status-base.json) |
| local-photon-recovered | [JPEG](evidence/local-photon-recovered.jpg) | [JSON](evidence/local-photon-recovered.json) |
| local-photon-selected | [JPEG](evidence/local-photon-selected.jpg) | [JSON](evidence/local-photon-selected.json) |
| local-photon-timeout | [JPEG](evidence/local-photon-timeout.jpg) | [JSON](evidence/local-photon-timeout.json) |
| local-race-fixed | [JPEG](evidence/local-race-fixed.jpg) | [JSON](evidence/local-race-fixed.json) |
| local-return-capacity | [JPEG](evidence/local-return-capacity.jpg) | [JSON](evidence/local-return-capacity.json) |
| local-return-upgrade-repriced | [JPEG](evidence/local-return-upgrade-repriced.jpg) | [JSON](evidence/local-return-upgrade-repriced.json) |
| local-return-upgrade-review | [JPEG](evidence/local-return-upgrade-review.jpg) | [JSON](evidence/local-return-upgrade-review.json) |
| local-return-upgrade-vehicles | [JPEG](evidence/local-return-upgrade-vehicles.jpg) | [JSON](evidence/local-return-upgrade-vehicles.json) |
| local-route-final-keyboard | [JPEG](evidence/local-route-final-keyboard.jpg) | [JSON](evidence/local-route-final-keyboard.json) |
| local-route-final-outage | [JPEG](evidence/local-route-final-outage.jpg) | [JSON](evidence/local-route-final-outage.json) |
| local-route-final-suggest | [JPEG](evidence/local-route-final-suggest.jpg) | [JSON](evidence/local-route-final-suggest.json) |
| local-route-final | [JPEG](evidence/local-route-final.jpg) | [JSON](evidence/local-route-final.json) |
| local-route-retest | [JPEG](evidence/local-route-retest.jpg) | [JSON](evidence/local-route-retest.json) |
| local-search-race-before | [JPEG](evidence/local-search-race-before.jpg) | [JSON](evidence/local-search-race-before.json) |
| local-search-race-settled | [JPEG](evidence/local-search-race-settled.jpg) | [JSON](evidence/local-search-race-settled.json) |
| local-simulator-retired | [JPEG](evidence/local-simulator-retired.jpg) | [JSON](evidence/local-simulator-retired.json) |
| local-tour-before-pickup | [JPEG](evidence/local-tour-before-pickup.jpg) | [JSON](evidence/local-tour-before-pickup.json) |
| local-tour-before-review | [JPEG](evidence/local-tour-before-review.jpg) | [JSON](evidence/local-tour-before-review.json) |
| local-tour-empty-mobile-en | [JPEG](evidence/local-tour-empty-mobile-en.jpg) | [JSON](evidence/local-tour-empty-mobile-en.json) |
| local-tour-extras-mobile-en | [JPEG](evidence/local-tour-extras-mobile-en.jpg) | [JSON](evidence/local-tour-extras-mobile-en.json) |
| local-tour-flight-mobile-en | [JPEG](evidence/local-tour-flight-mobile-en.jpg) | [JSON](evidence/local-tour-flight-mobile-en.json) |
| local-tour-pickup-mobile-en | [JPEG](evidence/local-tour-pickup-mobile-en.jpg) | [JSON](evidence/local-tour-pickup-mobile-en.json) |
| local-tour-reopen-mobile-en | [JPEG](evidence/local-tour-reopen-mobile-en.jpg) | [JSON](evidence/local-tour-reopen-mobile-en.json) |
| local-tour-restored-mobile-en | [JPEG](evidence/local-tour-restored-mobile-en.jpg) | [JSON](evidence/local-tour-restored-mobile-en.json) |
| local-tour-review-mobile-en | [JPEG](evidence/local-tour-review-mobile-en.jpg) | [JSON](evidence/local-tour-review-mobile-en.json) |
| local-tour-vehicles-mobile-en | [JPEG](evidence/local-tour-vehicles-mobile-en.jpg) | [JSON](evidence/local-tour-vehicles-mobile-en.json) |

## Booking links and old receipt pages

[Isolated guard output](evidence/guards-links.txt). See the report for separate preview and local results. The first local connection failed before any page loaded. The rechecked-lake-select-de image still has an old validation message. Use the later lake-recovery captures for the last run. Query strings and fragments were removed from third-party resource addresses.

| Capture | Screenshot | Diagnostics |
|---|---|---|
| local-bookmark-review-en-mobile | [JPEG](evidence/local-bookmark-review-en-mobile.jpg) | [JSON](evidence/local-bookmark-review-en-mobile.json) |
| local-bookmark-tour-de-desktop | [JPEG](evidence/local-bookmark-tour-de-desktop.jpg) | [JSON](evidence/local-bookmark-tour-de-desktop.json) |
| local-bookmark-tour-en-desktop | [JPEG](evidence/local-bookmark-tour-en-desktop.jpg) | [JSON](evidence/local-bookmark-tour-en-desktop.json) |
| local-bookmark-transfer-de-mobile | [JPEG](evidence/local-bookmark-transfer-de-mobile.jpg) | [JSON](evidence/local-bookmark-transfer-de-mobile.json) |
| local-hourly-unavailable-en | [JPEG](evidence/local-hourly-unavailable-en.jpg) | [JSON](evidence/local-hourly-unavailable-en.json) |
| local-initial-loopback-refused | [JPEG](evidence/local-initial-loopback-refused.jpg) | [JSON](evidence/local-initial-loopback-refused.json) |
| local-lake-alert-de | [JPEG](evidence/local-lake-alert-de.jpg) | [JSON](evidence/local-lake-alert-de.json) |
| local-lake-alert-en | [JPEG](evidence/local-lake-alert-en.jpg) | [JSON](evidence/local-lake-alert-en.json) |
| local-lake-final-de | [JPEG](evidence/local-lake-final-de.jpg) | [JSON](evidence/local-lake-final-de.json) |
| local-lake-final-en | [JPEG](evidence/local-lake-final-en.jpg) | [JSON](evidence/local-lake-final-en.json) |
| local-lake-recovery-de | [JPEG](evidence/local-lake-recovery-de.jpg) | [JSON](evidence/local-lake-recovery-de.json) |
| local-lake-recovery-en | [JPEG](evidence/local-lake-recovery-en.jpg) | [JSON](evidence/local-lake-recovery-en.json) |
| local-old-confirmation-de-mobile | [JPEG](evidence/local-old-confirmation-de-mobile.jpg) | [JSON](evidence/local-old-confirmation-de-mobile.json) |
| local-old-confirmation-en-mobile | [JPEG](evidence/local-old-confirmation-en-mobile.jpg) | [JSON](evidence/local-old-confirmation-en-mobile.json) |
| local-old-lake-bled-de | [JPEG](evidence/local-old-lake-bled-de.jpg) | [JSON](evidence/local-old-lake-bled-de.json) |
| local-old-lake-bled-en | [JPEG](evidence/local-old-lake-bled-en.jpg) | [JSON](evidence/local-old-lake-bled-en.json) |
| local-old-review-de-mobile | [JPEG](evidence/local-old-review-de-mobile.jpg) | [JSON](evidence/local-old-review-de-mobile.json) |
| local-old-review-en-mobile | [JPEG](evidence/local-old-review-en-mobile.jpg) | [JSON](evidence/local-old-review-en-mobile.json) |
| local-rechecked-lake-bled-de | [JPEG](evidence/local-rechecked-lake-bled-de.jpg) | [JSON](evidence/local-rechecked-lake-bled-de.json) |
| local-rechecked-lake-bled-en | [JPEG](evidence/local-rechecked-lake-bled-en.jpg) | [JSON](evidence/local-rechecked-lake-bled-en.json) |
| local-rechecked-lake-block-de | [JPEG](evidence/local-rechecked-lake-block-de.jpg) | [JSON](evidence/local-rechecked-lake-block-de.json) |
| local-rechecked-lake-select-de | [JPEG](evidence/local-rechecked-lake-select-de.jpg) | [JSON](evidence/local-rechecked-lake-select-de.json) |
| local-rechecked-lake-select-en | [JPEG](evidence/local-rechecked-lake-select-en.jpg) | [JSON](evidence/local-rechecked-lake-select-en.json) |
| local-rechecked-receipt-de-desktop | [JPEG](evidence/local-rechecked-receipt-de-desktop.jpg) | [JSON](evidence/local-rechecked-receipt-de-desktop.json) |
| local-rechecked-receipt-de | [JPEG](evidence/local-rechecked-receipt-de.jpg) | [JSON](evidence/local-rechecked-receipt-de.json) |
| local-rechecked-receipt-en-desktop | [JPEG](evidence/local-rechecked-receipt-en-desktop.jpg) | [JSON](evidence/local-rechecked-receipt-en-desktop.json) |
| local-rechecked-receipt-en | [JPEG](evidence/local-rechecked-receipt-en.jpg) | [JSON](evidence/local-rechecked-receipt-en.json) |
| preview-old-confirmation-de-mobile | [JPEG](evidence/preview-old-confirmation-de-mobile.jpg) | [JSON](evidence/preview-old-confirmation-de-mobile.json) |
| preview-old-confirmation-en-mobile | [JPEG](evidence/preview-old-confirmation-en-mobile.jpg) | [JSON](evidence/preview-old-confirmation-en-mobile.json) |

## Payment notification recovery

[Isolated server fixture result](evidence/payment-notification-recovery.json). Generated signed event only, with notifications disabled. No browser or payment provider claim.

## Cash booking recovery

[Isolated fixture output](evidence/guards-cash-recovery.txt). Simulated notification storage failure, retry and record deduplication. External delivery disabled.

## Private data logging

[Isolated fixture output](evidence/guards-private-logs.txt). Fake malformed customer and outbox files with captured warnings. No provider calls or browser verification.

## Corrupt storage preservation

[Isolated fixture output](evidence/guards-corrupt-storage.txt). Authenticated API requests against a malformed temporary customer file and a failing outbox reader. External services disabled.

## Process restart and storage fence

[Isolated fixture output](evidence/guards-restart-storage.txt). Two fresh processes verify local record recovery, sequence recovery and rejection of local-file fallback in production mode. No browser or remote storage claim.

## API request boundaries

[Isolated HTTP fixture output](evidence/guards-api-inputs.txt). Origin, content type, malformed and oversized JSON checks. No browser or external service calls.

## Approved pricing reconciliation

[Isolated suite output](evidence/guards-approved-pricing.txt). Matching calculator copies, full-return discount, long-distance rates and Zell tour correction. Browser verification pending.

## Initial Preview source-upload attempt

[Deployment preparation record](evidence/preview-deployment-preparation.json) · [source manifest](evidence/preview-source-manifest.json). The initial file-upload attempt failed; the later authorized Git branch deployment is recorded in the address-search and deployment evidence above.

## Address search CORS fix • local and isolated Preview

The before/after BrowserOS results and network observations are in [the paired trace](evidence/location-search-browser-evidence.json). Preview was tested at 1676×1029 desktop; the current BrowserOS viewport controls did not provide 390×844 emulation.

- Preview before fix: [failure screen](evidence/preview-branch-address-search-failure-mobile.webp) shows unavailable search. Photon direct navigation returned 200 without CORS permission; the site fetch rejected.
- Local Express after fix: [English result](evidence/local-address-search-pass-desktop.webp), [German result](evidence/local-address-search-pass-german-desktop.webp), and [nonsense no-match](evidence/local-address-search-no-match-desktop.webp).
- Vercel isolated branch Preview after fix: [English suggestions](evidence/preview-branch-address-search-suggestions-desktop.webp), [English selected result](evidence/preview-branch-address-search-pass-desktop.webp), [German result](evidence/preview-branch-address-search-pass-german-desktop.webp), and [nonsense no-match](evidence/preview-branch-address-search-no-match-desktop.webp).
- Selected Ignaz-Harrer-Straße 45 coordinates; OSRM returned 85.8 km to Hallstatt. That route's €240.24 V-Class card / €228.23 cash quote is based on the live road distance and is distinct from the fixed 82-km calculator test.

## Approved return prices in BrowserOS

Local 390×844, no submission. Selected console and network diagnostics only.

- approved-return-trip-mobile [screen](evidence/approved-return-trip-mobile.jpg) · [trace](evidence/approved-return-trip-mobile.json)
- approved-return-card-vehicles-mobile [screen](evidence/approved-return-card-vehicles-mobile.jpg) · [trace](evidence/approved-return-card-vehicles-mobile.json)
- approved-return-card-review-mobile [screen](evidence/approved-return-card-review-mobile.jpg) · [trace](evidence/approved-return-card-review-mobile.json)
- approved-return-cash-review-mobile [screen](evidence/approved-return-cash-review-mobile.jpg) · [trace](evidence/approved-return-cash-review-mobile.json)

## Preview Redis settings

[Settings screen](evidence/preview-redis-settings.jpg) · [sanitized readback](evidence/preview-redis-settings.json). Eviction disabled on the isolated database. Credentials excluded.

## Live isolated Redis commands

[Sanitized direct REST results](evidence/redis-provider-atomicity.json). Concurrent inserts, list count and stale-write rejection on the QA database. No customer data, credentials or Stripe transaction.

## Approved stop policy

[Isolated suite output](evidence/guards-approved-stops.txt). Once per booking stops and payable amounts rounded half up to cents. Browser recheck pending.

## Approved stops in local BrowserOS

EN and DE mobile, no submission. Selected console and network diagnostics only.

- approved-stops-en-trip-mobile [screen](evidence/approved-stops-en-trip-mobile.jpg) · [trace](evidence/approved-stops-en-trip-mobile.json)
- approved-stops-en-card-vehicles-mobile [screen](evidence/approved-stops-en-card-vehicles-mobile.jpg) · [trace](evidence/approved-stops-en-card-vehicles-mobile.json)
- approved-stops-en-card-review-mobile [screen](evidence/approved-stops-en-card-review-mobile.jpg) · [trace](evidence/approved-stops-en-card-review-mobile.json)
- approved-stops-en-cash-review-mobile [screen](evidence/approved-stops-en-cash-review-mobile.jpg) · [trace](evidence/approved-stops-en-cash-review-mobile.json)
- approved-stops-de-trip-mobile [screen](evidence/approved-stops-de-trip-mobile.jpg) · [trace](evidence/approved-stops-de-trip-mobile.json)
- approved-stops-de-card-vehicles-mobile [screen](evidence/approved-stops-de-card-vehicles-mobile.jpg) · [trace](evidence/approved-stops-de-card-vehicles-mobile.json)
- approved-stops-de-card-review-mobile [screen](evidence/approved-stops-de-card-review-mobile.jpg) · [trace](evidence/approved-stops-de-card-review-mobile.json)
- approved-stops-de-cash-review-mobile [screen](evidence/approved-stops-de-cash-review-mobile.jpg) · [trace](evidence/approved-stops-de-cash-review-mobile.json)

## Legacy calculator delegation

[Isolated suite output](evidence/guards-legacy-calculators.txt). Source helpers executed with the shared calculator. Rendered browser verification pending.

## Homepage calculator failure and recovery

Local BrowserOS 390×844. Calculator removal and restoration were controlled page fixtures. No navigation to a booking or payment submission.

- shared-home-en-mobile [screen](evidence/shared-home-en-mobile.jpg) · [trace](evidence/shared-home-en-mobile.json)
- shared-home-en-calculator [screen](evidence/shared-home-en-calculator.jpg) · [trace](evidence/shared-home-en-calculator.json)
- shared-home-en-unavailable [screen](evidence/shared-home-en-unavailable.jpg) · [trace](evidence/shared-home-en-unavailable.json)
- shared-home-en-recovered-before [screen](evidence/shared-home-en-recovered-before.jpg) · [trace](evidence/shared-home-en-recovered-before.json)
- shared-home-en-retest [screen](evidence/shared-home-en-retest.jpg) · [trace](evidence/shared-home-en-retest.json)
- shared-home-en-error-final [screen](evidence/shared-home-en-error-final.jpg) · [trace](evidence/shared-home-en-error-final.json)
- shared-home-en-recovered-final [screen](evidence/shared-home-en-recovered-final.jpg) · [trace](evidence/shared-home-en-recovered-final.json)
- shared-home-de-retest [screen](evidence/shared-home-de-retest.jpg) · [trace](evidence/shared-home-de-retest.json)
- shared-home-de-error-final [screen](evidence/shared-home-de-error-final.jpg) · [trace](evidence/shared-home-de-error-final.json)
- shared-home-de-recovered-final [screen](evidence/shared-home-de-recovered-final.jpg) · [trace](evidence/shared-home-de-recovered-final.json)

## Existing public vehicle-image provenance

[Browser screen](evidence/preview-existing-sprinter-image.jpg) · [HTTP and hash check](evidence/preview-existing-sprinter-image.json). The already-public asset matches the local file exactly.

## Frankfurt QA database and owner-approved content

## Isolated branch Preview, commit 227b940

## Latest deployment • commit 1a9788b

- At BrowserOS 390×844 CSS, the four-passenger E-Class attempt was rejected and V-Class remained selected at €218.12 cash. The step-2 screenshot also shows current V-Class, Vito, E-Class, Renault and Sprinter fares. The owner later approved the advertised Sprinter details; its operation-specific limits still need checking. [Screenshot](evidence/preview-latest-en-capacity-blocked-390.webp) · [trace, expected values and console errors](evidence/preview-latest-en-capacity-blocked-390.json). The console exposed a `ResizeObserver` null-element TypeError at `booking.js:2219` and the Tailwind CDN production warning. This result is for READY deployment `dpl_8ywnfeX1cwRvunZL5DUxj7yKNgwu`, not the older deployment evidence above.

## Latest deployment • commit a7b64ae

- BrowserOS opened the READY QA Preview on a 390 px CSS audit frame, fault-injected the absent `#mobile-sticky-header`, and triggered the observed header's ResizeObserver. The callback completed without a JS exception; the target and styles were restored. The console contained no errors and repeated Tailwind CDN production warnings only. This iframe is 386×840 CSS inside a 1676×1029 outer browser window, not native mobile emulation. [Screenshot](evidence/preview-latest-en-mobile-null-guard-390.webp) · [BrowserOS trace](evidence/preview-latest-en-mobile-null-guard-390.json).
- Local Express smoke suite: [run summary](evidence/npm-test-a7b64ae.txt), 163/163 passed. No valid booking or payment was submitted. Provider PaymentIntent integration was skipped. This does not close deployed persistence, full-flow, or Stripe launch gates.

## User-supplied alias • production-target deployment

- BrowserOS on the user-supplied alias captured a wrong Airport–Hallstatt step-1 total (€42.75) while the summary route said 5.5 km and the Hallstatt shortcut said 73 km. The page runtime failed at the `locations.js` export with `ReferenceError: KNOWN_PLACES is not defined`. [Screenshot](evidence/preview-original-alias-booking-step1-desktop.webp) · [sanitized browser, console and network evidence](evidence/preview-original-alias-booking-step1-desktop.json).
- Vercel readback maps that alias to deployment `dpl_Ea4UhwHuduExPWBpk4E9z3yzXDwx`, target `production`, branch `main`, commit `a1322dc`. BrowserOS GET `/api/stripe/config` returned HTTP 200 and `configured: true`, `mode: test`; the publishable key is redacted from the audit record. This rules out missing keys as the cause of the currently unresponsive payment flow on this deployment, but the Payment Element was not opened because no booking was submitted to a target whose notification behavior is unverified.

## QA Preview location search • latest deployment

- BrowserOS on READY commit `c11f4df` typed “Mirabellplatz Salzburg”, saw five real Salzburg suggestions and selected the 5020 Salzburg result. Same-origin `/api/locations/search` and the app's OSRM route request both returned HTTP 200; the independent OSRM read returned 81.1254 km (UI: 81.1 km). V-Class review summary showed €227.08 base and €215.73 cash after −€11.35; the cents match 81.1 × €2.80 and the 5% cash discount. This is desktop-only. The pin modal and mobile viewport remain untested. [Screenshot](evidence/preview-latest-location-mirabellplatz-hallstatt-desktop.webp) · [sanitized trace](evidence/preview-latest-location-mirabellplatz-hallstatt-desktop.json).
- On the same Preview, nonsense pickup `zzqvxx-not-a-real-address-98765` returned HTTP 200 from same-origin search and rendered “No exact match found. Keep typing or use Pin on map.” The old route coordinates cleared and summary total became “—”; the page remained interactive and produced no JS error. [Screenshot](evidence/preview-latest-location-nonsense-recovery-desktop.webp) · [trace](evidence/preview-latest-location-nonsense-recovery-desktop.json).

- [E-Class capacity rejected for four passengers](evidence/preview-branch-capacity-eclass-rejected-desktop.webp): V-Class stayed selected at €218.12 cash. The [previous Preview](evidence/preview-branch-capacity-eclass-4pax-desktop.webp) selected the E-Class despite its warning. Both were BrowserOS desktop checks.
- [Empty contact validation](evidence/preview-branch-empty-validation-desktop.webp): the step-3 submit was stopped before any booking request.
- [Stripe Payment Element](evidence/preview-branch-stripe-4242-form-desktop.webp) and [test payment confirmation](evidence/preview-branch-stripe-4242-confirmation-desktop.webp): BrowserOS used fake contact data and card 4242. The confirmation showed PET-202612-005, €229.60 paid in Stripe test mode, and pending owner confirmation. PaymentIntent `pi_3UmdPPRxJA6ZJT1I0KSK706e` appeared in the succeeded redirect. No provider dashboard readback was obtained for this Preview attempt.
- [9995 insufficient funds](evidence/preview-branch-stripe-9995-decline-desktop.webp) and [cash confirmation](evidence/preview-branch-stripe-9995-cash-confirmation-desktop.webp): BrowserOS showed the decline message, switched to €218.12 cash, and received PET-202612-007. An authenticated same-origin status readback before and after cash submission showed earlier PET-202612-006 still pending online with PaymentIntent `pi_3UmdWKRxJA6ZJT1I1OlqNv3F` in `requires_payment_method`. The two booking references are a duplicate-record blocker.
- [3155 challenge](evidence/preview-branch-stripe-3ds-challenge-desktop.webp) and [completed payment](evidence/preview-branch-stripe-3ds-complete-duplicate-desktop.webp): BrowserOS completed 3DS on the previously declined PET-202612-006 intent. Authenticated status readback returned succeeded and PAID_TEST_MODE for €229.60, while the later cash receipt PET-202612-007 still existed. This is a duplicate-active blocker, not an independent new 3DS booking.
- [Current Preview cash conversion](evidence/preview-branch-cash-conversion-same-reference-desktop.webp) · [sanitized browser/network readback](evidence/cash-conversion-browser-evidence.json): 9995 decline, €218.12 cash review and summary, `POST /api/stripe/switch-to-cash` HTTP 200, same PET-202612-008 reference, canceled test PaymentIntent and UNPAID cash state. The [QA function permissions](evidence/supabase-qa-cash-update-function-verified.webp) were checked in BrowserOS SQL Editor before this deployment.
- German 390×844 CSS frame on the same branch Preview: [vehicle card](evidence/preview-branch-de-cash-conversion-vehicles-390.webp), [9995 decline](evidence/preview-branch-de-card-decline-390.webp), [same-reference cash confirmation](evidence/preview-branch-de-cash-conversion-confirm-390.webp) and [sanitized network/status readback](evidence/cash-conversion-german-390-browser-evidence.json). PET-202612-009 remained UNPAID cash at €218.12; test PaymentIntent `pi_3Ume2KRxJA6ZJT1I1CWl4vLL` was canceled.
- Latest deployed German confirmation copy: [screenshot](evidence/preview-branch-de-omar-confirmation.webp) and [link/network readback](evidence/german-confirmation-whatsapp-copy-browser-evidence.json), PET-202612-010 cash test. The WhatsApp link was inspected only.
- [WKO company entry](evidence/wko-petrans-register-20261215.webp) and [expanded taxi permit](evidence/wko-petrans-trade-permit-20261215.webp), read in BrowserOS on 15 December 2026. The [public entry](https://firmen.wko.at/petrans-taxi-und-tour-salzburg-eu/salzburg/25b79c72-b2af-4356-bcae-e031af28cd9e) lists FN 691542z and one passenger car; owner review of wider fleet copy remains open.
- Current Preview German 3DS test: [challenge](evidence/preview-branch-de-3ds-challenge.webp), [failed verification](evidence/preview-branch-de-3ds-failed.webp), [same-reference paid confirmation](evidence/preview-branch-de-3ds-success.webp) and [sanitized status readback](evidence/preview-branch-de-3ds-fail-then-success.json). PET-202612-011 and PaymentIntent `pi_3UmegMRxJA6ZJT1I053ElDvj` stayed pending after FAIL; retry and COMPLETE succeeded for €229.60 test mode while owner confirmation remained pending.
- [Independent Supabase QA row readback](evidence/supabase-3ds-and-cash-status-readback.webp) · [sanitized result](evidence/supabase-3ds-and-cash-status-readback.json): PET-202612-008 and -009 unpaid cash, and PET-202612-011 paid in test mode; all remain pending owner confirmation.
- Latest branch Preview German airport validation: [screenshot](evidence/preview-latest-de-flight-required-validation.webp) · [sanitized BrowserOS observation](evidence/preview-latest-de-flight-required-validation.json). Empty flight/contact data stayed on step 1 with localized errors; no submit.
- Latest Preview English step 1 in a 390×844 CSS viewport: [screenshot](evidence/preview-latest-en-booking-step1-390.webp) · [measurements](evidence/preview-latest-en-booking-step1-390.json). No horizontal overflow; sticky estimate and Continue are present.
- Map pin reverse-geocoding on isolated Preview commit `15b8a83`: [mobile screenshot](evidence/preview-15b8a83-location-pin-mobile-390.webp) · [BrowserOS/network trace](evidence/preview-15b8a83-location-pin-mobile-390.json). Reverse lookup returned intermittent HTTP 503; the pickup field retained raw coordinates. Not a pass.


- supabase-city-de-confirmation-desktop [screen](evidence/supabase-city-de-confirmation-desktop.jpg) · [trace](evidence/supabase-city-de-confirmation-desktop.json)
- supabase-city-de-confirmation-mobile [screen](evidence/supabase-city-de-confirmation-mobile.jpg) · [trace](evidence/supabase-city-de-confirmation-mobile.json)
- supabase-city-de-review-desktop [screen](evidence/supabase-city-de-review-desktop.jpg) · [trace](evidence/supabase-city-de-review-desktop.json)
- supabase-city-de-review-mobile [screen](evidence/supabase-city-de-review-mobile.jpg) · [trace](evidence/supabase-city-de-review-mobile.json)
- supabase-city-de-vehicles-desktop [screen](evidence/supabase-city-de-vehicles-desktop.jpg) · [trace](evidence/supabase-city-de-vehicles-desktop.json)
- supabase-city-de-vehicles-mobile [screen](evidence/supabase-city-de-vehicles-mobile.jpg) · [trace](evidence/supabase-city-de-vehicles-mobile.json)
- supabase-city-en-confirmation-desktop [screen](evidence/supabase-city-en-confirmation-desktop.jpg) · [trace](evidence/supabase-city-en-confirmation-desktop.json)
- supabase-city-en-confirmation-mobile [screen](evidence/supabase-city-en-confirmation-mobile.jpg) · [trace](evidence/supabase-city-en-confirmation-mobile.json)
- supabase-city-en-result-mobile [screen](evidence/supabase-city-en-result-mobile.jpg) · [trace](evidence/supabase-city-en-result-mobile.json)
- supabase-city-en-review-desktop [screen](evidence/supabase-city-en-review-desktop.jpg) · [trace](evidence/supabase-city-en-review-desktop.json)
- supabase-city-en-review-mobile [screen](evidence/supabase-city-en-review-mobile.jpg) · [trace](evidence/supabase-city-en-review-mobile.json)
- supabase-city-en-vehicles-desktop [screen](evidence/supabase-city-en-vehicles-desktop.jpg) · [trace](evidence/supabase-city-en-vehicles-desktop.json)
- supabase-city-en-vehicles-mobile [screen](evidence/supabase-city-en-vehicles-mobile.jpg) · [trace](evidence/supabase-city-en-vehicles-mobile.json)
- approved-reviews-removed-de-mobile [screen](evidence/approved-reviews-removed-de-mobile.jpg) · [trace](evidence/approved-reviews-removed-de-mobile.json)
- approved-reviews-removed-en-mobile [screen](evidence/approved-reviews-removed-en-mobile.jpg) · [trace](evidence/approved-reviews-removed-en-mobile.json)

[Project overview](evidence/supabase-project-qa.jpg) · [First direct database readback](evidence/supabase-qa-readback.json) · [Four hosted QA receipts](evidence/supabase-city-four-receipts.json). All four browser forms ran on loopback Express. Supabase handled the actual remote booking writes.

### QA Preview retest • commit 620ef21

BrowserOS on the stable branch alias rendered Airport → Salzburg City Center / Old Town at €45 base and €42.75 cash (5% cash discount); cards and sticky summary showed the same amount. Attempting to choose E-Class with 4 passengers left the V-Class selected and announced that E-Class fits up to 3 passengers, with luggage limits. Correction after BrowserOS visibility inspection: the existing draft shows pickup 18 Dec 2026, 14:30. The expired-date alert text remains in a hidden step-1 element (`getClientRects().length === 0`, class `hidden`); it is not a visible warning and does not establish a draft defect. Viewport was 1676×1029 CSS pixels (not the requested mobile or desktop profiles). No booking was submitted. Screenshot: [capacity guard](evidence/preview-620ef21-capacity-eclass-rejected-stale-draft-desktop-1676x1029.jpg). BrowserOS DOM observation: step 2, V-Class remained selected, E-Class capacity error present, 4 passengers, selected date/time visible; stale-time alert hidden. Stripe config still returned `configured:false, mode:test`; the test webhook signing secret remains the sole identified missing Preview environment setting.

On the Hallstatt route, BrowserOS first showed “Routing unavailable. Retry or choose another route”; OSRM resource timing had `responseStatus: 0`, and no fare was presented in that error state. Clicking Continue initiated a retry and the route then completed at 82 km, yielding V-Class €229.60 base / €218.12 cash. A separate city-route retry resolved to 5.3 km and €45 / €42.75; the successful retry recorded HTTP 200 and no page console errors. [OSRM failure state](evidence/preview-620ef21-osrm-unavailable-continue-desktop-1676x1029.jpg) · [city fare after retry](evidence/preview-620ef21-city-fare-recovered-desktop-1676x1029.jpg). These are desktop-size BrowserOS captures; the initial failed request did not have a console error trace, only the performance status and visible UI.

BrowserOS subsequently advanced the same city trip to step 3: review and sticky summary both displayed €42.75 cash, base €45 minus €2.25. No visible alerts remained and no booking request was made. [Review total screenshot](evidence/preview-f7d242c-city-review-total-desktop-1676x1029.jpg) · [Contact layout screenshot](evidence/preview-f7d242c-city-review-desktop-1676x1029.jpg) · [DOM and resource observations](evidence/preview-f7d242c-city-review-desktop.json). The earlier stale-time finding is retracted after verifying the alert element was hidden; capacity rejection remains verified.

### City return and stop matrix • QA branch • 16 December 2026

BrowserOS at 1676×1029 checked Airport → Old Town, return 19 Dec after pickup 18 Dec, V-Class, cash. Independent half-up cent calculations apply 5% return to (€45 × 2 + €20 × selected stops), then 5% cash to that rounded subtotal. Observed summaries matched: no stops €81.23; 1 stop €99.28; 2 stops €117.33; 3 stops €135.38. The no-stop vehicle cards also showed €81.23. Stop fees appeared once, as €20/€40/€60; the UI explained return then cash discount order. Step-3 and charged totals for these combinations remain unverified. No booking was submitted.

Changing trip type unnecessarily requested the unchanged OSRM route again; it timed out after approximately 8004 ms (`responseStatus: 0`) and withheld the estimate. Continue retried successfully (HTTP 200, approximately 2756 ms) and reached step 2. Safe failure is verified, but repeated routing adds an availability dependency and remains a Major reliability finding pending a route-reuse fix and browser retest.

[No-stop cards](evidence/preview-fa76c7d-city-return-cash-vehicles-desktop.jpg) · [1 stop](evidence/preview-fa76c7d-city-return-cash-1stops-desktop.jpg) · [2 stops](evidence/preview-fa76c7d-city-return-cash-2stops-desktop.jpg) · [3 stops](evidence/preview-fa76c7d-city-return-cash-3stops-desktop.jpg) · [Browser observations and network timing](evidence/preview-fa76c7d-city-return-stops-desktop.json).

### Route reuse fix • b0db87e • verification pending

`website/public/booking.js` now reuses a successful exact ordered-coordinate route for five minutes, avoiding OSRM requests for trip-option changes. Failed/approximate routes are never cached, reversed/changed coordinates require new routing, and hits do not extend expiration. Focused verification `node --test --test-name-pattern='trip option changes reuse' website/tests/launch-guards.test.js` passed. Vercel reported deployment `dpl_3cRWvre2UzYB3Yd2UAkTCro3V8kE` READY for b0db87e. BrowserOS on its immutable hostname could not initialize booking JavaScript: document remained `loading`, pricing/booking globals were undefined, and a diagnostic GET `/pricing-config.js` timed out at 10001 ms with responseStatus 0. This is not a browser pass for the fix. No submission occurred.

The uninitialized HTML displayed a hardcoded €204.40 Airport–Hallstatt estimate. That misleading initial estimate is an additional blocker: it must be replaced by an empty/loading state until verified pricing is available. Hosting/browser request root cause remains unisolated. [Screenshot](evidence/preview-b0db87e-loading-blocker.jpg) · [browser and network evidence](evidence/preview-b0db87e-loading-blocker.json).

### Initial fare placeholders fixed • pending deployed browser proof

Replaced all five vehicle-card totals plus the review, desktop-summary and mobile-summary totals with “—” in both booking HTML files. Approved rate labels remain unchanged. This prevents the hardcoded Airport–Hallstatt fare being presented while scripts load or fail. The focused HTML/route-cache regression command passed: `node --test --test-name-pattern='booking HTML never|trip option changes reuse' website/tests/launch-guards.test.js`. This is a source/test result; deployed BrowserOS verification is still required. A new branch-alias tab also initially returned an empty accessibility snapshot; no success is inferred from HTTP 200.

### Route reuse verified in Preview BrowserOS • application b0db87e

The branch alias loaded fully on a fresh attempt (document complete; new cached-route implementation present). With Airport → Old Town, three stops and cash, BrowserOS clicked One-Way then Return. OSRM Resource Timing remained exactly one successful request (HTTP 200, 2515 ms) throughout; routeReady stayed true. Summary changed to the independently expected €99.75 one-way and €135.38 return. No new provider request, loading fare gap or booking submission occurred. This closes the repeated-route-request defect for this tested EN desktop-size path. Expiry, coordinate change, reversal and approximate-route retry remain unit-test evidence, not browser proof. Earlier immutable-host loading failures remain unresolved; recovery does not establish their root cause.

[One-way screenshot](evidence/preview-b0db87e-route-reuse-oneway.jpg) · [Return screenshot](evidence/preview-b0db87e-route-reuse-return.jpg) · [Resource Timing and summaries](evidence/preview-b0db87e-route-reuse.json).

### Initial HTML deployed and three-stop return review • 16 December 2026

HTTP/1.1 push succeeded; Vercel reported b21b30e READY as `dpl_6a3T6yMDve4SDQh6PZhabw7VuSeD`. Same-origin BrowserOS GETs of `/booking.html` and `/de/booking.html` returned HTTP 200; all eight dynamic initial fare spans in each response contained “—”. This verifies deployed HTML, not a script-disabled rendering test. In the existing b0db87e browser runtime, step 3 and the sticky summary matched €135.38 for city return + three stops + cash. Screenshot shows both totals and the full discount breakdown. Charged amount remains unverified; no submit occurred. [Review screenshot](evidence/preview-return-three-stops-review-desktop.jpg) · [Browser response/DOM/network record](evidence/preview-b21b30e-initial-fares-return-review.json).

### City Tour EN hourly matrix • BrowserOS desktop-size

On the existing application b0db87e QA branch runtime at 1676×1029, actual UI selections of Salzburg City Tour and 3/4/8 hours produced base fares €210/€280/€560 and cash summaries €199.50/€266/€532, matching independent €70 × hours, then 5% cash. At 8 hours all vehicle cards displayed €532 and step-3 review equaled sticky summary €532. Pickup was selected as Old Town before advancing. No booking or payment was submitted. 3h/4h vehicle/review totals, German parity and requested native viewports remain pending; this pass had no fresh console instrumentation. The existing flight OS915 persisted after changing pickup from airport to Old Town: a minor stale optional-field issue to resolve or explain before handover.

[3h summary](evidence/preview-citytour-3h-cash-desktop.jpg) · [4h summary](evidence/preview-citytour-4h-cash-desktop.jpg) · [8h summary](evidence/preview-citytour-8h-cash-desktop.jpg) · [8h cards](evidence/preview-citytour-8h-vehicles-desktop.jpg) · [8h review](evidence/preview-citytour-8h-review-desktop.jpg) · [Browser observations](evidence/preview-citytour-en-desktop.json).

### German City Tour draft and review • BrowserOS

Clicked DE on the EN 8h review. German navigation initially stalled before body render; a 10-second wait timed out, with Resource Timing showing status 0 for external Tailwind/Iconify requests. It subsequently recovered without another navigation. The German step-1 screenshot proves restored Old Town pickup, 8 hours, 18 Dec 14:30, passenger/luggage quantities and €532 cash. The URL retained #step-3 while visible content was step 1: a Minor navigation consistency defect (restore intentionally starts at step 1, but URL is not synchronized). BrowserOS then clicked Weiter twice; vehicle cards, sticky summary and review all showed €532,00, base €560,00 and €28,00 cash discount. Review labels were German. This is an 8h desktop-size case, not full German parity; 3h/4h, native mobile and payment remain pending. No booking was submitted. The initial stall is a recovered failure with root cause unisolated.

[Restored draft](evidence/preview-de-language-navigation-loading.jpg) · [Vehicles](evidence/preview-citytour-de-8h-vehicles-desktop.jpg) · [Review](evidence/preview-citytour-de-8h-review-desktop.jpg) · [Loading/recovery and review evidence](evidence/preview-citytour-de-8h-review.json).

### Restored-step URL and paid-return handler fixes

Commit 611be2a synchronizes the initial history URL to #step-1 while preserving pathname and query parameters; syntax check passed. Deployed BrowserOS refresh proof remains pending.

Code review of Stripe-return handling then found `clearStripeBookingSession(reference)` used an undeclared variable; the handler's booking reference is `ref`. An isolated VM test reproduced `ReferenceError: reference is not defined` in the paid branch before confirmation rendering. The one-word correction to `ref` passes the regression: matching reference cleared, PAID_TEST_MODE confirmation rendered, notice removed, controls unlocked and confirmation step reached. This is fixture evidence only, not a browser or provider Stripe pass. Focused command `node --test-name-pattern='paid hosted checkout return|trip option changes reuse|booking HTML never' website/tests/launch-guards.test.js` passed 3/3. A direct full-file run also attempted the unrelated server fixture and failed on sandbox `listen EPERM`; it is not a full-suite pass. Earlier `node --test` wrapper output aggregated the file; this direct filtered invocation confirms the named test coverage explicitly.

### Restored URL browser retest

BrowserOS opened a fresh German branch-alias tab at `/de/booking.html?qa=step-restore#step-3`. Once scripts completed, the restored 8h City Tour was visible at step 1; URL became `?qa=step-restore#step-1`, and history state was `{stage:1}`. Query preservation and step/URL consistency pass for this new-navigation case. A preceding Control+r attempt did not establish a new document, so native refresh is not claimed. Paid Stripe-return execution remains unverified with the provider. [Screenshot](evidence/preview-restored-step-url.jpg) · [Browser observation](evidence/preview-restored-step-url.json).

### German short City Tour durations and minimum guard

BrowserOS on the QA branch German page at 1676×1029 entered 3h and 4h: summaries matched independent €70/hour less 5% cash, €199,50 and €266,00. Entering 2h withheld the estimate and Weiter stayed at step 1 with a German error; no API request occurred. Existing error was vague (“Bitte prüfen Sie die Strecke oder die Tourdauer.”). The source now explicitly requests a whole number from 3 to 24 in EN/DE, matching the existing valid-quote bounds. Focused `node --test-name-pattern='invalid City Tour hours' website/tests/launch-guards.test.js` passed: 0, 2, fractional 3.5, 25 and NaN stay at step 1 with the correct localized message. Deployed browser proof of the improved message is pending. No price rule changed. 3h/4h cards/review/charged totals remain open.

[3h](evidence/preview-citytour-de-3h-summary.jpg) · [4h](evidence/preview-citytour-de-4h-summary.jpg) · [2h before copy fix](evidence/preview-citytour-de-2h-validation.jpg) · [Browser observations](evidence/preview-citytour-de-short-durations.json).

### Duration error deployed retest • fec276f

Vercel deployment `dpl_6AMD3UiBFT4w5SJu46SeUr8d24LK` was READY. BrowserOS fresh German navigation restored the invalid 2h draft. Clicking Weiter showed “Bitte geben Sie für die Salzburg Stadttour eine ganze Stundenzahl von 3 bis 24 ein.”, retained step 1 and withheld the fare. Error/unhandled-rejection hooks recorded no error for this action, and no API request occurred. This verifies the German error fix. [Screenshot](evidence/preview-fec276f-de-duration-error.jpg) · [Browser/network record](evidence/preview-fec276f-de-duration-error.json).

The document's `booking.js` fetch completed HTTP 200 after 51286 ms, explaining this pass's long uninitialized state. Root cause remains unisolated; script delivery/initialization reliability is a Major launch issue, not closed by eventual recovery. Stale own audit tabs were closed; Stripe and Supabase inspection tabs retained.

### Startup delivery investigation and safe loading state

BrowserOS Resource Timing separated the 51s booking.js request: requestStart 4869ms, responseStart 5491ms (~622ms), responseEnd 55561ms. The ~50s delay occurred after the first response, so the evidence does not identify cold start as the cause. The compressed response was 28,752 bytes. Serial no-store GETs of booking.js, pricing-config.js and style.css timed out at 8s each. Vercel Preview error/fatal logs returned no matches in the queried window. [Timing/probe evidence](evidence/preview-script-delivery-diagnostics.json). No hosting restructure was applied without a demonstrated cause.

Both booking HTML pages now show a localized startup status with verified phone fallback and disabled desktop/mobile Continue controls. Successful booking initialization removes the status and unlocks controls before Stripe-return handling can apply its own payment lock. This handles slow/failed initialization honestly; delivery performance itself remains unresolved. Focused `node --test-name-pattern='booking startup|paid hosted checkout return' website/tests/launch-guards.test.js` passed 2/2. Deployed loading/ready BrowserOS proof remains pending.

### Startup fallback browser retest • 85d224d

READY Preview `dpl_CNjyZ6duYuZttjR1MLitvPZ9YzXo`: BrowserOS fresh German navigation initially observed document loading, booking script undefined, localized loading/phone status present and both Continue controls disabled. After booking.js completed HTTP 200 in 8711ms, document became complete, status was removed and both controls were enabled. Initial state is DOM evidence; screenshot was captured after readiness and must not be called a loading screenshot. This verifies the observed loading-to-ready transition, not a deliberately blocked-script outage or EN/mobile parity. Performance remains slow and root cause unresolved. [Ready screenshot](evidence/preview-85d224d-startup-ready-de.jpg) · [Both observed states and network timing](evidence/preview-85d224d-startup-states.json).

### Deployed booking API rejection and meeting-policy consistency

BrowserOS issued three synthetic malformed City Tour requests to the isolated QA `/api/bookings` endpoint. Expected valid 3h V-Class cash amount is 19950 cents. Changing expectedCents to 1, passengerCount to 7, or tourHours to 2 each returned HTTP 422 with `success:false` in ~1.1s/1.2s/0.8s. This proves these endpoint rejections only; it is not Stripe charge integrity proof. No record-count readback was obtained, and no valid request was sent. [Browser API evidence](evidence/preview-booking-tamper-api.json).

Code-only finding: confirmation instructions classified any nonempty flightNumber as airport pickup, including a hotel/city pickup carrying a stale flight from a restored draft. This could incorrectly promise an arrivals-hall meeting and 60-minute waiting instead of hotel/private-address meeting and 10 minutes. Server now uses the same address-based classification as booking validation. Focused `node --test-name-pattern='meeting and waiting policies' website/tests/launch-guards.test.js` passed. Valid booking response/browser proof remains pending; no provider/user-facing pass is claimed.

### German synthetic cash checkout and pickup-policy browser proof • f100bf5 server

Before submit, current Vercel metadata was read without decrypting secrets: Preview `PETRANS_BOOKING_STORE=supabase`, `SUPABASE_URL=https://wfzvevqoqjhcuqabzfae.supabase.co`, `PETRANS_LIVE_MODE=false`, `NOTIFICATIONS_ENABLED=false`, with no branch overrides. READY server f100bf5 (`dpl_7LYpFYBsJhejSfUbbhYoQ8uBaDNt`) accepted the German City Tour 3h form using Test User/test@example.com/+43 660 000 0000 and clearly marked QA notes. Cards, review, sticky summary and confirmation all showed €199,50. Browser POST /api/bookings returned HTTP 201 and PET-202612-019, UNPAID, PENDING_OWNER_CONFIRMATION. Confirmation showed German pending-owner status, 15–30 minute response guidance and free-cancellation policy. Submission instrumentation captured no JavaScript error.

Old Town pickup deliberately retained OS915. The server correctly returned address-based meeting instructions and 10-minute hotel/private-address waiting; notifications reported NOT_SENT/dispatched:false. No Stripe payment or external message was made. This closes the pickup-policy defect for this case and proves one German desktop-size cash flow; native mobile and the broader flow matrix remain open.

Independent database readback remains unverified: Supabase connector returned permission denied. Automatic approval review rejected creating a persistent SQL snippet; none was created. Attempting Table Editor navigation encountered a beforeunload warning for the pre-existing SQL editor, which was dismissed to preserve it. A 201 response is not being presented as an independently inspected database row.

[Vehicle cards](evidence/preview-f100bf5-de-3h-vehicles.jpg) · [Review](evidence/preview-f100bf5-de-3h-review.jpg) · [Confirmation](evidence/preview-f100bf5-de-3h-confirmation.jpg) · [Sanitized response, notification state, config and readback boundary](evidence/preview-f100bf5-de-cash-e2e.json).

### Optional account ownership at booking creation — code-only verification

The server now derives optional booking ownership from live Auth verification, never a body user ID. Guest requests without Authorization retain the existing booking store path. Account credentials with accounts disabled or non-Supabase storage are rejected before validation/storage; expired credentials require sign-in rather than silently becoming guest bookings. The proposed `petrans_account_book` RPC wraps profile, booking and exclusive ownership in one transaction and rejects replayed guest request IDs. SQL is a review draft only, not applied or database-tested. The booking page is not yet connected to authenticated submission.

`node --test website/tests/account-booking.test.js website/tests/account-api.test.js website/tests/account-auth.test.js website/tests/launch-guards.test.js` passed 17 tests, 0 failures, 0 skips using isolated loopback fixtures. Includes an HTTP request proving disabled account booking leaves the fixture store unchanged, provider-verified identity checks, adapter payloads, and existing guest/payment regression guards. This is not real OAuth/database/Stripe proof. Preview guard browser verification is pending. No production or account schema change.

### Optional account submission and local browser boundary

The EN/DE booking pages now have an explicit unchecked save-to-account choice for tabs carrying account session material. The browser checks server account availability and live session identity before enabling that choice; the server independently verifies it at creation. Authenticated idempotency is scoped separately from guest requests. Expiry stops selected account submission, with localized sign-in/guest guidance and unlocked retry controls. Existing Stripe-to-cash conversion does not change ownership. No profile fields are silently overwritten. Account pages now link back to booking.

The combined account/auth/PKCE/receipt/launch suite passed **22 tests, 0 failures, 0 skips**: `node --test website/tests/account-booking-client.test.js website/tests/account-booking.test.js website/tests/account-api.test.js website/tests/account-auth.test.js website/tests/account-client.test.js website/tests/booking-proof.test.js website/tests/launch-guards.test.js`. VM submission checks cover header attachment, separate guest/account request IDs, unchanged expected cents, no client user ID, expired-session no-submit and enabled retry controls. Provider responses are fixtures, not OAuth proof.

BrowserOS at local 127.0.0.1:42337 (1676×1029 CSS viewport) confirmed the helper HTTP 200, no-session guest panel hidden, zero account API requests, and synthetic Authorization submission rejected HTTP 503/ACCOUNT_UNAVAILABLE. Local server has no provider credentials, temporary storage, accounts/notifications/live mode disabled. An intentionally expired synthetic tab session displayed safe guest/sign-in guidance with disabled unchecked account saving; no valid login was fabricated or booking submitted. [Network/console evidence](evidence/local-account-booking-boundary.json) · [Expired choice screenshot](evidence/local-account-expired-choice.jpg). Real Google sign-in, database transaction/RLS, native mobile, DE and Preview account acceptance remain unverified.

**New browser-reproduced launch blocker:** EN booking head loads Tailwind and Iconify synchronously (`website/public/booking.html:45`, analogous DE and other pages). During host DNS/network failures, both external requests returned Resource Timing status 0 after ~15.4s; console raised `ReferenceError: tailwind is not defined` at line 47. Local assets loaded HTTP 200 in ~10–50ms, but after external failures the page displayed oversized imagery, unstyled links and every booking pane because utility classes were unavailable. [Screenshot](evidence/local-account-guest-cdn-outage.jpg). Recommend locally built static Tailwind CSS preserving the approved theme; dependency approval requested under project rules and remains pending. This is a local outage reproduction, not a claim that the deployed page currently has this layout.

Commit 5cf0b48 was saved locally. QA push failed with `Could not resolve host: github.com`; Vercel connector also failed transport. Later browser/UI edits therefore have no Preview pass yet. No production release, schema execution, real booking, payment or external notification.

### Refund lifecycle reconciliation — local signed fixtures only

Code review found no `charge.refunded` handler: a booking would remain PAID after a refund, and account history could label it paid. `website/stripe-refunds.js` now re-reads the event's PaymentIntent with expanded latest charge, verifies stored intent or active Checkout ownership, EUR amounts, captured/received totals, mode and cumulative refunded amount, and compare-and-swaps partial/full refund state with bounded event IDs. Duplicate events are idempotent; stale partial observations cannot reverse a full refund. Refund-before-success verifies active Checkout ownership. Late successful-payment handlers acknowledge already-refunded payments without restoring PAID or dispatching a new paid notification. Original fare and pending-owner booking status stay intact. No refund is created by the website. Exact refunded amount remains available in Stripe; only financial state is persisted in the existing booking JSON. No new database fields/grants or migration are required.

The status endpoint now returns refunded/partially_refunded rather than paid for a refunded booking. EN/DE account labels and Checkout return guidance distinguish refunds and prevent another payment attempt. **These frontend behaviors have VM fixture tests, not a BrowserOS/provider pass.** No actual refund, Checkout or PaymentIntent was created.

`node --test website/tests/stripe-refunds.test.js website/tests/account-client.test.js website/tests/launch-guards.test.js` passed **20 tests, 0 failures, 0 skips**. Covers current-provider amounts rather than event payload, duplicate partial/full deliveries, mismatched currency/mode/amount/charge/intent, repeated CAS failure/retry, refund-before-success ownership, late success, unchanged notification count, API refund status and EN/DE no-repay guidance. IDs beginning pi_fixture / pi_checkout_fixture / ch_ / evt_checkout_ in those tests are synthetic fixtures, not Stripe evidence.

Stripe documentation connector and web fetch both failed transport during this pass. Local installed SDK declarations confirm charge amount_captured/amount_refunded and expandable PaymentIntent latest_charge fields; the installed Stripe best-practices payment reference guided verified asynchronous handling. Dashboard's QA destination still needs `charge.refunded` subscription plus its missing Vercel signing secret before real sandbox verification. Explicit failed/expired webhook persistence remains open. GitHub DNS was still unresolved on recheck; these changes have no deployed proof.

#### Refund completion-status hardening

Follow-up review tightened reconciliation: the handler now pages through current Stripe refund records and counts only `status=succeeded` amounts. Pending, requires-action, failed or canceled refunds cannot establish a completed refund. Mixed pending/successful records show only the confirmed partial/full state. Empty/inconsistent/duplicate/truncated pagination fails safely rather than silently trusting a charge total. Work is bounded to ten 100-record pages; larger histories require manual reconciliation. Signed `refund.updated` and `refund.failed` events use the same provider reconciliation so subsequent refund state changes can be observed. Pending refund requests are not shown as completed refunds; a dedicated pending-refund customer label is not implemented.

The same scoped command then passed **21 tests, 0 failures, 0 skips**, adding paginated, pending-only, failed-only and mixed-refund cases plus signed refund.updated integration. No provider test was run. The QA destination must subscribe to charge.refunded, refund.updated and refund.failed; no remote subscription/configuration change was made. BrowserOS/provider refund proof remains open, as does the full hosted payment protocol.

### Durable notification claims and per-channel acceptance — local fixtures

Live notification dispatch now claims a 60-second lease in the existing booking row through compare-and-swap before any provider call. Accepted channels are reused, each new acceptance is saved while the other channel may still be in flight, and final state clears the lease. Concurrent senders fail explicitly; an expired lease can be reclaimed. Failed attempts retain an attempt count and exponential nextAttemptAt hint. Notification job IDs are stable per booking/request. No new table, RPC, migration or provider dependency was introduced. This improves the existing durable row state; it is **not a completed scheduled outbox**. There is still no due-job query/scheduler or complete lifecycle template set. Provider acceptance is not inbox delivery, and the provider-accepted/database-write-failed window still needs reconciliation within the provider idempotency window.

`node --test website/tests/notification-lease.test.js website/tests/launch-guards.test.js` passed **17 tests, 0 failures, 0 skips** after all notification changes. In the HTTP/store fixture, the owner channel is accepted and durably recorded while the customer response is held; a second dispatch is rejected with an active lease, and exactly two mocked provider calls complete. Additional fixtures cover accepted-channel reuse, stable provider keys, lease expiry recovery, missing/conflicting persistence, and existing booking/payment regressions. No external email was sent; no hosted Supabase lease/concurrency proof is claimed.

### Email template BrowserOS check — local component only

Actual EN/DE buildCustomerEmail output was served on a temporary loopback-only GET harness, using Test User, a clearly synthetic PET-202607-001 reference and a no-email-sent banner. BrowserOS at 1676×1029 CSS observed Omar in text/WhatsApp target, 14:00 CEST (EN) / MESZ (DE) for 12:00 UTC in July, and 10-minute hotel/address waiting for Old Town pickup despite retained flight OS915. Both pages had no horizontal overflow, external resource requests or console warnings/errors. Contact targets were inspected, not activated. The harness stores no booking and calls no provider. Amounts are supplied fixture values; this is not a calculator/payment test, inbox-client test or native-mobile proof.

[EN screenshot](evidence/local-notification-template-en.jpg) · [DE screenshot](evidence/local-notification-template-de.jpg) · [Browser observations/console/links](evidence/local-notification-template-browser.json) · [EN HTML](evidence/local-notification-template-en.html) · [DE HTML](evidence/local-notification-template-de.html). Remaining delivery, tax/legal, hours, rescheduling and German money-format claims are explicitly listed in CONTENT.md. Preview browser verification remains pending while GitHub DNS is unresolved.

### Notification recovery path and explicit saved-request errors

Added a default-disabled protected worker and service-only due-job RPC proposal. The worker is bounded to one stored reference, rechecks eligibility/leases/backoff, rejects arbitrary jobs, exposes only counters and returns failures to monitoring. Unknown provider acceptance, expired in-flight claims and exhausted attempts now require reconciliation instead of automatic resend. A saved booking whose notification fails returns NOTIFICATION_REVIEW_REQUIRED plus its public reference; EN/DE UI tells the guest the request is saved and to contact PETRANS, rather than claiming dispatch or encouraging a duplicate request.

`node --test website/tests/notification-retries.test.js website/tests/notification-lease.test.js website/tests/account-booking-client.test.js website/tests/launch-guards.test.js` passed 25 tests, 0 failures/skips. `node --test website/tests/postgres-bookings.test.js` passed 2 tests using a disposable local PostgreSQL cluster, including actual due-query SQL/grants. Hosted QA SQL was not applied and no scheduler or external mail was enabled. See docs/PETRANS_NOTIFICATION_RECOVERY.md for the release gate.

### Approved static CSS/fonts and native hidden-state protection

The owner replied APPROVE TAILWIND on WhatsApp after the approval question and requested polls. Installed exact dev-only Tailwind 3.4.19 (current v3.4 npm compatibility line), with install scripts disabled. npm install audited 136 packages with zero reported vulnerabilities. All 38 former CDN pages had identical theme objects; their runtime script/config blocks are replaced by the same generated 39,103-byte local stylesheet. Existing palette/font definitions remain. Decorative Iconify scripts are deferred on 41 pages. The existing four font families are self-hosted as 11 unmodified WOFF2 assets (194,628 bytes total), with four official SIL Open Font Licenses and checksummed provenance. No runtime Google Fonts import remains in the shared stylesheet.

BrowserOS local EN navigated all three steps with synthetic data, then the deliberately injected notification-state-write failure produced HTTP 503 / NOTIFICATION_REVIEW_REQUIRED / PET-202612-002. Cards, review and summary showed the independently expected City Tour 3h cash amount: 70 × 3 × 0.95 = €199.50. No actual payment or external email occurred. A fresh DE tab loaded the local CSS/fonts, showed the German €199,50 review/summary, no horizontal overflow and zero console warnings/errors. The older EN tab's console retained earlier pre-conversion errors; those are preserved as historical entries, not claimed current errors or a fresh-console pass.

During the initial CDN outage, hidden static confirmation/paid text and a sample flight number were visible beside the failed cash form. Critical booking panes, flight and payment rows now use native hidden attributes with an inline semantic rule, synchronized by JS. A deliberate local-utility-stylesheet-disable test kept only step 3 visible and hid the confirmation/paid/flight rows without changing application state or responses. The broader layout still requires its local stylesheet; this guard does not claim a fully styled page when all CSS is missing.

`npm run build:css --prefix website` passed. `node --test website/tests/static-assets.test.js website/tests/account-booking-client.test.js website/tests/launch-guards.test.js` passed 20 tests, 0 failures/skips, including clean-build byte equality, no runtime Tailwind HTML references, deferred icon scripts, initial confirmation hiding and font licenses/checksums. BrowserOS sampled body colors/font and pickup input spacing match the prior theme. Native requested viewports remain unverified: popup width/height request 390×844 actually yielded 958×1041 and was closed, not counted as mobile proof. Current local captures are 1676×1029.

[EN vehicle cards](evidence/local-compiled-css-vehicles-en.jpg) · [EN review](evidence/local-compiled-css-review-en.jpg) · [EN saved-request warning](evidence/local-compiled-css-notification-error-en.jpg) · [DE trip](evidence/local-compiled-css-trip-de.jpg) · [DE review](evidence/local-compiled-css-review-de.jpg) · [before visibility fix](evidence/local-notification-error-before-visibility-fix.jpg) · [utility-CSS-disabled guard](evidence/local-native-hidden-with-utility-css-disabled.jpg) · [raw browser/network/console observations](evidence/local-compiled-css-and-notification-recovery.json). Hosted Preview retest remains required; local results do not establish deployed acceptance.


### Current deployed Checkout failure and storage mitigation — 16 December

Environment: isolated QA Preview, READY revision `81c08e8`, stable branch alias. BrowserOS CDP device metrics now work using the documented JSON argument: actual `innerWidth=390`, `innerHeight=844`, DPR 1 and no horizontal overflow. This supersedes the earlier viewport-tool limitation for this case only; the full matrix still needs execution.

City Tour 3h, Old Town pickup, 20 December 2026 10:00, V-Class, 4 passengers: card review, summary and mobile sticky total all €210.00 (70 × 3). Clicking Pay Online disabled both submit controls while processing. `/api/bookings` returned 201, PET-202612-020, €210, PENDING_ONLINE_PAYMENT, PENDING_OWNER_CONFIRMATION. `/api/stripe/create-checkout-session` returned 503 in 992 ms. Browser console reported no errors/warnings. The visible fallback selected cash and showed €199.50 (210 × .95), with an explicit failure/retry explanation. No card details were entered, no PaymentIntent was created and no cash confirmation was submitted.

Stripe sandbox Workbench API request `req_kzcg47tdSuSWUC`, 16 December 11:50:47 UTC, returned 400 invalid_request_error for `payment_method_types`, under SDK 23.3.0/API 2026-11-18.endive. Its request amount was 21000 EUR cents and metadata matched the synthetic reference/contact/trip. The [Stripe migration notice](https://docs.stripe.com/changelog/endive/2026-09-30/remove-payment-method-types-checkout-sessions) confirms `allowed_payment_method_types` replaces it. The fix uses that replacement with card-only selection, and safe provider request ID/code/parameter diagnostics without raw error messages.

[Card review screenshot](evidence/stripe-city-card-review-mobile-81c.jpg) · [Failure/cash fallback screenshot](evidence/stripe-checkout-503-cash-fallback-mobile-81c.jpg) · [Sanitized browser/network/provider observations](evidence/stripe-checkout-endive-before.json). Full-page screenshots place fixed overlays at capture scroll positions; they do not establish that those overlays cover all positions during normal scrolling.

Vercel Resources on this READY deployment showed one `/website/server.js` function at **69.1 MB**. Project Usage showed 8.22 GB function storage during its displayed period; the user's team screenshot showed 8.67/10 GB. [Baseline screenshot](evidence/vercel-functions-storage-before.jpg). Proposed config emits image/card/logo/font directories through the static builder and excludes those same paths from Node packaging, leaving HTML/API and server-required Vienna JS with Express. No assets or old deployments are deleted. Root ignored-build step skips docs-only pushes using the previous successful branch SHA; same-SHA/env redeploys still build. Actual deployed bundle reduction is pending and must not be inferred from these config checks.

`node --test website/tests/launch-guards.test.js website/tests/static-assets.test.js` passed **20 tests, 0 failures, 0 skips** with localhost/child-process permissions after the initial sandbox invocation failed at file level. [Verification record](evidence/checkout-storage-regression.txt). This proves isolated guards/config behavior only; hosted Checkout success and storage reduction await deployment and BrowserOS retest.


### Deployed asset packaging and Checkout retry finding — revision 221f47b

Vercel deployment `dpl_3nbF7GoFacb4WS8GJdw8NaLLxYiY` reached READY on the authorized QA branch. BrowserOS Resources shows `/website/server.js` **1.21 MB**, versus **69.1 MB** baseline, with 222 static assets (about 98.25% smaller function). [After screenshot](evidence/vercel-functions-storage-after-221f.jpg). Browser requests for `/fonts/fonts.css`, `/images/salzburg-hero.jpg` and `/card/petrans_card_design2_complete.pdf` returned 200 with expected CSS/JPEG/PDF content types and nosniff; visible brand image loaded. Four font WOFF2 requests returned 200. Original URLs remain intact. The deployment uses committed card files; unrelated local edited card files were deliberately not staged. This does not establish a reduction in already accrued team GB-month usage.

Retrying the same pending synthetic PET-202612-020 booking after the Endive parameter correction produced provider HTTP 400 `idempotency_error`, request `req_SOlo22I86jxTMz`, 11:58:38 UTC, and app HTTP 503. No PaymentIntent or payment resulted. Stripe recorded a changed request under the previous key. Review found an additional retry defect: `expires_at` was derived from current time on each request, and the requested UI language could also change the payload. The next fix uses Stripe's default expiry, stored booking language and a versioned key partitioned by callback origin. Existing stored sessions are still retrieved first. An isolated provider fixture now simulates creation followed by a response timeout and insists the retry parameters are byte-equivalent and return the original session. `node --test website/tests/launch-guards.test.js` passed **15 tests, 0 failures/skips**, exit 0. The next hosted retry is still pending.

The Supabase connector refused the read-only project query with permission denied. BrowserOS's existing QA SQL result shows the update RPC permits Checkout session/attempt/event fields and is SECURITY INVOKER; no query was changed or run here. Fresh independent booking-row readback is still required.


### Hosted 4242 and German 3DS success — revision 1d6cc7e

Both cases used the stable isolated QA alias at actual BrowserOS 390×844 device metrics, synthetic Test User/test@example.com/+43 6600000000, and Stripe Sandbox only. EN PET-202612-020: 70 × 3 = €210 review/sticky/hosted/confirmation; PaymentIntent `pi_3UnGvERxJA6ZJT1I11qF2Qmx`, EUR 21000 cents, succeeded. DE PET-202612-021: the same independent €210 expectation, challenge shown and COMPLETE clicked, German confirmation €210,00; PaymentIntent `pi_3UnH3zRxJA6ZJT1I0JWfWzTP`, Dashboard €210 EUR/Succeeded/3155. Both provider metadata blocks matched reference, synthetic name/phone and trip.

Supabase connector read permission was unavailable, so BrowserOS Table Editor was used as the authorized read-only fallback. Opened existing `petrans.bookings`, reloaded, read the rendered JSON cell and returned only whitelisted fields. Both records are PAID_TEST_MODE, PENDING_OWNER_CONFIRMATION, €210, NOT_SENT with owner/customer dispatched false. Existing SQL-editor scratch tab was not modified.

For PET-020, Checkout event `evt_1UnGvFRxJA6ZJT1IVEY00mdi` delivered 200 at 12:03:08 UTC. PaymentIntent event `evt_3UnGvERxJA6ZJT1I15gEPikb` first returned 409 at 12:03:06, automatically recovered to 200 at 12:03:21. Manually clicked Resend in the sandbox; it returned 200 received true at 12:06:59. Subsequent independent DB read retained one stored Checkout event ID and the same financial state. This is signed provider/replay evidence, not merely a redirect/polling success. Invalid-signature behavior remains fixture-only on the current release.

EN console showed zero warnings/errors. DE reused tab 98 retained three historical Play CDN warnings from older pages; it is not a clean-console pass. Current asset/network requests use the local stylesheet/fonts. Full 3DS/decline/tamper/interruption/desktop protocol remains open.

New Major finding: refreshing EN paid confirmation at `/booking.html#step-1` removes the visible reference and shows a fresh step-1 form. It does not lose the durable paid record, but can confuse a paid guest. [Before screenshot](evidence/stripe-paid-receipt-refresh-before-mobile-1d6.jpg). Targeted fix preserves public receipt URL/session ID in this tab, reuses the existing 24h private receipt proof and rechecks the server on every refresh. No paid status is trusted from browser storage. Its scoped launch/account/static suite passed **23 tests, 0 failed/skipped**, exit 0. Deployed browser acceptance of this fix is still pending.

[EN hosted form](evidence/stripe-hosted-form-mobile-1d6.jpg) · [EN confirmation](evidence/stripe-4242-confirmation-mobile-1d6.jpg) · [provider success](evidence/stripe-4242-provider-success-1d6.jpg) · [webhook replay](evidence/stripe-webhook-replay-200-1d6.jpg) · [sanitized EN record](evidence/stripe-4242-hosted-deployed-1d6.json) · [DE review](evidence/stripe-3ds-review-de-mobile-1d6.jpg) · [3DS challenge](evidence/stripe-3ds-challenge-de-mobile-1d6.jpg) · [DE confirmation](evidence/stripe-3ds-confirmation-de-mobile-1d6.jpg) · [sanitized DE record](evidence/stripe-3ds-hosted-de-mobile-1d6.json).


### Paid receipt refresh verified — revision 75f87b6

Deployment `dpl_EKLuUChfm9VuW64a4nHPLJ58xpCt` reached READY in isolated QA. Reopened the existing paid return for PET-020 using its public session ID and existing private tab proof; the server returned 200, the URL became `/booking.html?receipt=PET-202612-020#step-4`. Reloading the page again retained reference, €210.00, test-paid badge and only pane 4, after a fresh `/api/stripe/session-status` 200. No POST/payment creation occurred. EN console remains zero warnings/errors. Verified at actual 390×844 and again actual 1440×900 with no horizontal overflow. The desktop check covers receipt rendering/refresh, not a full desktop booking/payment flow.

In the other tab, opening PET-020's public receipt link without that booking's private tab proof showed Payment status unconfirmed / Do not pay again / contact number, disabled submission and kept the confirmation hidden. It made no API call without a session ID and did not infer payment from the URL. Reopened German PET-021 through its legitimate existing proof/session, then reloaded: `/de/booking.html?receipt=PET-202612-021#step-4`, only pane 4, €210,00, German test-paid badge, server status 200. No new booking, charge or notification. Expired proof/provider downtime remain fixture-covered failure paths; a complete current hosted negative protocol remains pending.

[EN mobile refreshed receipt](evidence/stripe-paid-receipt-refresh-after-mobile-75f.jpg) · [DE mobile refreshed receipt](evidence/stripe-paid-receipt-refresh-de-mobile-75f.jpg) · [EN desktop refreshed receipt](evidence/stripe-paid-receipt-refresh-desktop-75f.jpg) · [missing-proof failure](evidence/stripe-receipt-without-proof-mobile-75f.jpg). The 23-test local regression result is recorded above; no additional source edit occurred after those passing checks.


### Desktop receipt/sidebar mismatch reproduced — follow-up blocker

The 1440×900 refresh screenshot on 75f87b6 proves an additional failure: confirmation PET-020 correctly shows Old Town → City Tour 3h / €210, while the desktop sidebar incorrectly shows default Airport → Hallstatt / €218.12 cash. `/api/stripe/session-status` was 200 and the console had no errors: this is stale client state, not a failed payment API. The desktop receipt refresh alone must not be counted as a summary-consistency pass. Screenshot: [before fix](evidence/stripe-paid-receipt-refresh-desktop-75f.jpg).

Targeted correction hydrates summary fields from the verified booking and uses its stored quote for a submitted receipt rather than recalculating historical payment from current/default state. Submitted step indicators are disabled; a new booking requires the explicit reset action. The final scoped launch/account/static command passed **25 tests, 0 failures/skips**, including authoritative stored-fare summary/route/date and receipt navigation guards. This supersedes the intermediate 24-test run before the final guard was added. Deployed EN/DE desktop/mobile comparison remains pending.


On READY e621301, BrowserOS EN 1440×900 and DE 390×844 reloads now show receipt = review = sidebar = mobile sticky at €210.00 / €210,00, matching route and pickup date; session-status 200, no overflow, submitted indicators disabled. [Raw observations](evidence/receipt-summary-e621.json) · [desktop screenshot](evidence/stripe-receipt-summary-matches-desktop-e621.jpg). The screenshot also exposed a base-fare line displaying a dash: persisted engine quotes hold amounts under breakdown, while the display expects flattened fields. The mapping is corrected without recomputation; seat/ski counts now come from the verified record. The real breakdown renderer (not a stub) is covered in the final 25-test scoped suite, 0 failures/skips. Deployed itemization retest remains pending.


### Final receipt breakdown and negative mobile checks — QA 14749b9

READY deployment `dpl_E3e9XFwxffrhym9ZJu5X72ySqfJf`: EN 1440×900 and DE 390×844 receipt reloads now show the base line €210.00 / €210,00, matching total/summary, correct trip and status GET 200. [Final itemization screenshot](evidence/stripe-receipt-breakdown-desktop-147.jpg). No new source changes after the final real-renderer regression suite: 25 passed, zero failed/skipped.

Mobile negative tour flow at the stable QA alias (started during e621301→14749b9 transition; relevant validation/payment code unchanged): past pickup 15 December was blocked on step 1 with Pickup date cannot be in the past, no booking POST. On step 2, selecting E-Class for 4 passengers/4 large bags retained V-Class and displayed the explicit 3-passenger/2-large/2-cabin limit. No page overflow (document width=390). On step 3, empty contacts, invalid email and invalid phone each produced a specific inline message and zero booking POSTs. Screenshots: [past date](evidence/validation-past-date-mobile-147.jpg), [capacity rejection](evidence/capacity-eclass-four-passengers-mobile.jpg), [empty contacts](evidence/validation-empty-contact-mobile.jpg), [email](evidence/validation-invalid-email-mobile.jpg), [phone](evidence/validation-invalid-phone-mobile.jpg). These cases do not establish all validation or German parity.

Completed the 3-hour City Tour as synthetic Test User, 22 December 10:00, V-Class, 4 passengers. Card review €210.00; booking PET-202612-022 was pending online payment/owner confirmation. Hosted sandbox 9995 card showed Your card has insufficient funds. Try a different card. Stripe payment `pi_3UnHM4RxJA6ZJT1I0Agvtmbe` attempted EUR 21000 cents; Workbench payment-page confirm returned **402** at 12:30:48 UTC. Provider metadata matched reference/name/phone/trip. Returned through the Checkout Back link; PETRANS session-status 200 still showed PENDING_ONLINE_PAYMENT and €210, with an explicit retry/cash message.

Selected Cash to Driver: review/sticky €199.50 (210 × .95). Submitting called `/api/stripe/switch-to-cash`, **200** at 12:33:45.848 UTC; same reference PET-022, PAY_TO_DRIVER_CASH, UNPAID, PENDING_OWNER_CONFIRMATION, €199.50. Confirmation hid the paid row and matched the summary. Stripe Dashboard shows session expiry **200** at 12:33:44 and the payment canceled at that time. BrowserOS independently read `petrans.bookings` from Supabase Table Editor: same reference/amount/state, Checkout pointer null, NOT_SENT and both notification channels dispatched false. No duplicate booking or external notification was created. No real payment was collected. Cash receipt refresh is still outside the Stripe-only receipt restore mechanism and needs a separate decision/fix.

[Decline screenshot](evidence/stripe-decline-mobile-147.jpg) · [cash review](evidence/stripe-decline-switch-cash-review-mobile-147.jpg) · [cash confirmation](evidence/stripe-decline-cash-confirmation-mobile-147.jpg) · [provider failed/canceled](evidence/stripe-decline-canceled-provider-147.jpg) · [sanitized observations](evidence/stripe-decline-cash-mobile-147.json). Reused tab 105 retains historical Vercel React 418 and Supabase warnings; no clean-console pass is claimed. The displayed 402 is the expected test decline; provider network and the explicit UI error are both recorded.


### 3DS abandonment, reload, tamper and cached-Back blocker — fresh tab 111

Created a fresh BrowserOS tab for clean console evidence, actual 390×844, QA revision 14749b9, same synthetic contact, City Tour 3h / V-Class / 23 December 10:00. Double-clicked app Pay with clickCount 2: observed exactly one booking POST and one Checkout session POST, reference PET-202612-023, €210.00. Stripe session `cs_test_a0qo34tmQJZcoCudAejPciaY3y1Vmw1Ey3Pcq2BPcJainpf7EAdVNH7nCs`; PaymentIntent `pi_3UnHUlRxJA6ZJT1I0Ke3by5f`, provider Incomplete / €210.

Canceled the 3155 challenge: Stripe displayed We are unable to authenticate your payment method / choose a different method and try again. Retry reopened the challenge. BrowserOS waitForText did not match the cross-frame COMPLETE text, but a fresh snapshot proved the challenge was present; it was not treated as a provider failure or blindly re-clicked. Reloaded during that challenge and accepted Stripe's beforeunload warning: hosted checkout returned with empty card fields and an available retry button. Reentered the test card and verified another challenge appeared.

Browser Back during the third challenge, accepting beforeunload, reproduced a **Blocker**: PETRANS's bfcache-restored step 3 retained submitting=true and redirectingToStripe=true, both Pay buttons disabled on Processing. Screenshot [stuck buttons](evidence/stripe-back-processing-stuck-mobile-147.jpg). No app console errors/warnings in this fresh tab. Legitimate session-status GET returned 200, open, PENDING_ONLINE_PAYMENT, PENDING_OWNER_CONFIRMATION, €210. Independent reloaded Supabase Table Editor readback matched that reference/session/state and had NO_NOTIFICATION_RECORD. No paid claim or external notification.

Browser POST with the legitimate private tab token but expectedCents=1/amount=1 returned **409** from create-checkout-session; the legitimate status amount remained €210 and no extra checkout POST success was observed. Invalid signed synthetic payment_intent.succeeded body sent to QA webhook returned **400**, with confirmation still hidden. This provides deployed negative endpoint evidence without needing any signing secret.

Targeted fix listens for persisted pageshow after Stripe redirection, clears stale submission flags and passes the existing session through the same authoritative status handler before offering retry/cash or rendering paid. Unconfirmed status remains blocked, including recheck. The combined launch/account/static/refund fixture command passed **31 tests, zero failures/skips**, including exactly-once cached-page recovery and refunded guidance. Hosted cached-Back retest remains pending.

[Challenge before abandon](evidence/stripe-3ds-before-abandon-mobile-147.jpg) · [authentication error/retry](evidence/stripe-3ds-abandoned-retry-mobile-147.jpg) · [challenge before refresh](evidence/stripe-3ds-before-refresh-mobile-147.jpg) · [blank form after refresh](evidence/stripe-3ds-after-refresh-mobile-147.jpg) · [sanitized observations](evidence/stripe-3ds-interruption-before-147.json).

Vercel documentation-only commit 73ad7b1 deployment `dpl_HV5Xp1QX6JVKCAbAptMzDeSCHUnz` is CANCELED. Its build logs explicitly say Ignored Build Step returned exit code 0. The last successful deployment remains 14749b9; no extra function bundle was built for the evidence-only push.


### Cached-Back correction verified — b0ff3f5

READY deployment `dpl_3WkFKZ4PK5Sr5iGKJouwEerF6pkG`. Loaded the new code in the same legitimate PET-023 tab, restored its 23 December City Tour draft, retried checkout and verified the same existing cs_test session. Entered 3155, saw the challenge, then used Browser Back and accepted beforeunload. The cached PETRANS page now made session-status **200**, kept €210, reset submitting/redirecting/checking flags, enabled Pay Online and showed Payment was not completed / retry or cash. Fresh tab console remains zero warnings/errors. A further legitimate status GET confirms the same reference/session, PENDING_ONLINE_PAYMENT, PENDING_OWNER_CONFIRMATION and €210; no new payment or booking reference. [After screenshot](evidence/stripe-back-recovered-mobile-b0f.jpg) · [sanitized observations](evidence/stripe-back-recovered-b0f.json). The combined fixture command passed 31 tests as recorded above; no source edit followed that check.

This closes the reproduced EN-mobile pending-session bfcache blocker. It does not certify paid-return bfcache, explicit challenge FAIL or the full DE/desktop interruption protocol. Cash receipt refresh also remains separate from the Stripe receipt restoration fix.


### Explicit 3DS FAIL — b0ff3f5

Retried the same PET-023 Checkout session, entered only the 3155 test card, observed the challenge and clicked FAIL. Stripe displayed its authentication failure/retry message. Dashboard retained the same PaymentIntent `pi_3UnHUlRxJA6ZJT1I0Ke3by5f`, €210, Incomplete, with 3D Secure attempt failed at 13:00:21 UTC; the confirmation request was 200 at 13:00:09 (requires action, not payment success). No new Checkout creation appeared in the provider logs after the original 12:38:56 request. Returned through the sandbox Back link: PETRANS status GET 200, same reference, PENDING_ONLINE_PAYMENT and PENDING_OWNER_CONFIRMATION, €210, confirmation hidden, Pay enabled and explicit incomplete-payment retry/cash message. Fresh tab console still zero warnings/errors. [Explicit FAIL screenshot](evidence/stripe-3ds-explicit-fail-mobile-b0f.jpg). Earlier evidence files that list explicit FAIL as remaining describe their earlier timestamps; this observation closes that EN-mobile case only.

### Native desktop tour regression — b0ff3f5

BrowserOS page 111 was listed as task-owned, then CDP Emulation.setDeviceMetricsOverride was set to width 1440, height 900, deviceScaleFactor 1, mobile false. DOM readback confirmed 1440×900. Used native form input and step buttons to change the existing synthetic City Tour draft to 4h, 8h and 3h, and native payment-choice controls for cash/card. Independent expectations: €70/hour, card €280/€560/€210; cash ×0.95 gives €266/€532/€199.50. All observed review and desktop-summary values matched. Visible card screens were separately captured at 4h and 8h card; hidden vehicle DOM prices are not substituted for visible-card evidence. Screenshots and precise scope are in [CALCULATOR.md](CALCULATOR.md#native-desktop-tour-regression--qa-b0ff3f5--16-december-2026).

EN reload retained the trip/duration/date and €210 card estimate, returning to step 1 under the existing initializer; progressing restored the review. DE toggle and both Continue controls produced a German 3h review at €210,00, repricing to €199,50 on cash. The English shortcut location string persisted, so this is a German-price pass, not full language-parity acceptance. Console readbacks contained zero errors/warnings. DE Resource Timing had no `/api/` resources for this pure browser calculation. No booking POST, Stripe action or client notification was triggered during this regression; PET-023 remains an earlier pending payment record. These observations do not certify desktop payment or a charged 4h/8h amount.

### Account proposal — local PostgreSQL verification

Added `website/tests/postgres-accounts.test.js` following the existing disposable Unix-socket-only PostgreSQL test pattern. First run: two subtests passed, three failed; the test harness needed PostgreSQL scalar-to-JSON normalization, and an actual identical authenticated-booking replay violated `booking_accounts_pkey`. Added the same-owner early return to the draft SQL; another owner still raises request conflict. Second run: six tests passed (five subtests plus parent), zero failures/skips, exit 0. Strengthened pagination to require a nonempty second page; final combined account verification recorded separately. Real local RLS/column grants, concurrent claims, proof/email checks, replay isolation, history whitelisting and restricted Auth-user deletion are covered. No hosted schema, OAuth configuration, account enablement or notification changed. See [account boundary](../docs/PETRANS_ACCOUNTS.md#local-sql-verification--16-december-2026). Current Supabase changelog and RLS docs were reviewed; neither substitutes for hosted advisors or authenticated browser acceptance.

Final account verification: `node --test website/tests/postgres-accounts.test.js website/tests/account-api.test.js website/tests/account-auth.test.js website/tests/account-client.test.js website/tests/account-booking.test.js website/tests/account-booking-client.test.js` passed **15 tests, zero failures/skips, exit 0**. Local PostgreSQL stopped through test teardown. This code-only/database proof does not close the deployed account BrowserOS gate.

### Owner-approved account schema applied to QA

Owner WhatsApp response APPROVE QA ACCOUNTS at 13:18:23 UTC authorized the reviewed two-table/four-function schema in the dedicated QA project only. Connector SQL and advisors returned permission denial, so BrowserOS used a new SQL-editor scratch on page 110, preserving the original page 71 query. Baseline: 23 bookings, digest fc63e6533c42328fc6a37c6c02b9500b, no account tables. Native typing initially inserted a partial draft; it was detected before Run. The complete editor model was then compared line-by-line to the tested 8310-character file (leading/trailing indentation only differed), and Run returned Success / No rows returned. The earlier empty-query Run returned a harmless minimum-query-length error and made no schema change.

Read-only catalog verification confirms both table RLS flags, denied anonymous profile reads, denied customer verified-email updates and all four service-only SECURITY INVOKER functions with empty search_path. Booking count and aggregate digest exactly match baseline. [Sanitized readback](evidence/account-schema-qa-verification.json), [applied](evidence/account-schema-qa-applied-browser.jpg), [permissions](evidence/account-schema-qa-permissions-browser.jpg). No account records, notifications or production changes were made. This used direct SQL, not a Supabase migration-history entry; CLI migration capture remains to be reconciled before production.

Refreshed BrowserOS Security Advisor shows zero errors, two warnings concerning public/authenticated execution of pre-existing public.rls_auto_enable(), and two information suggestions. [Advisor screenshot](evidence/account-schema-qa-security-advisor.jpg). Those warnings are **not fixed** or dismissed; function definition/event-trigger review remains necessary before a privilege-change proposal. The new account functions are not SECURITY DEFINER. Accounts remain disabled and Google sign-in/browser account separation are unverified. BrowserOS 390×844 EN/DE account pages show explicit unavailable messages and guest/contact alternatives rather than dead sign-in buttons: [EN](evidence/account-disabled-en-mobile-b0f.jpg), [DE](evidence/account-disabled-de-mobile-b0f.jpg). EN config resource was HTTP 200; the fresh console remained clear during calculator checks, while dashboard warnings are separate.

### German native mobile transfer continuation • b0ff3f5 QA

At native BrowserOS 390×844, continued `/de/booking.html` from the saved test City Tour draft. On switching service to one-way, previous Hallstatt destination/5.5 km were temporarily visible while routeReady=false; the page showed calculating and no price (`—`), and remained step 1. Selecting airport pickup plus Photon result “Hallstatt Weltkulturerbe TOUR…” resolved to Hallstatt Lahn Terminal and server route estimate 82 km (`/api/locations/search` HTTP 200). V-Class cash €218.12, Vito €202.54, E-Class/Renault €194.75, Sprinter €272.65; cards and the visible German review/sticky amount matched for V-Class. Missing airport flight number kept the user on step 1 with German correction; synthetic OS 915 proceeded. DE review route, vehicle and amount matched; console showed zero errors/warnings and document width did not overflow 390px. [Cards](evidence/de-hallstatt-vclass-390-b0f.jpg) · [review](evidence/de-hallstatt-review-card-390-b0f.jpg) · [cash review](evidence/de-hallstatt-review-cash-390-b0f.jpg) · [transient stale draft](evidence/de-tour-state-leak-390-b0f.jpg). No final booking submit, payment or notification.

On native BrowserOS 390×844 DE Preview, refreshed at step 3 and used browser Back/Forward; draft contact values (Test User, test@example.com, +43 660 000 0000) and the Airport → Hallstatt cash summary €218.12 were restored. Console showed no errors. The booking request button was not pressed. [Restored-draft screenshot](evidence/de-draft-restored-390-b0f.jpg).

### Latest QA deployment and Vercel storage quota • 16 December 2026

### Fresh Vercel usage snapshot • 17 December 2026

BrowserOS project overview screenshot on the signed-in Vercel team shows the last-30-days usage summary for `petrans-salzburg-preview`: **Functions Storage 8.67 GB / 10 GB**, **Fast Origin Transfer 1.86 GB / 10 GB**, and **Fluid Active CPU 20m 48s / 4h**. This is current account-level project-list evidence, not per-deployment attribution. No retention, deployment, or billing setting was changed. [Usage screenshot](evidence/vercel-usage-2026-12-17.jpg).

### Vercel storage recheck • BrowserOS • 17 December 2026

The signed-in project Usage page for `petrans-salzburg-preview` (Hobby plan) showed **Functions Storage 8.45 GB / 10 GB**, **Deployment Storage 1.34 GB / 10 GB**, for 17 Nov–17 Dec 2026. It displayed an update about one minute before capture. This does not identify which deployment created the usage; the meter is not a directly reclaimable deployment inventory. [1440×892 BrowserOS screenshot](evidence/vercel-functions-storage-2026-12-17-live.jpg) · [sanitized observation](evidence/vercel-functions-storage-2026-12-17-live.json). No retention, deployment, billing or other Vercel setting was changed.

### Vercel quota and retention final recheck • BrowserOS • 17 December 2026

At 15:36 UTC, BrowserOS re-read the signed-in project Usage chart and Build and Deployment settings. Usage was **8.45 GB / 10 GB Functions Storage**, **1.5 GB Deployment Storage**, on the Hobby plan, with the chart range Nov 17, 8am–Dec 17, 8am; the chart showed a sharp increase after Dec 13. Settings currently read Canceled **1 day**, Errored **1 week**, Pre-Production **1 week**, Production **30 days**. This confirms the previously owner-approved QA retention policy is still active; no setting was changed in this recheck. Production retention remains 30 days to preserve rollback history. Usage attribution is unavailable in this chart, so retention cannot be claimed to have solved or reduced the Functions Storage meter. [Functions Storage chart screenshot](evidence/vercel-functions-storage-recheck-2026-12-17.jpg) · [Build and Deployment readback](evidence/vercel-storage-retention-recheck-2026-12-17.json).

### Same-location error clarity • local Express • BrowserOS • 17 December 2026

After selecting Salzburg City Center / Old Town as both ends and pressing Continue, BrowserOS showed a specific localized error in EN and DE, stayed on step 1, and kept the total at —. Screenshots are 1440×888 CSS viewport captures. This copy-only fix preserves the existing same-point route rejection and does not change any price. BrowserOS console events were not captured; the earlier same-point test established the no-route-request behavior for that guard. No booking or payment was submitted. [EN](evidence/local-same-location-specific-message-en-2026-12-17.jpg) · [DE](evidence/local-same-location-specific-message-de-2026-12-17.jpg) · [sanitized trace](evidence/local-same-location-specific-message-2026-12-17.json).

### Fresh public-alias stale-fare recheck • 17 December 2026

BrowserOS on the user-supplied Vercel alias showed pickup text “Ignaz Harrer Straße Salzburg” but retained Airport → Hallstatt at 5.5 km and €42.75 cash. `locations.js` returned HTTP 200 in 1,172 ms, `window.PETRANS_LOCATIONS` was undefined, and Resource Timing contained no `/api/locations/search` request. A read-only same-origin fetch of the served script returned HTTP 200 and showed `CURATED_PLACES` declared at line 12 but undeclared shorthand `KNOWN_PLACES,` exported at line 833. The current workspace source maps `KNOWN_PLACES: CURATED_PLACES` at `website/public/locations.js:951`. This exactly explains the deployment startup exception. No booking/payment request occurred. Screenshot is 1440×888 CSS. This pass did not capture console events; BrowserOS refused `Page.addScriptToEvaluateOnNewDocument` with `target_scope_unsupported`. The earlier same-alias console capture recorded `KNOWN_PLACES is not defined` and the Tailwind CDN warning; see [earlier console/network evidence](evidence/production-alias-content-stale-2026-12-17.json). [Fresh screenshot](evidence/public-alias-current-stale-fare-refresh-2026-12-17.jpg) · [fresh DOM/network/source record](evidence/public-alias-current-stale-fare-refresh-2026-12-17.json).

**Repeat reproduction in a second BrowserOS session on the same alias:** entered “Ignaz Harrer Straße 45, Salzburg”; suggestions remained absent and the prior Airport → Hallstatt €42.75 cash fare remained visible. The served script was fetched read-only (HTTP 200, 32,386 bytes); it again exported the undeclared `KNOWN_PLACES` shorthand, the locations global stayed undefined, and Resource Timing showed only `/locations.js` with no location-search or routing request. The fresh screenshot is 1668×1024 image pixels (not a claimed 1440×900 viewport). This pass did not capture console events and did not submit a booking or payment. [Repeat screenshot](evidence/public-alias-live-rerun-2026-12-17.jpg) · [updated trace](evidence/public-alias-current-stale-fare-refresh-2026-12-17.json).

### Owner-approved QA retention change • BrowserOS • 17 December 2026

After receiving the owner's WhatsApp approval for the exact QA-only policy, I saved the project-specific Deployment Retention Policy and reloaded the page. BrowserOS verified Canceled **1 day**, Errored **1 week**, Pre-Production **1 week**, Production **30 days**. [Saved project setting screenshot](evidence/vercel-retention-policy-2026-12-17.jpg) · [sanitized before/after record](evidence/vercel-retention-policy-2026-12-17.json). No manual deployment deletion, team-wide setting, plan change or production deployment was performed. Vercel's policy states deployments are deleted after their defined time, so older non-production previews may be automatically pruned by the service.

### Customer-facing AI Concierge fare response • BrowserOS Preview, 17 December 2026

On the current isolated Preview homepage, asked: “I need a transfer from Salzburg Airport to Hallstatt for 4 passengers with 2 suitcases. What vehicle fits and what is the price? Please explain cash and card options.” The assistant said V-Class (max 6, €2.80/km), Vito (max 8, €2.60/km), or Renault (max 8, €2.50/km), then said the exact EUR fare depends on routed distance and directed the visitor to the booking form; it said cash is 5% off. No fare, route distance or card total was returned. This is a Major product gap against `docs/PETRANS_ARCHITECTURE.md` §3.6, which requires the assistant to call the existing fare calculator and present a complete quote. No booking was started. The desktop screenshot is [here](evidence/preview-i7-ai-hallstatt-fare-desktop-2026-12-17.jpg).

Git push of audit-only revisions `0478d7f` and `9d2e257` completed on the approved QA branch. Vercel produced READY Preview `dpl_5N4RwiZ8KGDK5yVhbY5aBKaKJTJD` for `9d2e257`; the ignored-build rule skips docs-only revisions rather than rebuilding the function. BrowserOS opened the deployment-specific German booking URL at native 390×844, waited for the saved Airport → Hallstatt route to resolve, and read the sticky estimate €218.12. DOM widths were both 390px (no horizontal overflow). No booking or payment was submitted. [Mobile screenshot](evidence/latest-preview-german-mobile-390-2026-12-16.jpg).

Vercel's project-scoped Usage page for `petrans-salzburg-preview`, plan Hobby, last 30 days (16 Nov–16 Dec; updated 6 minutes before readback), reports **Functions Storage 8.44 GB / 10 GB** and **Deployment Storage 479.12 MB / 10 GB**. The latest `/website/server.js` function is **1.21 MB, Node.js 26.x, region IAD1**. A Vercel list request returned the newest 100 records, spanning 10–16 Dec: 97 READY and 3 CANCELED, with 86 on `qa/petrans-launch-preview-20261214` and 14 on `main`. This establishes high recent deployment volume but does not identify which historical bundle contributed the 8.44 GB total; old-deployment Resources inspection is still needed. [Usage screenshot](evidence/vercel-functions-storage-2026-12-16.jpg); latest Resources screenshot is retained as BrowserOS output for deployment `dpl_5N4RwiZ8KGDK5yVhbY5aBKaKJTJD`.

The project settings screenshot confirms the current retention policy is **30 days** for Canceled, Errored, Pre-Production and Production deployments. A proposed scoped reduction (Canceled 1 day, Errored 1 week, Pre-Production 1 week, Production 30 days) was visible in BrowserOS but not saved. The automatic approval review rejected saving because shortened retention can irreversibly delete prior Preview history; settings were reloaded, discarding the unsaved selections. No deployment history or Vercel project setting was changed. Owner approval for an exact retention policy is required before applying it. [Current policy](evidence/vercel-retention-policy-2026-12-16.jpg) · [unsaved proposal](evidence/vercel-retention-selection-2026-12-16.jpg).

### Live Express endpoints and framework mismatch

On the deployment-specific URL above, BrowserOS fetched /api/health, /api/stripe/config and /api/account/config: all returned HTTP 200. Stripe config reported configured:true, mode:test; account config reported disabled. No key material was accessed, no booking was posted, and no payment was attempted. [Sanitized request/response record](evidence/latest-preview-api-smoke-2026-12-16.json).

Vercel's live Build and Deployment settings show Framework Preset **Next.js** and Root Directory ./, while the deployment Resources page shows the actual serverless function is /website/server.js; root vercel.json routes Express and static builds from website/public. The repository root Next.js app is not the product, but the dashboard preset could mislead a future operator or change framework defaults. Added `framework:null` to the active root vercel.json and pushed commit `e6df8c6` to the approved QA branch. The resulting READY Preview `dpl_Hp9ZYR5iHE6nwoFWsaxKfYxanmgC` serves the German booking page and returns HTTP 200 from `/api/health`, `/api/stripe/config` (test mode), and `/api/account/config`; Vercel Resources still identifies `/website/server.js` (Node.js 26.x, IAD1, 1.21 MB). BrowserOS verified at 390×844 with no horizontal overflow and no failed resources reporting an HTTP status ≥400. No booking or payment submitted. Vercel's project metadata/dashboard still reports framework `nextjs`, so the override has not changed the visible project-level preset; it remains a deployment-maintenance finding. [Preview screenshot](evidence/framework-override-preview-mobile-390-2026-12-16.jpg) · [sanitized browser/API evidence](evidence/framework-override-preview-390-2026-12-16.json) · [settings screenshot](evidence/vercel-framework-nextjs-2026-12-16.jpg) · [Vercel framework configuration docs](https://vercel.com/docs/project-configuration/vercel-json).

### German homepage metadata repair • BrowserOS before/after

On READY Preview `dpl_Hp9ZYR5iHE6nwoFWsaxKfYxanmgC`, BrowserOS inspected `/de/` at 390×844. All three description elements had an English fragment parsed as stray HTML attributes, and the EN/DE/x-default hreflang group was duplicated. Fixed only the malformed trailing content and repeated alternate-link set in `website/public/de/index.html`; the approved German text remains intact. A standard-library HTML parser check passed for three valid descriptions and exactly one EN/DE/x-default triplet. Pushed `b016153`; Vercel returned READY Preview `dpl_GS6hAGA8s4YCHrJNHdDJPy7JaWft`. On the new deployment, BrowserOS observed exactly three description elements with no extra attributes, one hreflang triplet, `lang=de`, and a 390px document at 390×844. Resource Timing reported no failed HTTP-status resources; console was not captured. Contact targets on the page matched the verified phone, WhatsApp and email; they were inspected, not opened. No booking or payment. [Before source/DOM](evidence/de-home-meta-before-2026-12-16.json) · [before screenshot](evidence/de-homepage-meta-before-390-2026-12-16.jpg) · [after DOM](evidence/de-home-meta-after-2026-12-16.json) · [after screenshot](evidence/de-home-meta-after-390-2026-12-16.jpg).

### Hero trust-badge wrapping • 16 December 2026

The German badge text was clipped on the right in the 390×844 Preview: `white-space:nowrap`, 406px scroll width, 354px available width. Removed forced no-wrap from the EN and DE hero badges; retained all words and the existing palette. Pushed `ce770d2`; READY Preview `dpl_JCHbvcZTrQhZ8qRniv8rb7vYmUE5`. BrowserOS read the rendered DOM at 390×844: DE badge scroll/client widths both 354px and two centered text lines; EN widths both 320px and one line; both documents measured 390px wide. Visually confirmed full badge text in the saved screenshots. No console capture or booking/payment. [DE before](evidence/de-home-badge-before-390-2026-12-16.jpg) · [DE after](evidence/de-home-badge-after-390-2026-12-16.jpg) · [EN after](evidence/en-home-badge-after-390-2026-12-16.jpg) · [Browser measurements](evidence/home-badge-mobile-after-2026-12-16.json).

### English homepage Zell tour label correction • browser retest pending

BrowserOS's latest QA homepage snapshot showed `Zell am See Tour (€450)` in the English footer, conflicting with `BOOKING_FLOW_GUIDE.md`, both pricing-config copies, both pricing markdown files and the German footer, which show €500. Changed only the English label in commit `7f4002d`; the independent local HTML-parser check passed for EN and DE labels, and Vercel reports READY Preview `dpl_5pt88PLJWGN3Nz4Lktan7YekhncQ`. BrowserOS was removed from the available tool set before the after-state check, so no browser pass or screenshot is claimed. Return to this Preview once BrowserOS is available and capture the footer text at mobile and desktop widths. No price calculation changed.

### Same pickup and destination safeguard • BrowserOS isolated Preview • 17 December 2026

At 1440×900 on READY Preview `29fc98a`, selected “Salzburg City Center / Old Town” for both pickup and destination, then pressed Continue twice. Step 1 remained active, the estimate showed `—`, and the page announced “We could not calculate a reliable route for these locations. Choose another suggestion or pin both locations again.” After clearing Resource Timing immediately before the second Continue attempt, no network request was made; the coordinates match the same-point guard in `website/public/locations.js` (`routeBetween` returns `null` within 0.0005°). The same state was reproduced at a 390×844 viewport; the error and sticky total `—` were visible, with no horizontal overflow. The invalid trip did not receive a fare. The wording is generic and could be clearer (“Pickup and destination must be different”), but the guard prevents a misleading price and is safe. BrowserOS run returned no script logs; native browser-console output was not captured. [Desktop screenshot](evidence/preview-owast19f5-same-location-route-error-desktop-1440-2026-12-17.jpg) · [mobile screenshot](evidence/preview-owast19f5-same-location-route-error-mobile-390-2026-12-17.jpg) · [network/DOM trace](evidence/preview-owast19f5-same-location-route-error-desktop-1440-2026-12-17.json). No booking or payment was submitted.

### Live Salzburg address suggestion and routing • BrowserOS isolated Preview • 17 December 2026

At 390×844, typed `Innsbrucker Bundesstraße 95, 5020 Salzburg`. BrowserOS showed one curated airport shortcut plus Photon address matches including the queried street, Airlink and Europcar; the `/api/locations/search` request returned HTTP 200 in 1,586 ms. Selecting the exact street result produced a 5.4 km, about-10-minute route to Salzburg City Center / Old Town; OSRM returned HTTP 200 in 847 ms. With the existing synthetic return/3-stop/cash draft, the independently calculated price is (2×€45 + 3×€20) × 0.95 × 0.95 = €135.375, rounded half-up to €135.38. The Step 1 estimate and sticky total both showed €135.38. The live suggestion list and selected-route estimate are [pictured here](evidence/preview-owast19f5-address-suggestions-mobile-390-2026-12-17.jpg) and [here](evidence/preview-owast19f5-address-route-mobile-390-2026-12-17.jpg); [sanitized DOM/network trace](evidence/preview-owast19f5-address-route-mobile-390-2026-12-17.json). No booking or payment was submitted.

On the same 390×844 Preview, typed nonsense pickup `zzqvxx not a real address 0000`. The search proxy returned HTTP 200 in 1,370 ms but exposed no suggestions. Pressing Continue stayed on Step 1 and showed “Choose a pickup suggestion or pin the pickup on the map so we can locate it.” Both estimate and sticky total stayed `—`; no wrong fare or route was accepted. [Screenshot](evidence/preview-owast19f5-nonsense-address-mobile-390-2026-12-17.jpg) · [DOM/network trace](evidence/preview-owast19f5-nonsense-address-mobile-390-2026-12-17.json). No booking/payment was submitted. BrowserOS run emitted no script logs; native browser-console events were not captured.

### AI Hallstatt transfer quote • BrowserOS isolated Preview • 17 December 2026

At 1676×1029, asked the chat for a Salzburg Airport → Hallstatt transfer for four passengers and the V-Class card/cash price. The deployed `/api/chat` returned HTTP 200 in 1,582 ms. The visible reply used a routed 82.1 km distance and quoted V-Class €229.88 card / €218.39 cash, Vito €213.46 / €202.79, and Renault €205.25 / €194.99. Independent multiplication and 5% cash rounding match all three; the answer offered only vehicles that fit four passengers. It linked to the booking form and did not create a booking. [Chat screenshot](evidence/preview-owast19f5-ai-hallstatt-quote-desktop-1676x1029-2026-12-17.jpg) · [sanitized request/result evidence](evidence/preview-owast19f5-ai-hallstatt-quote-desktop-1676x1029-2026-12-17.json). Native browser-console events were not captured. This does not test a native model outage, ambiguous route, DE/HI/UR quality, or conversational booking completion.

On latest READY Preview `5b91d2c` (deployment `dpl_DBF99mjxeqi5CCYJbrkxg8worgFK`), the natural German query “... von Salzburg Airport nach Hallstatt für 4 Personen ...” now returns the same routed quote in German; `/api/chat` HTTP 200, 2,163 ms. The English flow also returned that route and matching totals on this revision. One first English request returned an explicit route-unavailable fallback; a later retry with different phrasing succeeded, while same-page Photon search and direct OSRM recheck returned HTTP 200. The initial provider failure’s cause is unknown. No bad fare was shown and the fallback linked to the booking form. [German screenshot and trace](evidence/preview-5b91d2c-ai-hallstatt-quote-de-desktop-1676x1029-2026-12-17.json) · [English screenshot and trace](evidence/preview-5b91d2c-ai-hallstatt-quote-en-desktop-1676x1029-2026-12-17.json). Window error/unhandled-rejection listeners captured no events; native console events were not captured. No booking/payment.

A fresh English tab repeated the exact query that had initially fallen back. It returned the 82.1 km card/cash fare set with `/api/chat` HTTP 200 in 1,733 ms. This confirms the fallback was not a deterministic phrase parsing failure on the new revision, but its original upstream cause remains unknown. [Exact-query screenshot](evidence/preview-5b91d2c-ai-hallstatt-quote-en-exact-desktop-1676x1029-2026-12-17.jpg) · [observation](evidence/preview-5b91d2c-ai-hallstatt-quote-en-exact-2026-12-17.json).

### AI Sprinter capacity quote • BrowserOS before/after • 17 December 2026

**Mobile booking handoff follow-up.** On READY Preview `fc76e8f`, BrowserOS reported a 390×844 viewport. The chat told a 13-person party to choose a vehicle in the booking form, then linked to `/booking.html?pax=13`. Following the link loaded Step 1 with HTTP 200 and retained a four-person draft displaying €218.12, without warning that the requested group size was dropped. BrowserOS reported no console errors or warnings on the booking page. [Chat](evidence/preview-fc76e8f-ai-capacity-mobile-390.jpg) · [Booking handoff](evidence/preview-fc76e8f-ai-handoff-draft-390.jpg).

**Shared link refresh.** On the same Preview at 390×844 in German, opening the airport-to-city E-Class link with `pax=2` prefilled two passengers. Using the visible increase control changed the count to three. BrowserOS reloaded and the URL reapplied two passengers. The workspace fix uses the current history entry to distinguish a fresh prefill from a refresh with an existing draft. The existing payment query and the shared link stay intact. BrowserOS exercised the updated parameter selection with real History API state. A fresh link and a refresh without a saved draft returned the original count, while a marked history entry with a draft suppressed the original count. The suite passed 23/23. Full refresh and Back/Forward on a build containing the change remain open.

The workspace fix routes groups above 12 to a localized call action in both chat surfaces. The server returns before calling routing or Groq. The isolated guard suite passed 21/21, including EN and DE oversized groups, no fare, and no upstream calls. BrowserOS ran the changed homepage and booking render functions with the contact response in an isolated DOM. All four combinations produced exactly one link to `tel:+436601640064` with the expected EN/DE label. No call was opened. The full chat journey still needs BrowserOS verification on a build containing the change.

On Preview `5b91d2c`, a fresh 12-passenger Airport → Hallstatt question returned “I could not calculate a suitable vehicle” (HTTP 200), with no fare. The parser capped quote eligibility at eight passengers and omitted Sprinter. After commit `fc76e8f`, the same 12-passenger question returned the owner-approved Sprinter only at 82.1 km: €287.35 card / €272.98 cash; independent calculation matches. The German 12-passenger version returned the same prices with localized payment labels and vehicle copy. A four-passenger EN query listed V-Class, Vito, Renault, and Sprinter with independently matching fares; E-Class was correctly excluded at its 3-passenger limit. A 13-passenger query returned a clear no-capacity form fallback with no fare. BrowserOS observed `/api/chat` HTTP 200 for all after states; no window error/unhandled-rejection events were captured. Native browser console was not captured. [Before screenshot and after traces](evidence/preview-fc76e8f-ai-sprinter-capacity-desktop-2026-12-17.json), [EN 12-seat quote](evidence/preview-fc76e8f-ai-hallstatt-12p-sprinter-quote-desktop-1676x1029-2026-12-17.jpg), [DE 12-seat quote](evidence/preview-fc76e8f-ai-hallstatt-12p-sprinter-quote-de-desktop-1676x1029-2026-12-17.jpg), [four-passenger fleet quote](evidence/preview-fc76e8f-ai-hallstatt-4p-fleet-quote-desktop-1676x1029-2026-12-17.jpg), [13-seat fallback](evidence/preview-fc76e8f-ai-hallstatt-13p-capacity-fallback-desktop-1676x1029-2026-12-17.jpg). No booking/payment.

### Airport → Old Town city fare • BrowserOS isolated Preview • 17 December 2026

At native BrowserOS 390×844, advanced the synthetic airport trip to Step 3 with Sprinter selected and cash payment. The review showed 5.3 km, €45.00 base fare, €2.25 cash discount, and €42.75 total; the sticky estimate also showed €42.75. Independent calculation: €45 × 0.95 = €42.75. This confirms the city fare and cash discount in this one selected-vehicle case. [Step 2 vehicle-card screenshot](evidence/preview-owast19f5-city-fare-vehicle-cards-sprinter-mobile-390-2026-12-17.jpg) · [Step 3 screenshot](evidence/preview-owast19f5-airport-oldtown-sprinter-cash-review-mobile-390-2026-12-17.jpg) · [DOM observation](evidence/preview-owast19f5-airport-oldtown-sprinter-cash-review-mobile-390-2026-12-17.json). Synthetic test draft only; no booking or payment was submitted. Native console events were not captured.

### German mobile map pin and keyboard dismissal

On isolated Preview `fc76e8f`, BrowserOS at 390×844 moved the pickup pin from Salzburg Airport to Plainstraße 65. The chosen coordinates were 47.81645, 13.04026. The same-origin reverse search returned HTTP 200 in 1,172 ms and the pickup field displayed the street address. While the new route was pending, the sticky estimate showed “—”. OSRM then returned HTTP 200 in 180 ms and the route changed from 5.3 km to 2.5 km. The fare remained €105.00, matching the €45 city fare plus three €20 stops by card. BrowserOS reported no console errors or warnings. [Moved pin](evidence/preview-fc76e8f-de-map-pin-moved-390.jpg) · [Resolved pickup](evidence/preview-fc76e8f-de-map-pin-resolved-390.jpg).

The same Preview kept focus on the opener and left the map open on Escape. The workspace changes make the map a named modal dialog with an accessible geolocation button. BrowserOS loaded the changed script in the isolated tab. The dialog covered the available viewport, focused Close, handled Escape and restored focus to the opener. With a delayed reverse lookup fixture, Escape closed the dialog and the late result did not change the pickup. [Updated dialog](evidence/preview-fc76e8f-de-map-pin-dialog-390.jpg). The full deployed keyboard retest and ongoing public provider reliability remain open.

### English mobile map pin fallback • READY Preview `fc76e8f` • 17 December 2026

At 390×844, BrowserOS opened the pickup map, moved the pin, and selected “Use This Location.” The first `/api/locations/reverse` lookup did not return a readable address within the interaction; the field kept `47.7957, 13.4143` and the page warned that the coordinates would be used for routing. OSRM completed the 50.4 km route to Lahnstraße, Hallstatt, and the visible estimate updated to €134.06. BrowserOS then repeated the same reverse lookup: HTTP 200 returned one Photon feature, and the map selection populated “Kienberg, 5340 Sankt Gilgen, Salzburg, Austria”; route and estimate remained ready. BrowserOS reported no console errors or warnings. This shows a recovered transient failure, not reliable provider behavior across all lookups. [Fallback screenshot](evidence/preview-fc76e8f-map-pin-mobile-390-2026-12-17.jpg) · [BrowserOS trace](evidence/preview-fc76e8f-location-flow-desktop-2026-12-17.json). No booking or payment was submitted.

### Map library failure and retry

On isolated QA Preview `fc76e8f` at 390×844, a BrowserOS fixture simulated a script load failure before Leaflet initialized. Opening the map twice displayed the German fallback twice but attempted to load the script only once. The rejected promise stayed cached.

The workspace loader now waits for both map assets, has an eight-second timeout, and clears failed assets so the next click can retry. BrowserOS loaded the updated script in the same Preview tab. On the injected first failure, the German fallback appeared and the failed stylesheet was removed. A second attempt loaded Leaflet and opened the map with its stylesheet in place. Resource Timing exposed status 0 for the cross-origin script, so the successful retry is evidenced by the initialized library, loaded stylesheet and open dialog. The timeout fixture also confirmed concurrent callers share one load and can retry after timeout. All 24 launch guards passed. [Recovered map](evidence/preview-fc76e8f-de-map-recovered-after-load-failure-390.jpg). This still needs a deployed retest.

### Full workspace booking regression through BrowserOS

The current worktree ran in a temporary loopback-only Express fixture. It used separate temporary storage, blank provider credentials, disabled notifications, and a server-level read-only boundary. BrowserOS tested the normally loaded assets.

- **DE, 390×844.** A shared airport return link prefilled two passengers. Changing to three, then refreshing, kept three and retained the synthetic flight in the airport field. Browser Back returned to Step 2 and Forward returned to Step 3, each with three passengers. A Step 3 reload reopened Step 1 with the correct €135.38 cash estimate. Fresh navigation made one OSRM request (200, 458 ms); the refresh made one (200, 139 ms). Normal UI swapping to City Center pickup removed the flight from review. Card mode displayed €142.50. Escape closed the map dialog and restored focus to its opener. BrowserOS reported no console errors or warnings. [Airport review](evidence/local-workspace-de-airport-review-390.jpg) · [City review](evidence/local-workspace-de-city-card-review-390.jpg) · [Map dialog](evidence/local-workspace-de-map-dialog-390.jpg).
- **EN, 1440×900.** The newly hidden V-Class fare for a 12-person Airport → Hallstatt trip initially prevented access to Step 2. Moved the price check to review, after capacity validation. BrowserOS reloaded the changed workspace page and reached Step 2, where only Sprinter showed a fare. Continuing with V-Class stayed on Step 2 with a capacity error. Selecting Sprinter reached Step 3 and both totals matched 82 × €3.50 = €287.00 by card. BrowserOS reported no console errors or warnings. [Sprinter review](evidence/local-workspace-en-sprinter-card-1440.jpg).
- **Payment boundary.** A read-only BrowserOS request to `/api/stripe/config` returned HTTP 200, `configured:false`, `mode:unconfigured`. Automatic approval review rejected the final Pay click because it could initiate payment or create a booking. No final click was dispatched and no booking or checkout request was captured. The card-to-cash fallback is unverified in this workspace journey.

All 23 launch guard tests passed after the navigation correction. The loopback fixture was stopped. These local browser results do not establish that the deployed Preview contains the changes.

### Homepage passenger handoff and luggage defaults

BrowserOS at 390×844 on isolated Preview `fc76e8f` verified that four guests with an E-Class were shown the German three-person limit and no price. Seven guests with a Vito opened `/de/booking.html`; the query and form both retained seven guests and Vito. The standalone fleet shortcut contains a vehicle selection without a fixed passenger count in the current source.

On a fresh read-only local fixture at 390×844, the German homepage passed one passenger and E-Class into booking. Booking then assigned four large bags and two cabin bags, even though the homepage had no luggage control, and withheld the fare because the invented bags exceeded E-Class capacity. The workspace now starts a new draft with one passenger and zero bags. BrowserOS reset only the synthetic fixture draft and reloaded the same booking link. The form showed 1/0/0, retained E-Class, and quoted €42.75 cash. Adding one large bag and refreshing retained the chosen bag and passenger counts. Review showed E-Class and €42.75 in both totals. Console had no errors or warnings. All 23 guard tests passed. [Before](evidence/local-workspace-de-eclass-handoff-before-390.jpg) · [Local review](evidence/local-workspace-de-eclass-handoff-review-390.jpg).

### Card availability before final submission

The workspace review now checks the existing Stripe configuration endpoint when Step 3 opens. It disables card selection while checking or when the service is unavailable, provides a localized retry, and falls back to cash when a restored draft had card selected. The server configuration is checked again before card submission.

BrowserOS used a read-only loopback build with no Stripe credentials. For the three-hour City Tour, German 390×844 and English 1440×900 both showed a disabled card option, the localized retry message and the expected €199.50 cash review after `GET /api/stripe/config` returned HTTP 200 and unconfigured. A German retry with a browser fixture reporting configured test mode enabled the card option and the card review and sticky summary matched €210.00. Reloading with the saved card choice restored it in Step 1, then Step 3 checked the real unconfigured response and switched back to €199.50 cash. BrowserOS reported no console errors or warnings. No booking or checkout request was observed. [Unconfigured review](evidence/local-workspace-de-stripe-unconfigured-390.jpg) · [Configured fixture review](evidence/local-workspace-de-stripe-configured-fixture-390.jpg).

The launch guards passed 23/23. The loopback fixture was stopped. These checks cover the availability UI and the fallback on a current workspace build. Deployed verification and the sandbox payment matrix remain separate release gates.

### Legal links and payment copy on the mobile Preview

BrowserOS checked EN and DE on isolated QA Preview `fc76e8f` at 390×844. Both footers pointed to `tel:+436601640064`, `https://wa.me/436601640064`, and `mailto:info@petranstaxisalzburg.com`. Neither included an imprint, privacy, or terms link. Both FAQs asked about paying the driver by card on arrival, then described online Stripe card payment or cash to the driver. The English hero still says “Exclusively Mercedes-Benz Fleet” despite a Renault option, and both locales still advertise 24/7 driver contact. Fleet wording and hours remain owner decisions. [EN payment FAQ](evidence/preview-fc76e8f-en-payment-faq-390.jpg) · [DE payment FAQ](evidence/preview-fc76e8f-de-payment-faq-390.jpg) · [Owner review draft](LEGAL-DRAFTS.md).

BrowserOS same-origin GETs to `/`, `/de/`, both booking pages, `/robots.txt` and `/sitemap.xml` returned HTTP 200 with `X-Robots-Tag: noindex`. Both homepages made requests to Iconify, Google AJAX, Vercel Live and public OSRM during the browser visit. This records the observed Preview hosts only. No production or content approval is inferred.

### Current release surface comparison

BrowserOS checked three hosts at 390×844. On the public Vercel alias, typing `Ignaz Harrer Straße 45, Salzburg` produced no suggestions or address-search request and kept €42.75. The console recorded `KNOWN_PLACES is not defined` at `/locations.js:833` plus the Tailwind CDN warning. On isolated Preview `fc76e8f`, the same input suppressed the fare, returned the exact suggestion via HTTP 200 (1,144 ms), and showed no console errors or warnings. Selecting the address routed 2.6 km to Old Town and showed €45.00 by card for Vito with zero stops. Both hosts returned HTTP 200 and `configured:true, mode:test` from the read-only Stripe configuration endpoint. No submission occurred.

The custom domain returned HTTPS 200 and showed “Coming Soon” with zero links to booking. [Public alias](evidence/mobile-release-check-public-alias-stale-fare-390.jpg) · [Isolated QA Preview](evidence/mobile-release-check-isolated-preview-suggestions-390.jpg) · [Custom domain](evidence/mobile-release-check-custom-domain-coming-soon-390.jpg).

### German mobile same-day pickup, return validation and flight details

On Preview `fc76e8f`, BrowserOS at 390×844 used a synthetic Salzburg Airport → City Center return trip. Pickup was 15:14 Vienna time, about 30 minutes ahead when entered. Return at 15:04 stayed on Step 1 and displayed “Die Rückfahrt muss nach der Abholung liegen.” Changing return to 16:44 reached Step 2 at €85.50 by card, matching two €45 fares less 5%. OSRM returned HTTP 200 and BrowserOS captured no console errors or warnings. [Invalid return](evidence/preview-fc76e8f-de-invalid-return-390.jpg) · [Corrected trip](evidence/preview-fc76e8f-de-near-pickup-390.jpg).

Using the swap control made City Center the pickup and Airport the destination. The review still showed the synthetic pickup flight OS123. The workspace now displays flight fields and the related waiting copy only for airport pickups, uses the same pickup rule as server validation, and omits flight data from the submitted trip for other pickups. BrowserOS exercised the changed summary logic on the Preview DOM. The city pickup hid and cleared the review flight, an airport pickup still displayed OS123, and the estimate stayed €85.50. All 23 guard tests passed. [Before](evidence/preview-fc76e8f-de-stale-flight-390.jpg) · [Isolated browser check](evidence/preview-fc76e8f-de-isolated-flight-fix-390.jpg). A fresh end-to-end retest on a build containing the change remains open. No booking or payment was submitted.

### Concierge quote handoff into the booking form

On isolated Preview `fc76e8f`, the German 390×844 chat quoted a Salzburg Airport → Hallstatt transfer for four, with V-Class at €229.88 card or €218.39 cash. The booking link carried only `pax=4`. The form ultimately retained Salzburg City Center / Old Town from the earlier draft. [Before](evidence/chat-transfer-preview-de-chat-before-390.jpg).

The workspace chat response now includes the routed pickup and destination, passenger count, and one fitting vehicle. The review button passes them through the current tab, and booking consumes the data once. The URL carries only a random handoff ID. The booking form recalculates the route independently and still requires the normal review. No payment or booking is initiated by the handoff.

BrowserOS exercised the complete handoff on a restricted loopback build. German 390×844 replaced a saved City Center return with three stops by the newly quoted one-way Hallstatt transfer, four guests, and V-Class. The actual chat request returned HTTP 200 (1,265 ms). OSRM returned HTTP 200 in the booking form, which showed 82.1 km and €218.39 cash both before and after a reload. English 1440×900 carried a 12-person quote into booking with Sprinter and €272.98 cash. Both browser console checks were clear. All 24 launch guards passed. No booking, payment, or notification was attempted. The loopback fixture was stopped. [German quote](evidence/chat-transfer-local-de-quote-390.jpg) · [German handoff](evidence/chat-transfer-local-de-handoff-390.jpg) · [English handoff](evidence/chat-transfer-local-en-handoff-1440.jpg). Deployed handoff verification and quote-to-reservation confirmation in chat remain open.

### Concierge return trip with three stops at 390×844

On isolated Preview `fc76e8f`, BrowserOS asked in German for an Airport → Hallstatt round trip with three stops for four passengers, choosing V-Class. The HTTP 200 chat reply quoted a one-way V-Class fare of €229.88 card / €218.39 cash and omitted stops. [Preview before](evidence/de-chat-return-three-stops-before-390.jpg).

In the restricted local workspace build, the same request returned HTTP 200 and identified the round trip and three stops. It quoted €493.77 card and €469.08 cash at 82.1 km each way. The independent calculation is (82.1 × €2.80 × 2 + €20 × 3) × 0.95 = €493.772, rounded to €493.77, then €493.77 × 0.95 = €469.0815, rounded to €469.08. The normal chat handoff loaded RETURN, three stops, four passengers and V-Class. OSRM returned HTTP 200. The cash review and sticky total both showed €469.08, with a single €60 stop fee. After enabling the card control with a simulated test configuration, both totals showed €493.77. No final Pay or Confirm control was clicked. [Workspace quote](evidence/de-chat-return-three-stops-workspace-quote-390.jpg) · [Cash review](evidence/de-chat-return-three-stops-workspace-cash-review-390.jpg) · [Card review](evidence/de-chat-return-three-stops-workspace-card-review-390.jpg).

The 24 launch guards passed, including a round-trip follow-up that preserves the earlier route and rejects six stops for online quoting before contacting routing. The loopback fixture was stopped. The deployed round-trip handoff remains open.

### Bilingual navigation and removed route-rate section

On isolated Preview `fc76e8f`, BrowserOS fetched all 26 unique EN/DE documents linked from the two homepages. The second pass checked 296 distinct source, target path and fragment combinations across those pages, reaching 30 target documents. Eight links used a missing `#routes` fragment: both homepages and the Munich Airport, Vienna and Prague destination pages in each language. The targets returned HTTP 200, but the English desktop navigation click left the page at scroll offset zero because the target did not exist. [Preview before](evidence/nav-preview-dead-anchor-1440.jpg).

The workspace gives the existing fare calculator the `#routes` target and directs destination-page links to `#destinations`. A repeat BrowserOS crawl of the workspace returned zero failures for the same 296 source/path/fragment checks. Native 1440×900 clicks found one calculator target on each homepage and opened the German destination list from Vienna. Uninitialized homepage HTML now shows a dash for the fare. The visible default route calculated €45.00 after it resolved. [Calculator link](evidence/nav-workspace-routes-1440.jpg) · [Vienna to destination list](evidence/nav-workspace-german-destinations-1440.jpg).

The check covered static paths and fragments, plus the named clicks. Query-dependent booking and checkout actions need their own flow evidence. External contact links were not opened. The read-only fixture was stopped and the deployed retest remains open.

### Mobile booking startup layout at 390×844

On isolated Preview `fc76e8f`, BrowserOS received HTTP 200 for the German homepage and booking page. The homepage sample measured 1.37 s LCP and 1.77 s load. Booking measured 0.92 s LCP and 1.79 s load. The largest booking layout shift session measured 0.186; a later shift of 0.139 moved the stepper up by 152 CSS pixels. Browser Resource Timing reported HTTP 200 for `booking.js`, 811 ms duration and a 117,042-byte decoded body. BrowserOS rejected both CPU and network throttling commands, and the browser cache was left in its existing state, so these samples do not represent a cold mobile load. [Preview screenshot](evidence/layout-preview-de-booking-390.jpg).

In the read-only local Express fixture, displaying and removing the startup notice moved the stepper 154 CSS pixels in German and 130 in English. Moving the notice inside the stepper and taking it out of normal layout reduced the measured movement to zero in both languages. The notice remained visible when restored for the measurement. Normal initialization still removed it and unlocked Continue; both pages and `booking.js` returned HTTP 200. A separate 0.166 shift still appeared in the English navigation sample. The broader layout and throttled performance check remain open. Browser console was not captured. [Workspace screenshot](evidence/layout-workspace-en-booking-390.jpg) · [Browser measurements and affected elements](evidence/mobile-booking-layout-390.json).

`node --test website/tests/launch-guards.test.js` passed 25/25 after the booking startup and draft updates. Preview still serves the before version.

BrowserOS reported a 390×844 viewport. The JPEGs capture the 382×844 content area inside the vertical scrollbar.

### Contact field validation and focus

On local Express before the fix, BrowserOS at 390×844 exercised three German City Tour review errors: an empty name, malformed email and malformed mobile number. Each displayed the localized error below the contact form and left focus on the submit button. After the fix, each message appeared beside its input, supplied the accessible description and moved focus to that input. Correcting one field cleared its error before the next check. The same sequence passed in English at 1440×900. [German before](evidence/contact-validation-local-de-before-390.jpg) · [German after](evidence/contact-validation-local-de-after-390.jpg) · [English desktop after](evidence/contact-validation-local-en-after-1440.jpg).

On German mobile, BrowserOS inserted synthetic text containing Ü, ampersands and angle brackets. The name and notes stopped at 120 and 500 characters, and the notes counter displayed “0 Zeichen übrig”. With a synthetic international number and an incomplete business invoice, validation advanced past the contact fields and displayed the localized invoice error. No booking or checkout request appeared in Resource Timing. The read-only fixture also rejected non-GET/HEAD requests before Express app routing. BrowserOS run logs were empty and no DevTools console transcript was captured. This checks browser validation and focus on the workspace. Preview and assistive technology verification remain open.

### READY QA Preview `292d34a` mobile flow • 17 December 2026

After the authorized QA branch push, Vercel showed commit `292d34a` READY. BrowserOS at 390×844 entered the real Ignaz-Harrer-Straße address; Photon returned two suggestions over HTTP 200, and OSRM returned HTTP 200 for the 85.8 km route to Hallstatt Lahn Terminal. Step 2 rendered all five vehicles with cash totals; Step 3 showed the synthetic Test User contact details, a €228.23 review amount, free cancellation wording and the same €228.23 sticky total. Independent calculation: 85.8 × €2.80 = €240.24, less 5% cash = €228.228, rounded to €228.23. Same-origin `/api/quote` returned HTTP 200 and €228.23; `/api/stripe/config` returned HTTP 200, `configured=true`, `mode=test`. BrowserOS console reported no errors or warnings. The final Confirm Booking control was not clicked; no booking, payment or notification was sent. [Review screenshot](evidence/preview-292d34a-booking-review-mobile-390-2026-12-17.jpg) · [trace](evidence/preview-292d34a-booking-flow-mobile-390-2026-12-17.json). This is English mobile only; desktop and German parity on this exact commit remain unverified. The deployment dashboard lists two build warnings; text not yet inspected.

### Two-tab booking draft isolation

BrowserOS on the read-only local Express fixture reproduced a shared-draft collision. A German 4-hour City Tour showed €266. After an English tab saved an 8-hour tour, refreshing the German tab restored 8 hours and €532. The fixed workspace writes trip state to localStorage but prefers each tab's sessionStorage on reload. The same two tabs then restored 4h/€266 and 8h/€532 respectively, even while localStorage contained the latest 8-hour draft. Flight number remained in the tab draft and was absent from shared localStorage; customer name/email were absent from both trip drafts. No Stripe resource request occurred. [Before](evidence/draft-two-tabs-local-before-390.jpg) · [After](evidence/draft-two-tabs-local-after-390.jpg) · [Browser observation](evidence/draft-two-tabs-local.json). The BrowserOS tabs carried synthetic existing draft values during this read-only fixture check. Deployment verification and tab closure/reopen persistence remain separate checks.

### Current QA Preview: failed/abandoned 3DS does not explain recovery • 17 December 2026

On READY isolated Preview commit `292d34a`, BrowserOS opened Stripe Checkout for a synthetic Airport → Hallstatt V-Class booking (82 km; €229.60). Test card `4000 0025 0000 3155` reached Stripe's 3DS challenge; clicking the challenge's FAIL control returned to the hosted Checkout card form without completing payment. Returning via Stripe's Back link brought the user to PETRANS Step 3. The authenticated `/api/stripe/session-status` response was HTTP 200 with session `open`, booking `PENDING_ONLINE_PAYMENT`, and owner confirmation `PENDING_OWNER_CONFIRMATION`. `/api/stripe/payment-intent-status` returned HTTP 404 and no PaymentIntent ID. **The booking was not paid.** The screenshot and direct DOM check confirmed the visible alert: “Payment was not completed. Retry secure Stripe Checkout or switch to Cash to Driver (−5%).” The selected card method and Pay Online button remain available for retry; cash remains selectable. This failed-challenge recovery path passes. The initial accessibility snapshot omitted the alert, so visual/DOM inspection resolved that misleading signal.

Screenshots: [Stripe Checkout after failed challenge](evidence/preview-292d34a-stripe-3ds-fail-checkout-desktop-1440-2026-12-17.jpg) · [PETRANS Step 3 after returning](evidence/preview-292d34a-stripe-3ds-fail-return-desktop-1440-2026-12-17.jpg). Browser observation: [sanitized state record](evidence/preview-292d34a-stripe-3ds-failure-2026-12-17.json). Captures reflect actual BrowserOS window dimensions (1920×1080 and 1912×1080), despite the historical filename label. This is a desktop-only failure-path check; no final booking submit or notification was performed.

### Public project alias still serves broken location bundle • BrowserOS • 17 December 2026

BrowserOS retested the public project alias on desktop. Typing `Getreidegasse 1, Salzburg` changed the pickup input, but suggestions did not appear and the trip summary stayed at Salzburg Airport → Hallstatt, 5.5 km / €42.75. The served `/locations.js` asset returned HTTP 200 (32,386 bytes) but `window.PETRANS_LOCATIONS` remained undefined. Fetching and executing that exact served bundle in the page reproduced `ReferenceError: KNOWN_PLACES is not defined` at its export (source line 833). No `/api/locations/search` request occurred after typing. This can leave a stale route and fare visible, so the public alias is a launch blocker.

On isolated Preview commit `292d34a`, BrowserOS at 390×844 entered `Mozartplatz 1, Salzburg`; the location API initialized and five German suggestions appeared. `/api/locations/search` returned HTTP 200 (755 ms and 1,679 ms). [Public alias stale route/fare](evidence/public-preview-address-stale-fare-2026-12-17.jpg) · [QA mobile suggestions](evidence/qa-preview-de-address-suggestions-2026-12-17.jpg) · [Sanitized BrowserOS observations](evidence/public-preview-address-search-2026-12-17.json).

This shows the code fix works on the isolated Preview and that the project alias still serves an older deployment. I left the project alias untouched because only isolated Preview deployment/push was authorized; the owner must approve production-alias promotion or provide an updated public-preview target. No booking/payment was submitted.
