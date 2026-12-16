# Calculator evidence

## Native desktop tour regression • QA b0ff3f5 • 16 December 2026

BrowserOS CDP device metrics were set to **1440×900**, mobile false, and `innerWidth`/`innerHeight` readback confirmed those dimensions. These are native viewport checks, not resized screenshots or iframe emulation. The existing synthetic City Tour draft used Old Town pickup, 23 December 10:00, V-Class and four passengers. No booking/payment was submitted during this regression.

| Case | Independent expectation | Browser observation | Evidence / limit |
|---|---:|---:|---|
| EN City Tour 4h, card | 70 × 4 = €280.00 | All five visible vehicle cards €280.00; visible review and desktop summary €280.00 | [Cards](evidence/calc-city-tour-4h-desktop-b0f.jpg), [review](evidence/calc-city-tour-4h-review-desktop-b0f.jpg). Sprinter remains unapproved. |
| EN City Tour 4h, cash | 280 × 0.95 = €266.00 | Review and both sticky DOM totals €266.00 | Direct BrowserOS observation; transition screenshot is step 1, not a cash-review screenshot. |
| EN City Tour 8h, card | 70 × 8 = €560.00 | Five cards, visible review and summary €560.00 | [Cards](evidence/calc-city-tour-8h-cards-desktop-b0f.jpg), [review](evidence/calc-city-tour-8h-review-desktop-b0f.jpg). |
| EN City Tour 8h, cash | 560 × 0.95 = €532.00 | Visible review/summary €532.00; five hidden vehicle-price DOM fields €532.00 | [Cash review](evidence/calc-city-tour-8h-cash-desktop-b0f.jpg). Hidden card readings do not certify a visible cash-card screen. |
| EN City Tour 3h, card / cash | €210.00 / €199.50 | Visible review/summary match both amounts | [Card review](evidence/calc-city-tour-3h-review-desktop-b0f.jpg), [cash review](evidence/calc-city-tour-3h-cash-desktop-b0f.jpg). |
| DE City Tour 3h, card / cash | €210.00 / €199.50 | Visible review/summary €210,00 / €199,50 | [Card review](evidence/calc-city-tour-3h-review-de-desktop-b0f.jpg), [cash review](evidence/calc-city-tour-3h-cash-de-desktop-b0f.jpg). |

Reload of the EN card draft returned to step 1 by the existing initialization policy, retaining the date, pickup, 3h duration and €210 quote. Continuing through both steps restored the review at €210. Switching EN→DE likewise returned to step 1 and retained that quote. The DE route retained the English shortcut address “Salzburg City Center / Old Town”; language parity is therefore **not** certified. Browser console readbacks before and after the language switch contained zero errors/warnings. Resource Timing on the DE page showed no `/api/` requests during these client-side calculations; these checks prove neither server amounts nor charged totals. Mobile sticky fields were observed in the DOM but hidden at this desktop viewport. Full native desktop transfer/return/stop matrix, German 4h/8h, and desktop submission/payment remain open.

## Current deployed BrowserOS matrix • READY isolated Preview • commit 2b9448e

BrowserOS drove the actual Preview UI at 390×844 (English) and captured the screens linked below. No booking or payment was submitted. Arithmetic is independently calculated from the supplied rules and owner decisions: full per-km fare, 5% return discount over the whole two-leg fare, one €20 charge per selected stop across the booking before discounts, then 5% cash discount. See the [complete sanitized observations](evidence/preview-2b9448e-calculator-mobile-390.json).

