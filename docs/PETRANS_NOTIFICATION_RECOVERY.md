# Notification recovery — implementation and release gate

The durable Supabase booking row now holds request and lifecycle email jobs in event-scoped `notification` and `notificationEvents` state, with channel outcomes, provider IDs, retry time and compare-and-swap leases. Request acknowledgements and owner alerts are separate from payment, owner acceptance and owner cancellation messages. Successful Stripe payments still need owner confirmation; the payment receipt says so. No Redis TTL or process-local lock is authoritative. The worker processes one stored booking reference per invocation and rechecks payment status, due time, accepted channels and active leases. It never creates a booking.

GET/POST `/api/internal/notifications/retry` requires either `NOTIFICATION_RETRY_TOKEN` or Vercel `CRON_SECRET` (at least 32 random characters), rate limiting, `NOTIFICATION_RETRIES_ENABLED=true`, `NOTIFICATIONS_ENABLED=true`, live release mode, Supabase storage and the Brevo key. POST accepts only `{}`; arbitrary references/query parameters are rejected. Responses contain counts, not customer data or credentials. Failure/reconciliation-required returns 503 so monitoring can alert.

Provider acceptance is saved per channel. Explicit safe rejections can be retried with the same provider idempotency key and backoff hints; ambiguous timeouts, unknown acceptance, expired in-flight leases or five failed attempts become RECONCILIATION_REQUIRED. They must not be blindly resent. Inspect Brevo and the private booking state before any corrective action. Provider acceptance does not prove inbox delivery.

## Database and scheduler gate

`website/db/migrations/20261218_notification_due_queue.sql` adds a service-only, security-invoker due-reference query to the existing schema. It was applied to the dedicated `petrans-preview-qa` Supabase project on 18 December 2026; no production database was changed. BrowserOS verified `SECURITY INVOKER`, an empty `search_path`, `service_role` execution only, and a service-role query returning zero eligible jobs. The isolated PostgreSQL suite covers oldest-due selection and denial of anon/authenticated execution. Evidence: `audit/evidence/qa-notification-retry-rpc-verified-2026-12-18.json` and the linked screenshot. `docs/PETRANS_NOTIFICATION_RETRY_PROPOSAL.sql` is retained as historical review material and is no longer the migration source.

Keep recovery and notifications disabled in the current shared QA environment. BrowserOS freshly opened the retry endpoint and received HTTP 503 with `Notification recovery is unavailable.` The Vercel environment-variable page listed no `NOTIFICATION_RETRY_TOKEN`, `CRON_SECRET`, `NOTIFICATION_RETRIES_ENABLED`, or `BREVO_API_KEY`; no values were revealed. The source returns this 503 when neither token has a configured value of at least 32 characters. No scheduler is configured. The project dashboard identifies the Vercel plan as Hobby. Vercel Schedules are currently in beta, can run every 15 minutes on Hobby with a 1–15 minute jitter window, and may run in Preview environments. Path schedules use POST by default, require `CRON_SECRET`, and do not retry failed invocations. The route now accepts `CRON_SECRET` as well as the dedicated token. Do not add a static schedule until both Preview and Production have safe environment gates and the intended secret, since static schedules can also run in Preview. Monitor Vercel schedule history and alert on non-2xx responses. See [Vercel Schedules](https://vercel.com/docs/schedules) and [path-target authentication/retry behavior](https://vercel.com/docs/schedules/handle-runs). Real owner/client notifications remain prohibited during this audit. [BrowserOS/API and environment evidence](../audit/evidence/qa-notification-recovery-503-2026-12-18.json) · [sanitized Vercel environment list](../audit/evidence/vercel-preview-notification-env-list-2026-12-18.jpg).

After production release authorization, schema/sender acceptance and a separate production database, add this entry to the root `vercel.json` and set a random 32+ character `CRON_SECRET` separately in Preview and Production. Vercel sends `Authorization: Bearer <CRON_SECRET>` to the path. Never put the secret in a URL, Git or logs. The route handles one eligible job per invocation. This static schedule is intentionally not present yet; adding it before safe environment configuration would create failing Preview runs. For an authorized trusted operator, this equivalent manual check returns only counts:

```json
"schedules": {
  "notification-recovery": {
    "schedule": "*/15 * * * *",
    "path": "/api/internal/notifications/retry",
    "requestMethod": "POST"
  }
}
```

Vercel path schedules do not retry failed invocations; monitor schedule history and alert on non-2xx results. Keep retries and notifications disabled in Preview. Enable them only in the approved Production environment after sender/DNS and safe delivery checks pass.

```sh
curl --fail-with-body --silent --show-error --max-time 55 \
  -H "Authorization: Bearer $NOTIFICATION_RETRY_TOKEN" \
  -H 'Content-Type: application/json' --data '{}' \
  https://petranstaxisalzburg.com/api/internal/notifications/retry
```

This command is for a separately authorized production operator; it was not executed by the audit. Enable notifications/recovery only after the full lifecycle templates, monitoring and sender/domain gates pass. Do not mix QA cash bookings into production. Rollback: disable the scheduler and NOTIFICATION_RETRIES_ENABLED; preserve all booking/outcome/provider IDs. Do not delete queue data or turn uncertain sends back into pending without provider reconciliation.

Workspace implementation includes English/German lifecycle templates, event-specific durable booking-row state, provider idempotency per event/channel, retry/reconciliation states, and Brevo sandbox drop-mode. The accepted 43-test suite and authenticated SQL Editor migration checks cover persistence and duplicate prevention; later changes were tested separately as noted in the current acceptance report. The lifecycle, marketing-consent and retry migrations are applied to the dedicated PETRANS QA project, with synthetic booking/outbox and consent/unsubscribe readback. The storage-health migration's function is present remotely: `SECURITY INVOKER`, empty `search_path`, and execute granted only to `service_role`. The current isolated Preview `/api/health` reports `bookingStorage: READY`. An earlier direct PostgreSQL attempt failed because the runner could not reach the network; that historical failure did not prevent use of the authenticated SQL Editor and does not imply the migration is still pending. Actual delivery remains disabled pending an owner-provided controlled recipient and approval for one labelled message; no scheduler or live delivery was enabled.
