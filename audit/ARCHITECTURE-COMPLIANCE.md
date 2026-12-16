# Architecture acceptance requirements

The owner instructed this audit to follow docs/PETRANS_ARCHITECTURE.md on 14 December 2026. Its requirements extend the active launch goal. The original audit, BrowserOS evidence requirements, approved pricing decisions and isolation rules remain in force.

Document SHA-256 at review is 6e387e94759c4dc6e79da2dacc65cc902c017c50fe76acf985638ea475ef922e.

The goal service permits status changes but cannot edit the objective of an active goal. This file preserves the added requirements without incorrectly closing or replacing the unfinished goal.

## Acceptance gaps

| Requirement | Current evidence | Work required before acceptance |
|---|---|---|
| Express/static site on Vercel Functions | Existing server.js and Vercel routing, partial QA source upload | Complete isolated Preview and deployed browser checks. Preserve the Express app. |
| PostgreSQL as durable source of truth | Explicit Supabase store implemented. Real local PostgreSQL tests covered concurrent creation, stale writes, import rollback, restart and Express booking writes. The hosted QA Data API and independent PostgreSQL readback matched all four English/German mobile/desktop cash receipts. | Verify the isolated Vercel build with this database, back up and reconcile the deployed records, and run a production recovery rehearsal before switching live writes. |
| Supabase Auth and Google OAuth | Session verification plus disabled profile/history/linking API handlers implemented with isolated auth/store fixtures. Ownership/RLS SQL draft passes disposable local PostgreSQL tests, including concurrent claims and RLS; hosted application remains unapproved. EN/DE account UI, PKCE helpers and explicit optional booking-account submission implemented; new booking ownership RPC passes local SQL replay/isolation checks but remains unapplied to hosted QA. Real sign-in unverified. | Complete [account design and schema verification gate](../docs/PETRANS_ACCOUNTS.md), Google PKCE login and BrowserOS account separation tests. Review/approve/test schema before enabling account routes; no account migration has been run. |
| Returning-customer discounts | No authenticated loyalty integration found | Owner instructed that loyalty remain disabled for launch. Keep the active percentage unset. Enable only after the business defines the rules and authenticated history, server-side eligibility and transactional redemption are verified. |
| Stripe hosted Checkout | Implemented server-priced hosted flow in server.js with booking-token checks, Checkout-session validation and webhook handling. Payment Element creation endpoint returns 410. A paid-return variable defect was reproduced and fixed in 682be29 with an isolated regression test. Refund reconciliation now verifies current provider data, distinguishes partial/full test/live states and prevents late success from restoring paid status; local signed fixtures only. | QA webhook secret is now configured. Current BrowserOS/Stripe/Supabase evidence proves 4242 success, German 3DS COMPLETE, decline→same-reference cash, signed webhook replay, amount tamper 409, invalid signature 400, challenge cancel/reload and corrected EN-mobile cached Back. See current REPORT/EVIDENCE for actual provider IDs and limits. Explicit FAIL now passes EN mobile; complete paid-session interruption, desktop EN/DE, refund provider acceptance and remaining matrix; historical Payment Element tests do not certify hosted Checkout. |
| Brevo transactional delivery | Local dispatch uses Brevo with durable row leases, per-channel outcomes and an authenticated default-disabled recovery worker. Due-job SQL passed local PostgreSQL; hosted schema/scheduler are not configured | Verify the sender, add remaining lifecycle templates and the PostgreSQL outbox with scheduled retries. Verify delivery separately from provider acceptance. |
| Marketing consent and unsubscribe | No consent store or campaign controls found | Keep marketing separate. Add consent records, opt-out synchronization and unsubscribe controls. Do not send campaigns during this audit. |
| Groq conversational booking | Current chat sends guests to the form and cannot create bookings | Bind an explicit chat confirmation to a server quote, verified identity or guest session, and expiry. Reconfirm changed details. Restrict tools and expose no other customer's records. |
| Upstash temporary operations | Isolated Free Frankfurt Redis provisioned and direct command checks passed | Retain only for justified locks, rate limiting or temporary state. PostgreSQL constraints remain authoritative. Preserve existing records during migration. |
| UTC timestamps and Vienna display | New booking writes include server-derived pickupAtUtc and returnAtUtc alongside the Vienna form times. EN and DE mobile checks rejected DST gap/fold times and accepted the following hour. | Reconcile historic wall times before migration and repeat on the deployed build. Ambiguous or nonexistent legacy times need manual resolution. |
| Production operations | Existing runbook has partial deployment and DNS steps | Update for Supabase, Google OAuth, Brevo, provider agreements, plan eligibility, backups, restore, monitoring and secret rotation. Verify current costs against the actual accounts before any paid action. |

