# PETRANS database migrations

`migrations.json` is the authoritative order. `migrate.js` applies each SQL file transactionally, records its SHA-256 in `public.petrans_schema_migrations`, serializes runners with a PostgreSQL advisory lock, and rejects a changed checksum after application. Migration files must not include their own `BEGIN` or `COMMIT`.

## Apply to a fresh, isolated database

1. Verify the database/project identity and connection target before connecting.
2. Use a protected libpq service definition (`PGSERVICE`) with TLS verification, or standard `PG*` connection variables. Do not pass a password in a command argument.
3. Ensure the Supabase roles `anon`, `authenticated`, `service_role` and Auth objects such as `auth.users` exist. A plain local PostgreSQL test fixture must create these first.
4. From the repository root run:

   ```sh
   node website/db/migrate.js
   ```

The runner prints only migration versions and outcomes. Matching applied migrations are skipped; edited applied migrations stop with a checksum mismatch. A failed migration transaction leaves no history row for that migration and may be retried after fixing the cause.

## Existing databases

This sequence is designed for an empty database. Do not run it against QA or Production databases that already contain PETRANS objects but no migration ledger: the baseline deliberately fails rather than silently claiming existing schema. First verify the exact deployed schema and compare every object against the chain. A project-specific baseline-adoption migration/history entry must be prepared and reviewed before any existing target is managed with this runner. Never mark versions applied based only on a table-name check.

The migration runner never reads `website/db/import-bookings.sql`, any local data directory, a remote QA project, or booking exports. Data import is a separate owner-approved operation; schema setup does not copy QA data.

## Ordered chain

1. `202612140001_booking_store.sql` — private booking schema and service-only booking RPCs, intentionally without the later Checkout Session generated column.
2. `20261216_stripe_checkout_sessions.sql` — unique Checkout Session reference and update allowlist.
3. `20261218_notification_due_queue.sql` — service-only due-notification lookup.
4. `20261218_lifecycle_notification_outbox.sql` — event-specific notification retry lookup/update behavior.
5. `20261218_marketing_consent.sql` — service-only consent ledger and token RPCs.
6. `20261218_booking_storage_health.sql` — service-only readiness RPC.
7. `202612190001_account_ownership.sql` — account profiles, ownership links, RLS policies and service-only account RPCs.

The old `booking-store.sql` path is a psql include for local compatibility. `PETRANS_ACCOUNT_SCHEMA_PROPOSAL.sql` is now a comment-only historical pointer. Use this runner and the manifest for new database setup.
