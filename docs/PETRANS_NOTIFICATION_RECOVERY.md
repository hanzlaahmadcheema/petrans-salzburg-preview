# Notification recovery — implementation and release gate

The existing Supabase booking row holds each request-mail job, channel outcomes and a compare-and-swap lease. No Redis TTL or process-local lock is authoritative. The worker processes one stored booking reference per invocation and rechecks payment status, due time, accepted channels and active leases. It never creates a booking. Card test-mode, unpaid card, refunded, NOT_SENT QA and already accepted records are excluded.

GET/POST `/api/internal/notifications/retry` requires a dedicated `NOTIFICATION_RETRY_TOKEN` (at least 32 random characters), rate limiting, `NOTIFICATION_RETRIES_ENABLED=true`, `NOTIFICATIONS_ENABLED=true`, live release mode, Supabase storage and the Brevo key. POST accepts only `{}`; arbitrary references/query parameters are rejected. Responses contain counts, not customer data or credentials. Failure/reconciliation-required returns 503 so monitoring can alert.

Provider acceptance is saved per channel. Explicit safe rejections can be retried with the same provider idempotency key and backoff hints; ambiguous timeouts, unknown acceptance, expired in-flight leases or five failed attempts become RECONCILIATION_REQUIRED. They must not be blindly resent. Inspect Brevo and the private booking state before any corrective action. Provider acceptance does not prove inbox delivery.

## Database and scheduler gate

`docs/PETRANS_NOTIFICATION_RETRY_PROPOSAL.sql` is a review draft, not a deployed migration. It adds a service-only, security-invoker due-reference query to the existing schema. It passed the isolated local PostgreSQL suite, including oldest-due selection and denial of anon/authenticated execution. It has NOT been applied to hosted QA/production. Obtain explicit migration approval, generate the migration through the project Supabase workflow, test grants/RLS and persistence in QA, then review before production.

Keep recovery and notifications disabled in the current shared QA environment. No scheduler is configured. Select an approved managed scheduler that can send the dedicated Authorization header and monitor non-2xx responses. Confirm its current plan/cadence limits before choosing a schedule; do not assume Vercel Hobby supports frequent execution. A five-minute cadence with one booking per call is a proposed operational setting, not an enabled job. Use isolated synthetic data and a provider fixture for QA. Real owner/client notifications remain prohibited during this audit.

After production release authorization, schema/sender acceptance and a separate production database, configure the scheduler to GET the production endpoint with `Authorization: Bearer <dedicated recovery token>`; keep the token in the scheduler secret store. Do not put it in the URL, Git or logs. For an authorized trusted operator, this equivalent manual check returns only counts:

```sh
curl --fail-with-body --silent --show-error --max-time 55 \
  -H "Authorization: Bearer $NOTIFICATION_RETRY_TOKEN" \
  -H 'Content-Type: application/json' --data '{}' \
  https://petranstaxisalzburg.com/api/internal/notifications/retry
```

This command is for a separately authorized production operator; it was not executed by the audit. Enable notifications/recovery only after the full lifecycle templates, monitoring and sender/domain gates pass. Do not mix QA cash bookings into production. Rollback: disable the scheduler and NOTIFICATION_RETRIES_ENABLED; preserve all booking/outcome/provider IDs. Do not delete queue data or turn uncertain sends back into pending without provider reconciliation.

Remaining acceptance: hosted SQL application/verification, a chosen scheduler with alerts, actual permitted delivery/inbox tests, lifecycle templates beyond the request acknowledgment, sender DNS, and the manual-reconciliation operating procedure. This is not a completed notification subsystem.
