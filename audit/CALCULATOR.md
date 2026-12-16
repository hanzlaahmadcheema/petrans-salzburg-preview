# Calculator evidence

Historical browser matrix below predates the owner-approved full-round-trip discount and long-distance correction. See REPORT.md and guards-approved-pricing.txt for current isolated calculator checks. Updated BrowserOS and charged-amount verification remains pending.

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

## Policy questions and interpretation

- Return for €229.60 per direction currently means €229.60 + €218.12 = €447.72. Cash deducts €22.39 for €425.33. If 5% applies to both legs, €459.20 × 0.95 = €436.24 and another 5% yields €414.43. The combined local breakdown explains the leg order. Owner to select one interpretation.
- Stops add €20 per leg before discounts. A three-stop return produces two €289.60 legs before discount. The public rule does not establish whether the same stops apply on the return. Owner to decide.
- Code review only, website/pricing-config.js:309–347. A general €45 minimum and a €2.20 marginal rate above 150 km explain the long-route discrepancy. The cash discount is rounded to cents before subtraction. Return discounts and return totals use separate floating-point rounding. Approve a half-cent rule and add tie-case regressions before using this for settlement.
- The guide lists two €500 Zell variants. The zell-am-see slug quotes €450 before cash, while kaprun-zell-am-see quotes €500. Reconcile the active slug and published tour descriptions.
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