| Preview case | Expected from source rules | BrowserOS actual | Result and evidence |
|---|---:|---:|---|
| Airport → Old Town, 5.3 km, cash; all five visible vehicle cards | €42.75 | Step 1 €42.75; all five cards €42.75 | Pass for displayed amounts. The fifth Sprinter is unapproved (B10). [Step 1](evidence/preview-2b9448e-city-airport-oldtown-cash-mobile-390.jpg) · [vehicle cards](evidence/preview-2b9448e-city-vehicles-mobile-390.jpg) |
| Airport → Old Town, V-Class, card / cash | €45.00 / €42.75 | €45.00 / €42.75 in Step 3 review and sticky total | Pass. [Card](evidence/preview-2b9448e-city-review-card-mobile-390.jpg) · [cash](evidence/preview-2b9448e-city-review-cash-mobile-390.jpg) |
| Airport → Hallstatt, 82 km, V-Class, card / cash | €229.60 / €218.12 | €229.60 / €218.12 in Step 3 | Pass. [Card](evidence/preview-2b9448e-hallstatt-vclass-card-review-mobile-390.jpg) · [cash](evidence/preview-2b9448e-hallstatt-vclass-cash-review-mobile-390.jpg) |
| Airport → Hallstatt, 82 km, Vito, card / cash | €213.20 / €202.54 | €213.20 / €202.54 in Step 3 | Pass. [Card](evidence/preview-2b9448e-hallstatt-vito-card-review-mobile-390.jpg) · [cash](evidence/preview-2b9448e-hallstatt-vito-cash-review-mobile-390.jpg) |
| Airport → Hallstatt, 82 km, E-Class, 2 passengers / 2 large bags / 2 cabin bags, card / cash | €205.00 / €194.75 | €205.00 / €194.75 in Step 3 | Pass. [Card](evidence/preview-2b9448e-hallstatt-eclass-card-review-mobile-390.jpg) · [cash](evidence/preview-2b9448e-hallstatt-eclass-cash-review-mobile-390.jpg) |
| Airport → Hallstatt, 82 km, Renault, card / cash | €205.00 / €194.75 | €205.00 / €194.75 in Step 3 | Pass. [Card](evidence/preview-2b9448e-hallstatt-renault-card-review-mobile-390.jpg) · [cash](evidence/preview-2b9448e-hallstatt-renault-cash-review-mobile-390.jpg) |
| Airport → Vienna, OSRM 302.9 km, V-Class, card / cash | €848.12 / €805.71 | €848.12 / €805.71 in Step 3 | Pass. [Route](evidence/preview-2b9448e-vienna-route-mobile-390.jpg) · [card](evidence/preview-2b9448e-vienna-vclass-card-review-mobile-390.jpg) · [cash](evidence/preview-2b9448e-vienna-vclass-cash-review-mobile-390.jpg) |
| Airport → Prague, OSRM 380 km, V-Class, card / cash | €1,064.00 / €1,010.80 | €1,064.00 / €1,010.80 in Step 3 | Pass. [Route](evidence/preview-2b9448e-prague-route-mobile-390.jpg) · [card](evidence/preview-2b9448e-prague-vclass-card-review-mobile-390.jpg) · [cash](evidence/preview-2b9448e-prague-vclass-cash-review-mobile-390.jpg) |
| E-Class at 4 passengers | Block or upgrade; max 3 | Selection remained blocked with a clear capacity message | Pass. [Mobile screen](evidence/preview-2b9448e-eclass-capacity-block-mobile-390.jpg) |
| Return Renault, 82 km each leg, no stops, card / cash | €389.50 / €370.03 | €389.50 Step 2; €370.03 Step 3 review | Pass. [Return cards](evidence/preview-2b9448e-hallstatt-return-card-vehicles-mobile-390.jpg) · [cash review](evidence/preview-2b9448e-hallstatt-renault-return-cash-review-mobile-390.jpg) |
| Same return, one / two / three stops, card | €408.50 / €427.50 / €446.50 | €408.50 / €427.50 / €446.50 | Pass; each stop is added once before the 5% return discount. [One](evidence/preview-2b9448e-hallstatt-return-one-stop-mobile-390.jpg) · [two](evidence/preview-2b9448e-hallstatt-return-two-stops-mobile-390.jpg) · [three](evidence/preview-2b9448e-hallstatt-return-three-stops-mobile-390.jpg) |
| Same return, 3 stops and cash | €424.18 | €424.18 Step 3 review and sticky total | Pass; return and cash discounts compose on the pre-discount fare plus €60 stops. [Review](evidence/preview-2b9448e-hallstatt-renault-return-3stops-cash-review-mobile-390.jpg) |
| Return date before pickup | Must block progression with corrective error | Stayed on Step 1; “Select a return after pickup.” | Pass. [Validation state](evidence/preview-2b9448e-return-before-pickup-validation-mobile-390.jpg) |
| City Tour, 3 h / 4 h / 8 h, cash (card base shown in selector) | €210 / €280 / €560 card; €199.50 / €266 / €532 cash | €199.50 / €266 / €532 | Pass. [3 h](evidence/preview-2b9448e-citytour-3h-cash-mobile-390.jpg) · [4 h](evidence/preview-2b9448e-citytour-4h-cash-mobile-390.jpg) · [8 h](evidence/preview-2b9448e-citytour-8h-cash-mobile-390.jpg) |
| Flat tours, cash | Each card base × 0.95 | Hallstatt €427.50; Sound of Music €427.50; Innsbruck/Swarovski €570; Kaprun/Zell €475; Eagles Nest €427.50; Grossglockner €522.50; Werfen €427.50; Zell am See €475; Bad Gastein €475; Swarovski Crystal Worlds €522.50; Innsbruck €570 | Pass for all 11 visible tour options, including Zell am See at its €500 card base. Individual screenshots: [Hallstatt](evidence/preview-2b9448e-tour-hallstatt-cash-mobile-390.jpg) · [Sound of Music](evidence/preview-2b9448e-tour-sound-of-music-cash-mobile-390.jpg) · [Innsbruck/Swarovski](evidence/preview-2b9448e-tour-innsbruck-swarovski-cash-mobile-390.jpg) · [Kaprun/Zell](evidence/preview-2b9448e-tour-kaprun-zell-am-see-cash-mobile-390.jpg) · [Eagles Nest](evidence/preview-2b9448e-tour-eagles-nest-cash-mobile-390.jpg) · [Grossglockner](evidence/preview-2b9448e-tour-grossglockner-cash-mobile-390.jpg) · [Werfen](evidence/preview-2b9448e-tour-werfen-ice-caves-cash-mobile-390.jpg) · [Zell am See](evidence/preview-2b9448e-tour-zell-am-see-cash-mobile-390.jpg) · [Bad Gastein](evidence/preview-2b9448e-tour-bad-gastein-cash-mobile-390.jpg) · [Swarovski Crystal Worlds](evidence/preview-2b9448e-tour-swarovski-crystal-worlds-cash-mobile-390.jpg) · [Innsbruck](evidence/preview-2b9448e-tour-innsbruck-cash-mobile-390.jpg) |

