# Architecture acceptance requirements

The owner instructed this audit to follow docs/PETRANS_ARCHITECTURE.md on 14 December 2026. Its requirements extend the active launch goal. The original audit, BrowserOS evidence requirements, approved pricing decisions and isolation rules remain in force.

Document SHA-256 at review is 6e387e94759c4dc6e79da2dacc65cc902c017c50fe76acf985638ea475ef922e.

The goal service permits status changes but cannot edit the objective of an active goal. This file preserves the added requirements without incorrectly closing or replacing the unfinished goal.

## Acceptance gaps

| Requirement | Current evidence | Work required before acceptance |
|---|---|---|
| Express/static site on Vercel Functions | Existing server.js and Vercel routing, partial QA source upload | Complete isolated Preview and deployed browser checks. Preserve the Express app. |
| PostgreSQL as durable source of truth | Explicit Supabase store implemented. Real local PostgreSQL tests covered concurrent creation, stale writes, import rollback, restart and Express booking writes. The hosted QA Data API and independent PostgreSQL readback matched all four English/German mobile/desktop cash receipts. | Verify the isolated Vercel build with this database, back up and reconcile the deployed records, and run a production recovery rehearsal before switching live writes. |
| Supabase Auth and Google OAuth | No integration found in the Express tree during this review | Add verified sessions, own-booking access, RLS and guest ownership verification. Test unauthorized access and account linking. |
| Returning-customer discounts | No authenticated loyalty integration found | Owner instructed that loyalty remain disabled for launch. Keep the active percentage unset. Enable only after the business defines the rules and authenticated history, server-side eligibility and transactional redemption are verified. |
| Stripe hosted Checkout | Current supported flow uses embedded Payment Element. Old Checkout routes are retired. | Add the specified server-priced hosted flow with verified signatures, durable event deduplication and failure, expiry and refund state handling. Preserve pending owner confirmation. Do not revive insecure retired endpoints. |
| Brevo transactional delivery | Local dispatch uses Brevo for booking-request mail with a server-only key and per-channel acceptance records | Verify the sender, add remaining lifecycle templates and the PostgreSQL outbox with scheduled retries. Verify delivery separately from provider acceptance. |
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

The Redis-based Preview is a baseline for regression testing. It does not satisfy the new PostgreSQL, authentication, Brevo or conversational-booking requirements. No production migration, campaign or real customer contact is authorized by a QA deployment.
