# PETRANS Taxi & Tour Salzburg
## Core Features and Serverless Architecture

**Audience:** Codex / development team
**Date:** December 14, 2026
**Expected volume:** Fewer than 10 bookings per day
**Status:** Proposed technical specification; existing implementation has not been audited.

## 1. Objective

Build a reliable taxi booking platform with a static frontend, online payments, customer accounts, returning-customer discounts, automated emails, and an AI assistant that can complete bookings conversationally. Minimize recurring costs and avoid maintaining a dedicated backend server. Preserve the existing website and working integrations wherever possible.

The recommended architecture is serverless, not entirely backend-free. Sensitive operations require trusted server-side code, executed on demand through Vercel Functions.

## 2. Technology stack

| Service | Responsibility | Priority |
|---|---|---|
| Vercel | Static hosting, deployment and serverless APIs | Required |
| Supabase PostgreSQL | Persistent bookings, customer records, loyalty history and payment references | Required |
| Supabase Auth + Google OAuth | Customer sign-in and identity management | Required |
| Upstash Redis | Temporary locks, rate limiting, caching and short-lived chat state | Optional; retain existing integration where useful |
| Stripe | Hosted checkout, payment processing and verified webhooks | Required |
| Groq | AI customer service and tool-assisted booking | Required |
| Brevo | Transactional email delivery and separate opt-in marketing campaigns | Required |

No Render backend or artificial keep-alive mechanism is required for the stated features. Reuse the current routing/geocoding provider if the fare calculator requires one; its cost and limits must be checked separately.

## 3. Core functional requirements

### 3.1 Taxi booking and fare calculator
- Collect pickup, destination, pickup date/time, passengers, luggage and relevant contact details.
- Display the estimated fare using existing, owner-approved pricing rules.
- Recalculate and validate the fare, discounts and availability on the server before accepting a booking; never trust a browser-supplied price.
- Generate a unique booking reference and save the reservation in PostgreSQL.
- Use EUR and integer cents for monetary values; store timestamps in UTC and display pickup times in Europe/Vienna.
- Preserve the existing operator-approval and payment sequence if one is already implemented. Do not invent availability or automatically promise a driver.

### 3.2 Customer accounts and Google sign-in
- Use Supabase Auth with Google OAuth; keep guest booking available if compatible with the existing workflow.
- Store customer ID, name, verified email, optional phone, account creation date and booking history.
- Allow authenticated customers to view their own bookings and eligible discounts.
- Link guest bookings to accounts only after ownership is verified; never rely on a typed email alone.
- Use server-verified sessions and row-level security (RLS) for customer records.

### 3.3 Returning-customer discounts
- Check eligibility against authenticated identity and completed booking history.
- Keep the discount amount, eligibility threshold, expiration and stacking rules configurable by the business owner; no percentage is assumed.
- Compute the discount on the server and save the original fare, discount and final fare with the booking.
- Prevent duplicate redemption through database constraints and transactions.

### 3.4 Stripe payments
- Create Stripe Checkout sessions server-side for the approved fare when payment becomes due.
- Redirect the customer to Stripe to authorize payment. Never collect card details through the website chat.
- Verify Stripe webhook signatures and match payment amount, currency, booking reference and successful payment status before marking a booking paid.
- Process webhook retries idempotently and support failure, expiration and refund states.
- Keep booking status separate from payment status. A paid booking is not automatically a driver-confirmed reservation if operator approval is required.

### 3.5 Transactional email and marketing
Use Brevo instead of Resend. Send booking request acknowledgments, operator confirmations, payment confirmations, and permitted change/cancellation notices via its server-side API. Configure the business sender domain and SPF/DKIM/DMARC as appropriate. Record delivery attempts and retry failures without duplicating booking records.

Keep marketing separate from transactional messaging. Maintain consent records, provide unsubscribe controls, synchronize opt-outs and avoid sending promotional campaigns to customers who have not opted in. Marketing sends must not exhaust the quota needed for operational emails.

### 3.6 Groq-powered AI assistant
Codex is the development agent only. Groq powers the customer-facing assistant in production.

The assistant must answer questions using approved business information, collect trip details, call the existing fare calculator, check discount eligibility, present a complete booking summary and create a reservation after explicit customer confirmation. It can return a Stripe Checkout link and retrieve authorized booking status through controlled tools.

A customer saying **“Yes, confirm”** in chat is sufficient to authorize submission of the exact displayed booking summary; a separate confirmation button is not mandatory. Bind approval to a server-generated quote, authenticated user or verified guest session, and expiry. If trip details or price change, request confirmation again. Stripe payment authorization is separate.

The assistant must never invent prices, availability, discounts or payment status. It must not have unrestricted database access, read other customers' records, or independently charge, refund or cancel a booking. Validate every tool call server-side, limit requests and provide a normal booking form and human contact fallback if Groq is unavailable.

## 4. Backend and database design

Browser -> Vercel Functions -> Supabase / Upstash / Stripe / Groq / Brevo.

Suggested tables (adapt to the existing schema):