## Implementation sequence

1. Inventory the selected service accounts, current schema, credentials by presence only, and existing records without exposing customer data.
2. Prepare and review schema, RLS, constraints and migration/reconciliation steps before changing an authoritative store.
3. Implement one server-authoritative quote and booking path shared by the form and controlled Groq tools.
4. Add hosted payment, durable webhook processing and the Brevo outbox.
5. Add accounts, ownership verification and owner-configured loyalty rules.
6. Verify all new requirements in isolated QA, including BrowserOS, before production sign-off.

The current QA Preview uses the dedicated Supabase PostgreSQL project wfzvevqoqjhcuqabzfae; Redis is optional temporary infrastructure. Current Vercel metadata confirms Preview live mode and notifications are disabled. BrowserOS completed German cash PET-202612-019 in the deployed Express app for €199.50, pending owner confirmation, with NOT_SENT notification status. Independent readback of that latest row is pending connector/Dashboard access; previous hosted row readbacks remain historical evidence. Authentication, a durable retry outbox, marketing consent and controlled conversational booking remain acceptance gaps. Loyalty is disabled by owner decision. No production migration, campaign or real customer contact is authorized by a QA deployment.

## Current next work

1. Prepare customer account/session and ownership design against the existing booking schema; implement missing application code before requesting Google OAuth setup or schema execution approval.
2. Prepare the durable notification outbox/retry design and lifecycle templates; no external delivery during QA.
3. Implement explicit conversational booking confirmation through the shared validator, with server-priced quote expiry and no automatic driver confirmation.
4. Complete the remaining browser matrix, including required native viewports and current hosted Stripe protocol. The missing webhook secret blocks payment tests only; it does not block the engineering work above.


## Current QA advancement — 16 December

The isolated Preview now serves tested Express revision b0ff3f5. Function packaging was reduced from 69.1 MB to 1.21 MB by routing existing bulky public asset directories to static CDN outputs. A docs-only push was actually skipped (Ignored Build Step exit 0), not merely fixture-tested. No old deployment deletion, paid upgrade, production release or domain change occurred.

Current hosted records independently read in BrowserOS Supabase Table Editor: PET-020 (€210, paid test, pending owner); PET-021 (€210, 3DS paid test, pending owner); PET-022 (€199.50, unpaid cash after declined session expiry, pending owner); PET-023 (€210, pending online payment and owner). Known notification states show no client delivery. Existing query scratch was preserved. The payment-only webhook key obstruction is resolved and must no longer be presented as a current blocker.

Accounts/OAuth schema and live sign-in, hosted notification recovery and lifecycle mail, marketing consent, and controlled Groq booking remain incomplete. These requirements continue to belong to the original goal. Owner-approved loyalty stays disabled. Remaining browser/payment/calculator cases and legal/content approvals are still launch gates.


## Account advancement — 16 December, after owner approval

The local SQL replay defect is corrected; final combined account tests passed 15/15. Owner approved the two-table/four-function schema by WhatsApp and BrowserOS applied it to dedicated QA wfzvevqoqjhcuqabzfae. Hosted catalog readback proves RLS and service-only function grants; booking count 23 and aggregate records digest stayed unchanged. Security Advisor has zero errors but two pre-existing rls_auto_enable SECURITY DEFINER execution warnings requiring review; do not claim a clean advisor pass. Accounts are still disabled, no OAuth identity was used, and no production or notification change occurred. Earlier statements describing the account proposal as hosted-unapplied are historical; see PETRANS_ACCOUNTS.md for the current state. Full Google login, customer separation, receipt linking and history BrowserOS acceptance remain required.
