# PETRANS integration acceptance — 18 December 2026

## Verdict: NO-GO for public launch

The isolated candidate is functioning, but the whole application does not yet meet the launch definition. Vercel reports the exact `f0ef319` commit deployed successfully to the QA branch Preview; the preceding `ad11bce` Preview completed a hosted Stripe TEST payment and persisted the matching pending-owner booking. Live email and Google sign-in are disabled, the guided AI booking endpoint is gated off, marketing mock consent is gated off, the legal pages are unpublished, and the Production alias still has known security problems. Production deployment and domain cutover were not performed.

## Completed and verified

- **Deployment:** Vercel dashboard shows Ready Preview `4J674os5XiyxQ1bnu1rRWZso6nYm`, branch `qa-integration-acceptance-20261218`, commit `ad11bcee092ffd6d63ee9d9785fef4c0415e8ad1`. The deployed Express app returns `/api/health` 200 with `bookingStorage: READY`, `/api/stripe/config` 200 with `mode=test`, and no-store headers.
- **Supabase:** Authenticated SQL Editor verified dedicated PETRANS QA project `petrans-preview-qa` (`wfzvevqoqjhcuqabzfae`) and `petrans_storage_ready()`: invoker security, empty search path, service-role execute only. The storage function is already installed; it was not reapplied. A read-only query verified Stripe test booking `PET-202612-052` and its recorded payment state.
- **Hosted Stripe TEST:** `4242` checkout succeeded with PaymentIntent `pi_3Uny5RRxJA6ZJT1I1EcWFtfG`, EUR 45.00. The booking remains `PENDING_OWNER_CONFIRMATION`, payment state `PAID_TEST_MODE`. The receipt says PETRANS was not notified. No live card, real customer, or owner notification was used.
- **Booking UI:** English Step 1 and Step 3 review were captured at 390×844; the candidate showed Airport→Hallstatt 82 km/€218.12 cash and Airport→Old Town €45 card/€42.75 cash. The saved Step 2 screenshot reports 500×701, so it is not claimed as a 390px screenshot. German booking labels and numeric AI quotes were checked in BrowserOS; after fixing spelled-out passenger counts, Playwright/Chrome on deployed `f0ef319` accepted “vier Personen,” returned a server-calculated 82.1 km route and fleet prices, and showed no console/network errors at 390×844. [Screenshot](evidence/qa-f0ef319-ai-german-four-personen-390-2026-12-18.png) · [trace](evidence/qa-f0ef319-ai-german-four-personen-390-2026-12-18.json).
- **Security:** Unauthenticated HEAD checks against `/api/bookings`, `/api/customers`, `/api/customers/lookup`, and `/api/notifications` returned 403 with `no-store` on this Preview. Receipt console showed no errors.
- **Tests:** The owner-accepted 43-test milestone was not repeated. After the German error-copy and spelled-out passenger-count fixes, `node tests/launch-guards.test.js` passed 30/30. Targeted `git diff --check` over the touched source/docs passed. A repository-wide whitespace check reports lines in an unrelated modified card PDF; that asset was not changed by this work.
- **Follow-up Preview check:** Vercel deployment `DNAda6WxgyL5uHeozYTRWFxo3965` was Ready for commit `0eeabacae959399d5df26987aabd48facbd8dcb5`. BrowserOS at 390×844 submitted only `qa-consent-0eeabac@example.test`; `/api/marketing/consent` returned 503 and the visible message was German. Resource timing confirmed HTTP 503; console errors were zero and document width stayed 390 px. The disabled feature gate prevents persistence and delivery. [Screenshot](evidence/qa-0eeabac-marketing-german-disabled-mobile-390.jpg) · [sanitized trace](evidence/qa-0eeabac-marketing-german-disabled-mobile-390-2026-12-18.json).
- **Latest AI Preview check:** Vercel status for `f0ef319` is success (“Deployment has completed”). Chrome/Playwright loaded the branch alias at 390×844 and confirmed the German “vier Personen” query produces the server-derived 4-passenger quote. Browser console errors, failed requests and HTTP errors were all zero. The separate guided-booking confirmation endpoint remains gated off.

