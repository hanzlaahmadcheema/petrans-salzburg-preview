# PETRANS owner actions — isolated QA and release

No Production deployment, domain cutover, live payment, or actual customer email was performed. The current isolated Preview candidate is commit `f0ef319`; use `audit/evidence/qa-f0ef319-ai-german-four-personen-390-2026-12-18.json` for the latest acceptance check, `audit/evidence/qa-0eeabac-marketing-german-disabled-mobile-390-2026-12-18.json` for the localized safe-disabled response, and `audit/evidence/qa-ad11bce-browser-acceptance-2026-12-18.json` for the hosted payment/booking evidence.

## QA configuration access gate

The ignored local `website/.env` contains a non-empty `GROQ_API_KEY`; its value was not printed or committed. The hosted Preview returned `provider=fallback`, so Groq is not yet proven active there. BrowserOS MCP is disconnected, CUA could not attach a browser tab because the Codex desktop network policy blocks attachment, and no Vercel CLI/API token or local Vercel auth is present. No Preview environment variables were changed or redeployed in this phase. Restore BrowserOS/browser attachment or provide Vercel CLI/API access through a secure local mechanism; do not paste any key or token into chat. Once access is restored, engineering can set the Preview-only AI and marketing mock flags, generate the signing secret directly for that environment, and configure the existing Groq key without enabling real email.

## Decisions already supplied — do not reopen

- The business address is confirmed as **Ignaz-Harrer-Straße 45, Tür 8, 5020 Salzburg, Austria**.
- Invented testimonials, star ratings, and review badges are removed. Do not restore them without real review evidence.
- Loyalty discounts remain disabled for launch.
- Sprinter is approved at **12 passengers and €3.50/km**.
- Customer contact autofill is limited to the current tab session (`sessionStorage`).

## Remaining owner actions for complete QA acceptance

1. **Preview configuration access.** Restore BrowserOS attachment or provide Vercel CLI/API access securely. No new Groq key is needed if the existing authorized `website/.env` key is still valid; after Preview access is restored, engineering will configure it with `AI_BOOKING_ENABLED=true`, a newly generated `AI_BOOKING_SIGNING_SECRET`, and `MARKETING_MOCK_DELIVERY=true`. Keep actual email delivery disabled.
3. **Google OAuth.** Create the OAuth web client in a PETRANS-owned Google Cloud project, then set it in Supabase Auth → Providers → Google for `petrans-preview-qa`. Use callback `https://wfzvevqoqjhcuqabzfae.supabase.co/auth/v1/callback` and allow the exact isolated Preview return URL. Never use `riphah-academic-portal-v2`. Keep accounts disabled until the sign-in, session, ownership, and cross-account isolation checks pass. Detailed steps: [PETRANS_ACCOUNTS.md](PETRANS_ACCOUNTS.md).
4. **One real email delivery check.** Provide an owner-controlled inbox and approve one clearly labelled message to that inbox. Domain authentication, DKIM, DMARC, and Brevo sandbox API acceptance are complete; duplicate DMARC was not observed. The current Preview is configured not to send. Do not enable live mail for QA. Actual delivery and inbox receipt remain unverified.

## Required before Production

- **Emergency Production security hotfix:** review [PRODUCTION-EMERGENCY-MITIGATION-PLAN.md](../audit/PRODUCTION-EMERGENCY-MITIGATION-PLAN.md) and explicitly authorize that narrow Production API/payment-integrity change before it is applied. This is separate from full launch, live Stripe setup, and domain cutover.

- **Legal sign-off:** review [legal-pages-owner-review.md](../audit/drafts/legal-pages-owner-review.md), confirm the legal disclosures, VAT/UID, privacy purposes and retention, cancellation/consumer terms, and approve the English and German pages before publication. The business street address above is already confirmed.
- **Reviews/photos:** supply authentic, permissioned reviews or vehicle photos only if desired. No review or rating claim is currently shown.
- **Hosting and cost:** move the Vercel project to a plan suitable for commercial use (or approve a commercially permitted host). The connected Vercel project currently reports Hobby. Confirm the actual provider plan and expected costs; the under-€10-per-booking goal has not been measured against account invoices.
- **Live Stripe:** complete the Austrian business account verification and payouts in the owner-controlled Stripe account, then place live keys and webhook secret directly in the approved Production environment. Never send keys in chat, commit them, or use them in QA. A paid booking remains pending owner confirmation.
- **Release approval:** separately approve the reviewed Production deployment, domain DNS cutover for `petranstaxisalzburg.com`, email DNS changes if needed, and rollback window. The current custom domain still serves its separate Coming Soon page; no cutover was performed.

## Supabase QA migration evidence

The direct shell connection was blocked by sandbox DNS/network restrictions; the authenticated SQL Editor was reachable. The target was verified as organization **PETRANS QA**, project **petrans-preview-qa**, ref `wfzvevqoqjhcuqabzfae`; the academic project was not opened. The lifecycle outbox, marketing consent and retry-queue migrations were applied and verified in QA. The storage-health function is now present with `SECURITY INVOKER`, empty `search_path`, execute denied to `anon` and `authenticated`, and execute granted to `service_role`; the deployed Preview health endpoint returns `bookingStorage: READY`. No reapplication was necessary. See [current SQL evidence](../audit/evidence/qa-ad11bce-browser-acceptance-2026-12-18.json) and [previous synthetic migration readback](../audit/evidence/qa-supabase-dashboard-migrations-2026-12-18.txt).