| Table | Purpose |
|---|---|
| profiles | Customer identity and contact details |
| bookings | Trip details, owner, booking reference, price snapshot and booking status |
| payments | Stripe IDs, amounts, currency and payment state |
| loyalty_rules / redemptions | Discount configuration and redemption records |
| webhook_events | Unique provider event IDs for deduplication |
| email_outbox | Pending, sent and failed notification jobs |
| marketing_consents | Consent, timestamps, source and unsubscribe state |

Suggested APIs: `POST /api/quote`, `POST /api/bookings`, `GET /api/bookings/:id`, `POST /api/checkout`, `POST /api/webhooks/stripe`, `POST /api/chat`. Use framework-appropriate routing and reuse existing endpoint names where practical.

Persist bookings and payment status in Supabase as the single source of truth. Use unique constraints, atomic transactions and durable idempotency keys for correctness. Redis may accelerate locks and rate limits but must not be the only safeguard against duplicates. Do not save important data in Vercel's local filesystem or in expiring Redis keys.

### Existing Upstash migration
The current implementation reportedly stores booking references, duplicate-prevention state and payment status in Redis. Audit the code and data first. Back up existing records, migrate durable records to Supabase while preserving references and Stripe IDs, reconcile counts and payment states, test, and only then change the authoritative write path. Keep Redis for useful temporary operations, or remove it if PostgreSQL and rate-limiting controls suffice. Do not delete existing data prematurely.

## 5. Security and reliability

- Keep Groq, Stripe secret/webhook, Brevo, Upstash and privileged Supabase credentials in server-only environment variables. Only publishable keys may appear in browser code.
- Enable RLS on exposed tables; authorize every booking lookup and mutation against verified identity. Admin access must use trusted role assignments, not editable user metadata.
- Validate inputs and rate-limit public booking and AI endpoints. Redact personal data and secrets from logs and AI prompts.
- Use durable outbox records and scheduled retries for failed email delivery; make payment events and booking creation idempotent.
- Select suitable EU data regions where available; review processor agreements, retention, transfers, privacy notices and applicable GDPR requirements with the business owner.
- Configure alerts, backups and restore tests. Keep test and production credentials separate; use client-owned service accounts.

## 6. Free-tier feasibility and costs

Public pricing checked on December 14, 2026. Quotas and terms can change; verify against the actual accounts before deployment.

| Service | Starting cost / allowance | Assessment |
|---|---|---|
| Vercel | Pro starts at $20/month; Hobby $0 is personal/noncommercial only | Use Pro or a commercially permitted alternative for this client. Usage and taxes may add cost. |
| Supabase | Free: 500 MB database, 50,000 monthly active users | Likely adequate for volume; pauses after a week of inactivity and lacks automatic backups. Pro starts at $25/month. |
| Upstash | Free: 250 MB, 500,000 commands/month | Likely sufficient for lightweight locks/cache; optional. |
| Groq | Free inference subject to model/account request and token quotas | Suitable for testing and potentially light traffic; measure chat volume and handle quota errors. |
| Stripe | Standard pay-as-you-go; Austrian standard EEA card example: 1.5% + EUR 0.25 | No mandatory monthly subscription for standard payment processing; other cards and services can cost more. |
| Brevo | Free: 300 emails/day | Ample for under 10 bookings/day, even at 4 emails per booking (40 sends/day), before campaigns. Free emails include Brevo branding. |

A lean commercial Vercel deployment with other services on free plans starts around $20/month plus payment processing, taxes and any excess usage or mapping/domain charges. For stronger database availability and backups, budget around $45/month with Supabase Pro, before the same variable charges. Neither estimate is a guaranteed bill or an uptime commitment.

## 7. Implementation and acceptance

1. Audit the existing repository, fare calculator, Redis usage and Stripe flow; preserve working behavior.
2. Configure Supabase schema, RLS and Google OAuth; migrate existing durable booking data safely.
3. Implement or consolidate booking, discount, payment and webhook APIs on Vercel.
4. Integrate Brevo transactional templates and separate marketing consent workflow.
5. Connect Groq to the same booking APIs used by the normal form; require explicit chat confirmation.
6. Test Google login, guest ownership, returning-customer discount, duplicate requests, tampered fares, invalid/replayed webhooks, failed payments, email retries, AI quota errors and unauthorized access.
7. Confirm production plan eligibility, monitoring, backups, owner-approved pricing/discount/cancellation policies and operator workflow before release.

## 8. Final recommendation

Keep the existing static website on Vercel with serverless functions. Use Supabase for durable data and authentication, Stripe for payment, Groq for customer support and conversational booking, and Brevo for email. Retain Upstash only where it adds measurable value. Avoid a dedicated Render backend unless future workloads require long-running processes or other capabilities that serverless functions cannot support.

## Official references

- Vercel: https://vercel.com/pricing and https://vercel.com/docs/plans/hobby
- Supabase: https://supabase.com/pricing and https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- Upstash: https://upstash.com/pricing/redis
- Groq: https://console.groq.com/docs/rate-limits
- Stripe Austria: https://stripe.com/at/pricing
- Brevo: https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan
- Render: https://render.com/docs/free