Screenshots and sanitized browser/SQL trace: [ad11bce acceptance evidence](evidence/qa-ad11bce-browser-acceptance-2026-12-18.json), [hosted receipt](evidence/qa-ad11bce-stripe-success-desktop.jpg), [mobile English review](evidence/qa-ad11bce-booking-review-mobile-390.png), [mobile card review](evidence/qa-ad11bce-card-review-mobile-390.png), and [German marketing gate](evidence/qa-ad11bce-marketing-german-disabled-error-desktop.jpg).

## Remaining blockers

| Feature | Current result | Required next step |
|---|---|---|
| AI / Groq | Chat returns server-priced route quotes in EN/DE and parses German passenger words on `f0ef319`. `/api/chat` returned `provider=fallback`, so a successful Groq completion is not proven. A non-empty key exists in ignored local `website/.env`, but cannot be confirmed/configured in Vercel Preview. The guided handoff returns 503 while its Preview feature gate/signing secret are unavailable. | Restore secure Vercel environment access; engineering will configure the existing key if valid, generate the signing secret, set `AI_BOOKING_ENABLED=true`, and verify the signed-quote, capacity, explicit-confirmation and persistence path. Owner action is needed only if the local key is invalid or unavailable. |
| Marketing | German preferences UI loads; Preview submission is gated with 503 because `MARKETING_MOCK_DELIVERY` is absent. Commit `0eeabac` returns the localized German disabled message in BrowserOS at 390×844. No consent record or email is created. | Owner enables `MARKETING_MOCK_DELIVERY=true` in Preview; then engineering runs mock consent/confirm/unsubscribe tests. No real email is sent by this mock path. |
| Lifecycle email | Bilingual templates, durable outbox and retries are implemented; authenticated QA migrations and synthetic readback passed. Notifications are disabled in Preview; no real delivery was attempted. | For one real delivery check, owner supplies a controlled inbox and approves that specific send. Keep the default QA mode disabled until then. |
| Customer portal | Account code exists; Preview reports `configured:false`; Google provider is disabled. | Owner configures Google OAuth only in a PETRANS-owned Google Cloud project and the dedicated Supabase QA project. Then run account/session isolation tests. |
| Legal/trust | Drafts are not published; previously tested legal routes returned 404. | Owner/legal adviser approves Impressum, privacy and booking terms before publication. Street address is already confirmed; invented ratings/testimonials remain removed. |
| Production readiness | Existing Production alias is stale and has known unguarded API/payment simulator behavior; Vercel project reports Hobby. | Fix and verify the Production release separately, choose commercial hosting, obtain live Stripe keys directly in the protected Production environment, and approve domain cutover. All remain prohibited in this phase. |

## Vercel metadata limitation

The Vercel dashboard showed deployment `DNAda6WxgyL5uHeozYTRWFxo3965` Ready at commit `0eeabac`. For `f0ef319`, the public GitHub commit status reports Vercel “Deployment has completed” with deployment ID `3MCdBu85DpzJknz8db4msSjFYHny`; Chrome/Playwright reached the QA branch alias and exercised the German chat case. The Vercel CLI and API token are unavailable in the shell; this deployment was corroborated by the Vercel commit status and live Preview response.

## Preview configuration attempt

For the requested AI and mock-consent enablement, BrowserOS MCP was unavailable, CUA browser attachment was blocked by the Codex desktop network policy, and no Vercel CLI/API auth was present. No Preview variables were changed, no signing secret was generated, and no deployment was triggered. The local Groq key is ignored by Git and was not printed. This is an access gate; the Preview-only settings and acceptance remain engineering work once secure Vercel access is restored. Real email remains disabled.

## Separate Production security concern

The public Production API/payment exposure has its own review-ready hotfix plan: [PRODUCTION-EMERGENCY-MITIGATION-PLAN.md](PRODUCTION-EMERGENCY-MITIGATION-PLAN.md). No Production action was taken. Explicit authorization for that narrow mitigation is separate from launch approval and domain cutover.

## Owner actions in one place

See [PETRANS_OWNER_ACTIONS.md](../docs/PETRANS_OWNER_ACTIONS.md) for the consolidated checklist: Preview-only AI/mock configuration, PETRANS Google OAuth, controlled inbox plus approval for one real message, legal sign-off, commercial hosting selection, live Stripe credentials in Production, and separate Production/domain-cutover approval. Existing owner decisions (confirmed address, removal of invented ratings, Sprinter capacity/rate, session-only autofill, loyalty disabled) are settled.
