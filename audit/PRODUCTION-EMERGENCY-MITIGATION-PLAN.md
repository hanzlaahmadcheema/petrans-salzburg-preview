# PETRANS Production security emergency mitigation plan

**Status:** Prepared for owner authorization; no Production changes have been made.

## Evidence and severity

The Production alias is deployed from `main` commit `a1322dcac407e43c58ce75020b3a3c9d19f8cadb`.

- Unauthenticated, bodyless `HEAD` requests to `/api/bookings`, `/api/customers`, `/api/customers/lookup`, and `/api/notifications` returned HTTP 200 with `Cache-Control: public, max-age=0, must-revalidate`. Response bodies were not read; no customer PII was accessed. Evidence: [production endpoint check](evidence/public-production-api-head-auth-check-2026-12-18.json).
- `/stripe-test-checkout.html` returned HTTP 200 and visibly exposed a “Simulate Successful Payment (Test Mode)” control. No button was clicked and no Production POST was sent. Source review shows the matching booking can be marked `PAID_TEST_MODE` whenever Stripe is not in live mode. Evidence: [simulator and status-route review](evidence/production-stripe-simulator-and-status-routes-2026-12-18.json).
- PaymentIntent and Checkout Session status routes on the deployed revision can mark a booking paid without validating the stored provider ID, amount, currency, and booking metadata against that booking.

This is a critical payment-integrity and private-data exposure. It is independent of the full site launch and needs a separate Production authorization.

## Proposed narrow hotfix

1. Start a dedicated hotfix branch from the exact deployed Production commit. Do not merge the full feature branch.
2. Add owner authorization to private collection and lookup routes; keep only the normal public booking-create and signed customer payment-status paths public. Require authenticated owner access for booking lists, customer records/lookup, and notification outbox.
3. Set `Cache-Control: no-store, private` on every API success and error response, including health/config and payment status responses where appropriate.
4. Retire the simulator page and endpoint: `/stripe-test-checkout.html` and `/api/stripe/confirm-test-payment` must return 410 in every environment outside explicitly isolated test fixtures. A browser-visible simulator must not be present in a Production build.
5. Bind payment status to the server-stored booking and provider object. Require the stored PaymentIntent/Checkout Session ID, EUR amount in cents, booking reference metadata, and succeeded provider state to match before updating payment state. Verify webhook signature and event idempotency. A paid booking remains pending owner confirmation.
6. Run the hotfix branch through an isolated Preview first. Verify unauthenticated GET and HEAD return 403 with `no-store` for private routes, simulator page/API return 410, mismatched or replayed payment status cannot mutate a booking, and Stripe TEST checkout still verifies against the correct booking.
7. Preserve the currently deployed Production deployment ID and source commit for rollback reference. If the hotfix causes a site outage, roll back only with an owner decision; understand that rollback restores the exposure until the hotfix is corrected and redeployed.

## Production application gate

Do not apply or deploy this hotfix until the owner explicitly authorizes the Production security change. The authorization should cover only the listed API/payment-integrity hotfix; it does not authorize the full site launch, live Stripe configuration, DNS/domain cutover, or real customer email. No domain or payment key changes are required for this security patch.

## Immediate handling before approval

Do not query Production customer data, do not use the simulator, and do not send a payment status POST. Continue using the isolated QA Preview for booking and test payments. The secured QA implementation already returns 403/no-store for these unauthenticated checks and 410 for the simulator route; see [QA/Production comparison](evidence/browseros-current-qa-vs-production-gates-2026-12-18.json).
