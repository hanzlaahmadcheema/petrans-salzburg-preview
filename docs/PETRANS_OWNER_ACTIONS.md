# PETRANS isolated QA and launch owner actions

This checklist consolidates owner-only inputs. Production deployment, domain cutover, real payments, and actual customer email remain disabled until separately approved.

## Decisions already supplied — do not ask again

- The registered street address is confirmed as **Ignaz-Harrer-Straße 45, Tür 8, 5020 Salzburg, Austria**.
- Remove the invented testimonials, star ratings and review badges. The current English and German homepage no longer contains those cards; keep them out unless real review evidence is supplied.
- Loyalty discounts are disabled for launch.
- Sprinter is approved at **12 passengers and €3.50/km**.
- Customer contact autofill is limited to the current tab session (`sessionStorage`).

## Remaining for QA acceptance

1. **QA deployment configuration:** Deploy the reviewed source to the isolated Vercel Preview only. Confirm the Express app under `website/` is served. Keep `PETRANS_LIVE_MODE=false`, Stripe test keys only, `NOTIFICATIONS_ENABLED=false`, and `MARKETING_EMAILS_ENABLED=false` unless an explicitly sandboxed check requires them.
2. **Brevo live-send approval:** Domain authentication, DKIM, DMARC and sandbox API acceptance are accepted as complete. The Preview has not yet been configured or BrowserOS-tested for sandbox delivery. No controlled inbox has been supplied; provide one and approve that specific clearly labeled test before any actual email is sent.
3. **Google OAuth:** Complete the PETRANS-only Web client and Supabase setup in [PETRANS_ACCOUNTS.md](PETRANS_ACCOUNTS.md), using the PETRANS Google Cloud project and QA tester account(s). Do not use the academic project.

## Required before Production

- Owner supplies a controlled inbox for one clearly labeled delivery test and approves that specific send. Domain authentication is already corroborated by Brevo and DNS evidence; there is one DMARC record. Do not change SPF/DKIM/DMARC without owner approval.
- Implement/configure a real consent-confirmation delivery channel before enabling marketing signup in Production. Current consent endpoints and unsubscribe token workflow are durable in the database design but mock-only; `MARKETING_MOCK_DELIVERY` must stay false in Production.
- Confirm VAT/tax details, privacy contact and cancellation wording. The street address above is owner-confirmed. Review `audit/drafts/legal-pages-owner-review.md` before publishing legal copy.
- Provide real customer-approved vehicle photos and reviews if desired; no testimonial or rating claims are shown now. Loyalty remains disabled for launch.
- Supply live Stripe credentials directly in the protected Production environment and verify the Austrian business payout/identity setup. Never send keys in chat or commit them.
- Approve the production hosting project, DNS cutover for `petranstaxisalzburg.com`, email DNS finalization and rollback window as one explicit release decision.

## Supabase migration evidence

The session pooler's hostname failed DNS resolution from the isolated shell, while the authenticated Supabase SQL Editor remained reachable. Before changing schema, I verified the dashboard project name/ref as `petrans-preview-qa` / `wfzvevqoqjhcuqabzfae` and snapshotted both replaced function definitions to a private RLS-enabled backup table. I then applied the lifecycle and marketing migrations in that project only. Table/RLS/role grants and a synthetic booking/outbox plus consent/unsubscribe cycle passed. The remaining storage-health probe migration is not applied: direct DB access returned `Network is unreachable`, and BrowserOS is currently disconnected. Detailed sanitized evidence is in `audit/evidence/qa-supabase-dashboard-migrations-2026-12-18.txt` and `audit/evidence/qa-storage-health-migration-remote-block-2026-12-18.txt`. No academic project or customer data was used.

## Final QA evidence gate

After Preview deployment and configuration, use BrowserOS at 390×844 and desktop to test the new English/German booking card and marketing preference flow. Verify the quote is server-derived, a tampered/expired quote creates no booking, and only explicit confirmation writes one pending booking. Verify card payment redirects only to Stripe test Checkout and never claims paid before server confirmation. Test consent confirmation and unsubscribe in QA mock mode, and verify no marketing email is sent. Record screenshots, console/network evidence, and datastore state; do not promote the Preview to Production.