This pass does not cover desktop, the full German calculator matrix, long-route fares for vehicles other than V-Class, flat-tour Step 3 review, route-provider failure recovery on this exact revision, or all cent-boundary combinations. A German mobile draft/flow check on the same Preview is recorded separately below. The older local and historical screenshots do not prove current deployed behavior.

### German mobile draft/flow retest • QA Preview commit 2b9448e

BrowserOS exercised `/de/booking.html` at 390×844 using only the supplied synthetic contact values. Airport → Hallstatt used the UI route of 82 km: V-Class €229.60 base, €11.48 cash discount, and €218.12 final. After a refresh, the app returned to step 1, preserved the trip/date/flight fields and fare estimate, and rebuilt the quote. Continuing through step 2 restored the tab-scoped contact draft on step 3, where the German review showed the same 82 km calculation, €218.12 total and 24-hour cancellation wording. Browser back returned to step 2 and forward returned to step 3 with the review total and contact draft intact. No booking/payment was submitted. Reload starts at step 1 by design; automatic vehicle-selection restoration was not independently verified. [Step 3 review screenshot](evidence/preview-2b9448e-de-draft-restored-mobile-390.jpg) · [BrowserOS record](evidence/preview-2b9448e-de-draft-restored-mobile-390.json).

## Historical and local matrix

Historical browser matrix below predates the owner-approved full-round-trip discount and long-distance correction. See REPORT.md and guards-approved-pricing.txt for fixture-level checks; those code-only checks are not substitutes for the current BrowserOS results above.

Expected totals use decimal arithmetic from the user brief and BOOKING_FLOW_GUIDE.md lines 58–69, independent of both JavaScript calculators. Route length comes from the browser routing result except the specified 82 km benchmark for Hallstatt. A city flat rate is applied to the airport–Old Town test only. Values are EUR, half up to cents. The current return and stop interpretation is explicitly conditional.

