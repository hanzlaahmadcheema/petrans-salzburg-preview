# PETRANS integration acceptance — 18 December 2026

## Verdict: NO-GO for public launch

The isolated candidate is functioning, but the whole application does not yet meet the launch definition. The exact `ad11bce` Preview completed a hosted Stripe TEST payment and persisted the matching pending-owner booking. Live email and Google sign-in are disabled, the guided AI booking endpoint is gated off, marketing mock consent is gated off, the legal pages are unpublished, and the Production alias still has known security problems. Production deployment and domain cutover were not performed.

## Completed and verified

- **Deployment:** Vercel dashboard shows Ready Preview `4J674os5XiyxQ1bnu1rRWZso6nYm`, branch `qa-integration-acceptance-20261218`, commit `ad11bcee092ffd6d63ee9d9785fef4c0415e8ad1`. The deployed Express app returns `/api/health` 200 with `bookingStorage: READY`, `/api/stripe/config` 200 with `mode=test`, and no-store headers.
- **Supabase:** Authenticated SQL Editor verified dedicated PETRANS QA project `petrans-preview-qa` (`wfzvevqoqjhcuqabzfae`) and `petrans_storage_ready()`: invoker security, empty search path, service-role execute only. The storage function is already installed; it was not reapplied. A read-only query verified Stripe test booking `PET-202612-052` and its recorded payment state.
- **Hosted Stripe TEST:** `4242` checkout succeeded with PaymentIntent `pi_3Uny5RRxJA6ZJT1I1EcWFtfG`, EUR 45.00. The booking remains `PENDING_OWNER_CONFIRMATION`, payment state `PAID_TEST_MODE`. The receipt says PETRANS was not notified. No live card, real customer, or owner notification was used.
- **Booking UI:** English Step 1 and Step 3 review were captured at 390×844; the candidate showed Airport→Hallstatt 82 km/€218.12 cash and Airport→Old Town €45 card/€42.75 cash. The saved Step 2 screenshot reports 500×701, so it is not claimed as a 390px screenshot. German booking labels and AI quote responses were checked in BrowserOS; the numeric four-passenger Airport→Hallstatt request returned server-calculated 82.1 km and fleet totals.
- **Security:** Unauthenticated HEAD checks against `/api/bookings`, `/api/customers`, `/api/customers/lookup`, and `/api/notifications` returned 403 with `no-store` on this Preview. Receipt console showed no errors.
- **Tests:** The owner-accepted 43-test milestone was not repeated. After the related German error-copy fix, `node tests/launch-guards.test.js` passed 30/30. Targeted `git diff --check` over the touched source/docs passed. A repository-wide whitespace check reports lines in an unrelated modified card PDF; that asset was not changed by this work.

Screenshots and sanitized browser/SQL trace: [ad11bce acceptance evidence](evidence/qa-ad11bce-browser-acceptance-2026-12-18.json), [hosted receipt](evidence/qa-ad11bce-stripe-success-desktop.jpg), [mobile English review](evidence/qa-ad11bce-booking-review-mobile-390.png), [mobile card review](evidence/qa-ad11bce-card-review-mobile-390.png), and [German marketing gate](evidence/qa-ad11bce-marketing-german-disabled-error-desktop.jpg).

## Remaining blockers

| Feature | Current result | Required next step |
|---|---|---|
| AI guided booking | Chat can return a server-priced route quote in EN/DE, but the guided quote endpoint returns 503 because `AI_BOOKING_ENABLED` and `AI_BOOKING_SIGNING_SECRET` are absent in Preview. | Owner configures those two variables in Preview; then engineering completes hosted quote/capacity/explicit-confirmation/persistent-booking acceptance. |
| Marketing | German preferences UI loads; Preview submission is gated with 503 because `MARKETING_MOCK_DELIVERY` is absent. The deployed error was English; workspace now localizes it. | Deploy the localized fix and set `MARKETING_MOCK_DELIVERY=true` in Preview for mock consent/confirm/unsubscribe tests. No real email is sent by this mock path. |
| Lifecycle email | Bilingual templates, durable outbox and retries are implemented; authenticated QA migrations and synthetic readback passed. Notifications are disabled in Preview; no real delivery was attempted. | For one real delivery check, owner supplies a controlled inbox and approves that specific send. Keep the default QA mode disabled until then. |
| Customer portal | Account code exists; Preview reports `configured:false`; Google provider is disabled. | Owner configures Google OAuth only in a PETRANS-owned Google Cloud project and the dedicated Supabase QA project. Then run account/session isolation tests. |
| Legal/trust | Drafts are not published; previously tested legal routes returned 404. | Owner/legal adviser approves Impressum, privacy and booking terms before publication. Street address is already confirmed; invented ratings/testimonials remain removed. |
| Production readiness | Existing Production alias is stale and has known unguarded API/payment simulator behavior; Vercel project reports Hobby. | Fix and verify the Production release separately, choose commercial hosting, obtain live Stripe keys directly in the protected Production environment, and approve domain cutover. All remain prohibited in this phase. |

## Vercel metadata limitation

The Vercel dashboard shows the Preview deployment and its exact commit. This shell has no Vercel CLI or API token, and its DNS lookup to the Preview host fails, so I could not independently query the Vercel API from the command line. The local Git HEAD matches the dashboard's commit, and live BrowserOS API calls reached that deployment. This limitation is recorded in the evidence JSON.

## Owner actions in one place

See [PETRANS_OWNER_ACTIONS.md](../docs/PETRANS_OWNER_ACTIONS.md) for the consolidated checklist: Preview-only AI/mock configuration, PETRANS Google OAuth, controlled inbox plus approval for one real message, legal sign-off, commercial hosting selection, live Stripe credentials in Production, and separate Production/domain-cutover approval. Existing owner decisions (confirmed address, removal of invented ratings, Sprinter capacity/rate, session-only autofill, loyalty disabled) are settled.