Each row links to BrowserOS. A stage-1 or stage-2 DOM reading includes a hidden review value and is not a completed review. A stage-3 reading includes hidden vehicle prices. Summary checks compare the selected vehicle field with both sticky totals and the review DOM when all were recorded. The mobile or desktop viewport displays only its own sticky variant. Charges were checked separately on the three-hour tour only.

| Environment and case | Stage | Expected | Actual | Result | Browser evidence |
|---|---|---:|---:|---|---|
| Preview DE desktop · Airport → Hallstatt V-Class card | 3 | €229.60 | €45.00 | FAIL (review only) | [screen](evidence/preview-hallstatt-de-review.jpg) · [trace](evidence/preview-hallstatt-de-review.json) |
| Preview DE mobile · same route card | 3 | €229.60 | €45.00 | FAIL | [screen](evidence/preview-de-mobile-card-selected.jpg) · [trace](evidence/preview-de-mobile-card-selected.json) |
| Local · Airport → Old Town · four vehicle DOM prices, V-Class review · cash | 3 | €42.75 | €42.75 | Pass | [screen](evidence/local-city-cash-mobile.jpg) · [trace](evidence/local-city-cash-mobile.json) |
| Local · Airport → Old Town · four vehicle DOM prices, V-Class review · card | 3 | €45.00 | €45.00 | Pass | [screen](evidence/local-city-card-mobile.jpg) · [trace](evidence/local-city-card-mobile.json) |
| Latest Preview EN mobile · Airport → Old Town · all displayed vehicle cash cards; V-Class card review | 2 and 3 | €42.75 cash; €45.00 card | €42.75 on all five cards; €45.00 V-Class review | Pass for displayed cash fare and V-Class card fare; remaining card types not independently selected | [fleet cards](evidence/preview-b1bfca6-fleet-cards-mobile-390.webp) · [decline and cash receipt](evidence/preview-b1bfca6-stripe-9995-cash-mobile-390.json) |
| Latest Preview EN mobile · Photon Mirabellplatz → Hallstatt · V-Class card | 1 | 81.1 km; €227.08 | 81.1 km; €227.08 | Pass | [selected route](evidence/preview-b1bfca6-location-route-mobile-390.jpg) · [search, route and network evidence](evidence/preview-b1bfca6-location-flow-mobile-390.json) |
| Latest Preview EN mobile · map pin Basteigasse 7 → Hallstatt · V-Class card | 1 | 79.3 km; €222.04 | 79.3 km; €222.04 after async route completed | Pass; transient em dash before route completion | [pinned route](evidence/preview-b1bfca6-map-pin-route-mobile-390.jpg) · [search, route and network evidence](evidence/preview-b1bfca6-location-flow-mobile-390.json) |
| Latest Preview EN mobile · nonsense pickup | 1 | No route and no fare | “No exact match found”; estimate — | Pass | [screen](evidence/preview-b1bfca6-location-nonsense-mobile-390.jpg) · [search, route and network evidence](evidence/preview-b1bfca6-location-flow-mobile-390.json) |
| Local · Airport → Hallstatt 82 km · v-class · vehicles | 2 | €218.12 | €218.12 | Pass | [screen](evidence/local-qa-v-class-vehicles.jpg) · [trace](evidence/local-qa-v-class-vehicles.json) |
| Local · Airport → Hallstatt 82 km · v-class · cash | 3 | €218.12 | €218.12 | Pass | [screen](evidence/local-qa-v-class-cash.jpg) · [trace](evidence/local-qa-v-class-cash.json) |
| Local · Airport → Hallstatt 82 km · v-class · card | 3 | €229.60 | €229.60 | Pass | [screen](evidence/local-qa-v-class-card.jpg) · [trace](evidence/local-qa-v-class-card.json) |
| Local · Airport → Hallstatt 82 km · vito · vehicles | 2 | €202.54 | €202.54 | Pass | [screen](evidence/local-qa-vito-vehicles.jpg) · [trace](evidence/local-qa-vito-vehicles.json) |
| Local · Airport → Hallstatt 82 km · vito · cash | 3 | €202.54 | €202.54 | Pass | [screen](evidence/local-qa-vito-cash.jpg) · [trace](evidence/local-qa-vito-cash.json) |
| Local · Airport → Hallstatt 82 km · vito · card | 3 | €213.20 | €213.20 | Pass | [screen](evidence/local-qa-vito-card.jpg) · [trace](evidence/local-qa-vito-card.json) |
| Local · Airport → Hallstatt 82 km · e-class · vehicles | 2 | €194.75 | €194.75 | Pass | [screen](evidence/local-qa-e-class-vehicles.jpg) · [trace](evidence/local-qa-e-class-vehicles.json) |
| Local · Airport → Hallstatt 82 km · e-class · cash | 3 | €194.75 | €194.75 | Pass | [screen](evidence/local-qa-e-class-cash.jpg) · [trace](evidence/local-qa-e-class-cash.json) |
| Local · Airport → Hallstatt 82 km · e-class · card | 3 | €205.00 | €205.00 | Pass | [screen](evidence/local-qa-e-class-card.jpg) · [trace](evidence/local-qa-e-class-card.json) |
| Local · Airport → Hallstatt 82 km · renault · vehicles | 2 | €194.75 | €194.75 | Pass | [screen](evidence/local-qa-renault-vehicles.jpg) · [trace](evidence/local-qa-renault-vehicles.json) |
| Local · Airport → Hallstatt 82 km · renault · cash | 3 | €194.75 | €194.75 | Pass | [screen](evidence/local-qa-renault-cash.jpg) · [trace](evidence/local-qa-renault-cash.json) |
| Local · Airport → Hallstatt 82 km · renault · card | 3 | €205.00 | €205.00 | Pass | [screen](evidence/local-qa-renault-card.jpg) · [trace](evidence/local-qa-renault-card.json) |
| Local · Hallstatt V-Class plus 1 stop(s) card | 3 | €249.60 | €249.60 | Pass | [screen](evidence/local-qa-stop1-review.jpg) · [trace](evidence/local-qa-stop1-review.json) |
| Local · same stops cash | 1 | €237.12 | €237.12 | Pass | [screen](evidence/local-stop-1-mobile.jpg) · [trace](evidence/local-stop-1-mobile.json) |
| Local · Hallstatt V-Class plus 2 stop(s) card | 3 | €269.60 | €269.60 | Pass | [screen](evidence/local-qa-stop2-review.jpg) · [trace](evidence/local-qa-stop2-review.json) |
| Local · same stops cash | 1 | €256.12 | €256.12 | Pass | [screen](evidence/local-stop-2-mobile.jpg) · [trace](evidence/local-stop-2-mobile.json) |
| Local · Hallstatt V-Class plus 3 stop(s) card | 3 | €289.60 | €289.60 | Pass | [screen](evidence/local-qa-stop3-review.jpg) · [trace](evidence/local-qa-stop3-review.json) |
| Local · same stops cash | 1 | €275.12 | €275.12 | Pass | [screen](evidence/local-stop-3-mobile.jpg) · [trace](evidence/local-stop-3-mobile.json) |
| Local · three stops, child seat and ski gear, card | 3 | €289.60 | €289.60 | Pass | [screen](evidence/local-qa-extras.jpg) · [trace](evidence/local-qa-extras.json) |
| Local · return, 5% on return leg | 3 | €447.72 | €447.72 | Policy open | [screen](evidence/local-return-card-mobile.jpg) · [trace](evidence/local-return-card-mobile.json) |
| Local · return, then cash | 3 | €425.33 | €425.33 | Policy open | [screen](evidence/local-return-cash-mobile.jpg) · [trace](evidence/local-return-cash-mobile.json) |
| Local · return with three stops each leg, card | 2 | €564.72 | €564.72 | Policy open | [screen](evidence/local-qa-return-stops.jpg) · [trace](evidence/local-qa-return-stops.json) |
| Local · return with three stops each leg, cash | 3 | €536.48 | €536.48 | Policy open | [screen](evidence/local-qa-return-cash-review.jpg) · [trace](evidence/local-qa-return-cash-review.json) |
| Local · Vienna 302.9 km V-Class cash | 1 | €805.71 | €718.56 | FAIL | [screen](evidence/local-vienna-mobile.jpg) · [trace](evidence/local-vienna-mobile.json) |
| Local · Prague 380 km V-Class cash | 1 | €1010.80 | €879.70 | FAIL | [screen](evidence/local-prague-mobile.jpg) · [trace](evidence/local-prague-mobile.json) |
| Local DE · City Tour 3 h card | 3 | €210.00 | €210.00 | Pass | [screen](evidence/local-de-city3-card-review.jpg) · [trace](evidence/local-de-city3-card-review.json) |
| Local DE · City Tour 3 h cash | 3 | €199.50 | €199.50 | Pass | [screen](evidence/local-de-city3-cash-review.jpg) · [trace](evidence/local-de-city3-cash-review.json) |
| Local DE · City Tour 4 h card | 3 | €280.00 | €280.00 | Pass | [screen](evidence/local-de-city4-card-review.jpg) · [trace](evidence/local-de-city4-card-review.json) |
| Local DE · City Tour 4 h cash | 3 | €266.00 | €266.00 | Pass | [screen](evidence/local-de-city4-cash-review.jpg) · [trace](evidence/local-de-city4-cash-review.json) |
| Local DE · City Tour 8 h card | 3 | €560.00 | €560.00 | Pass | [screen](evidence/local-de-city8-card-review.jpg) · [trace](evidence/local-de-city8-card-review.json) |
| Local DE · City Tour 8 h cash | 3 | €532.00 | €532.00 | Pass | [screen](evidence/local-de-city8-cash-review.jpg) · [trace](evidence/local-de-city8-cash-review.json) |
| Local · hallstatt €450 flat, cash | 1 | €427.50 | €427.50 | Pass | [screen](evidence/local-tour-hallstatt-mobile.jpg) · [trace](evidence/local-tour-hallstatt-mobile.json) |
| Local · sound-of-music €450 flat, cash | 1 | €427.50 | €427.50 | Pass | [screen](evidence/local-tour-sound-of-music-mobile.jpg) · [trace](evidence/local-tour-sound-of-music-mobile.json) |
| Local · innsbruck-swarovski €600 flat, cash | 1 | €570.00 | €570.00 | Pass | [screen](evidence/local-tour-innsbruck-swarovski-mobile.jpg) · [trace](evidence/local-tour-innsbruck-swarovski-mobile.json) |
| Local · kaprun-zell-am-see €500 flat, cash | 1 | €475.00 | €475.00 | Pass | [screen](evidence/local-tour-kaprun-zell-am-see-mobile.jpg) · [trace](evidence/local-tour-kaprun-zell-am-see-mobile.json) |
| Local · eagles-nest €450 flat, cash | 1 | €427.50 | €427.50 | Pass | [screen](evidence/local-tour-eagles-nest-mobile.jpg) · [trace](evidence/local-tour-eagles-nest-mobile.json) |
| Local · grossglockner €550 flat, cash | 1 | €522.50 | €522.50 | Pass | [screen](evidence/local-tour-grossglockner-mobile.jpg) · [trace](evidence/local-tour-grossglockner-mobile.json) |
| Local · werfen-ice-caves €450 flat, cash | 1 | €427.50 | €427.50 | Pass | [screen](evidence/local-tour-werfen-ice-caves-mobile.jpg) · [trace](evidence/local-tour-werfen-ice-caves-mobile.json) |
| Local · zell-am-see €500 flat, cash | 1 | €475.00 | €427.50 | FAIL | [screen](evidence/local-tour-zell-am-see-mobile.jpg) · [trace](evidence/local-tour-zell-am-see-mobile.json) |
| Local · bad-gastein €500 flat, cash | 1 | €475.00 | €475.00 | Pass | [screen](evidence/local-tour-bad-gastein-mobile.jpg) · [trace](evidence/local-tour-bad-gastein-mobile.json) |
| Local · swarovski-crystal-worlds €550 flat, cash | 1 | €522.50 | €522.50 | Pass | [screen](evidence/local-tour-swarovski-crystal-worlds-mobile.jpg) · [trace](evidence/local-tour-swarovski-crystal-worlds-mobile.json) |
| Local · innsbruck €600 flat, cash | 1 | €570.00 | €570.00 | Pass | [screen](evidence/local-tour-innsbruck-mobile.jpg) · [trace](evidence/local-tour-innsbruck-mobile.json) |

## Approved discount interpretation and remaining calculator gaps

- The owner approved a 5% discount over the entire two-leg return fare. The 5% cash discount then applies to that discounted amount. BrowserOS observed Renault at €389.50 card and €370.03 cash for an 82 km return.
- The owner approved charging each selected €20 intermediate stop once per booking, before return and cash discounts. BrowserOS observed one, two and three stops at €408.50, €427.50 and €446.50 card; three stops plus cash rendered €424.18.
- Current implementation performs cent rounding with integer-cent arithmetic. The new browser cases verify the observed rounded amounts but do not exhaust half-cent/tie cases across all rates and return options. Add specific boundary regressions before treating every possible input as proven.
- The old marginal €2.20/km rate above 150 km and historical Zell €450 discrepancy were removed in the owner-approved pricing change. Current QA Preview BrowserOS selected `zell-am-see` and displayed €475 cash from the €500 card base. Vienna and Prague need a fresh deployed-browser route/price check.
## Negative cases, maps and draft checks

| Local case | Expected | Observed in BrowserOS | Evidence |
|---|---|---|---|
| local-de-retake-block | E-Class with four blocked | Step 2 · Für diese Personenzahl oder das Gepäck reicht der Platz nicht aus. Bitte wählen Sie ein größeres Fahrzeug oder ändern Sie Ihre Angaben. · €266.00 | [screen](evidence/local-de-retake-block.jpg) · [trace](evidence/local-de-retake-block.json) |
| local-past-date-mobile | Past date blocked | Step 1 · Pickup date cannot be in the past. · €218.12 | [screen](evidence/local-past-date-mobile.jpg) · [trace](evidence/local-past-date-mobile.json) |
| local-return-before-mobile | Earlier return blocked | Step 1 · Select a return after pickup. · €425.33 | [screen](evidence/local-return-before-mobile.jpg) · [trace](evidence/local-return-before-mobile.json) |
| local-blank-mobile | Blank name blocked | Step 3 · Please enter your full name (at least 2 characters). · €218.12 | [screen](evidence/local-blank-mobile.jpg) · [trace](evidence/local-blank-mobile.json) |
| local-bad-phone-mobile | Bad phone blocked | Step 3 · Please enter a valid mobile number (at least 7 digits). · €218.12 | [screen](evidence/local-bad-phone-mobile.jpg) · [trace](evidence/local-bad-phone-mobile.json) |
| local-bad-email-mobile | Bad email blocked | Step 3 · Please enter a valid email address. · €218.12 | [screen](evidence/local-bad-email-mobile.jpg) · [trace](evidence/local-bad-email-mobile.json) |
| local-airport-flight-required-mobile | Missing flight blocked | Step 1 · Enter your flight number for airport pickup. · €218.12 | [screen](evidence/local-airport-flight-required-mobile.jpg) · [trace](evidence/local-airport-flight-required-mobile.json) |
| local-nonsense-mobile | Invalid pickup blocked, no total | Step 1 · Choose a pickup suggestion or pin the pickup on the map so we can locate it. · — | [screen](evidence/local-nonsense-mobile.jpg) · [trace](evidence/local-nonsense-mobile.json) |
| local-same-location-mobile | Same endpoints blocked, no total | Step 1 · We could not calculate a reliable route for these locations. Choose another suggestion or pin both locations again. · — | [screen](evidence/local-same-location-mobile.jpg) · [trace](evidence/local-same-location-mobile.json) |

Search used Photon [screen](evidence/local-ignaz-mobile.jpg) · [trace](evidence/local-ignaz-mobile.json). Pin selection [screen](evidence/local-map-pin-mobile.jpg) · [trace](evidence/local-map-pin-mobile.json) and 4.1 km route [screen](evidence/local-map-selected-mobile.jpg) · [trace](evidence/local-map-selected-mobile.json). These samples do not establish precision for every address.

See the [evidence index](EVIDENCE.md) for step-by-step local EN/DE journeys, vehicle screens, separate validation states, draft reopening and provider results. No global pass is inferred from the sampled DOM.
