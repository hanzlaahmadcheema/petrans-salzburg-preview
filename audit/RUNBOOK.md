# PETRANS release runbook

Architecture implementation is incomplete. Follow docs/PETRANS_ARCHITECTURE.md and audit/ARCHITECTURE-COMPLIANCE.md. Redis and Payment Element instructions below describe the historical QA baseline only. The approved design requires Supabase PostgreSQL/Auth, hosted Stripe Checkout, Brevo with a durable outbox, consent tracking and controlled Groq booking tools. Do not enable production checkout or notifications until those gaps are closed and verified.

Keep the registered domain on its current site while the launch gates are open. The commands below are for an authorized operator. No production deployment or DNS mutation was run during this audit. Authorized isolated QA branch pushes may create Preview deployments.

## 0. Critical environment distinction

The [supplied alias](evidence/vercel-deployment.json) was Production on the preview project at inspection. That project has the Next.js preset. Keep its Production and Preview scopes sandbox-only, with separate test databases, PETRANS_LIVE_MODE=false, NOTIFICATIONS_ENABLED=false and no production provider credentials. Vercel Preview settings alone will not change main's alias. Verify a newly authorized branch deployment first. Use a separately approved Express production project for the real domain, or isolate and retire the preview aliases before any production promotion. Framework Other and the correct root must be confirmed before building. Leave both Next and any existing coming-soon resources untouched.

## 1. Stripe account and key change

1. The Austrian business owner creates or controls the Stripe account, completes verification and selects the payout account. Collect legal name, confirmed registered address, tax or VAT number as applicable, IBAN and the representative's identification directly in Stripe. Keep these out of tickets, chat, Git and screenshots. Confirm test and live Dashboard access and account ownership before handover.
2. In Vercel, select the PETRANS project and open Settings → Environment Variables. Use separate Preview and Production scopes, never All Environments for Stripe, storage, owner access or mail. In Preview configure matching test STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY. Keep NOTIFICATIONS_ENABLED=false. Use the isolated preview database described below.
3. The QA branch now implements hosted Checkout Sessions; the retired Payment Element creation endpoint returns 410. In the intended Stripe sandbox, open Workbench → Webhooks → the PETRANS QA destination. Verify its endpoint is the stable isolated QA alias plus `/api/stripe/webhook`, not the production domain. Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `payment_intent.succeeded`, `charge.refunded`, `refund.updated` and `refund.failed`. Copy that destination's signing secret directly into Vercel **Preview** as `STRIPE_WEBHOOK_SECRET`; keep it out of chat/source/screenshots and never reuse a live destination secret. Save, then redeploy the authorized QA revision. GET `/api/stripe/config` must report `configured:true,mode:test`; inspect only those booleans/mode, not credentials. A configured flag proves presence/classification, not valid Stripe credentials or successful delivery. Confirm Dashboard account identity matches the keys and sandbox. The refund subscription changes have not been applied by this audit.
   - Keep customer-facing launch card payment disabled until the deployed hosted protocol passes: success, 3DS success/abandonment, decline and cash conversion, tampered fare, double-click/back/refresh, signed/replayed webhook, out-of-order refund and failed provider/storage calls. Record actual Checkout/PaymentIntent/event IDs, cents and booking state. Local fixture IDs are not provider evidence.
   - The refund handler observes refunds initiated by an authorized human in Stripe. The website and AI do not create refunds. Original fare remains unchanged; account history labels partial/full refunds, while the exact refunded amount is inspected in Stripe. Booking/driver status is never changed by payment or refund events. Explicit failed/expired webhook persistence and the complete lifecycle protocol remain acceptance gaps; do not label them complete. Never use live keys during QA.
4. Only after test acceptance and release authorization, the owner sets PETRANS_LIVE_MODE=true exclusively on the final production project and repeats setup in live mode using the client's account, production endpoint https://petranstaxisalzburg.com/api/stripe/webhook and matching production keys and signing secret in Production only. Use Stripe Dashboard to check the payout destination again. Redeploy the approved production revision with those settings. Verify configuration by mode and booleans only. Never use test cards on live checkout.
5. In a payment incident suspend new card attempts, keep the webhook and reconciliation credentials available for existing Checkout Sessions, and reconcile Stripe IDs against booking references before retrying. Do not confirm service based on payment. Keep the older app unavailable for payment while its simulator and unsigned webhook remain deployed.

## 2. Domain cutover and rollback

1. Record screenshots of the working coming-soon deployment, project, domain assignments, DNS provider, TTLs and all existing apex and www A, AAAA, CNAME and TXT records. Confirm which nameservers are authoritative. OVH as registrar alone does not establish DNS hosting.
2. After explicit cutover approval add petranstaxisalzburg.com and www.petranstaxisalzburg.com to the approved Express project. If Vercel already holds the domain on the coming-soon project, transfer the assignment in the dashboard only at cutover. Use Vercel's exact project-specific apex A and www CNAME values and any requested verification TXT. Change only the conflicting web records in the authoritative DNS zone. Preserve mail and unrelated TXT records. [Vercel domain setup](https://vercel.com/docs/domains/set-up-custom-domain).
3. Set www to a permanent redirect to the apex, preserving path and query. Redirect the prior public preview alias only after acceptance, retaining a separate protected test alias and webhook. Never redirect Stripe webhook POSTs to a different origin. Verify HTTPS issuance and the final URL for EN, DE, booking, images, robots and sitemap. Check that no production response carries preview noindex.

```sh
dig +short NS petranstaxisalzburg.com
dig +short A petranstaxisalzburg.com
dig +short CNAME www.petranstaxisalzburg.com
curl -IsS https://petranstaxisalzburg.com/
curl -IsS https://www.petranstaxisalzburg.com/de/booking.html
curl -fsS https://petranstaxisalzburg.com/api/health
curl -fsS https://petranstaxisalzburg.com/api/stripe/config | node -pe '(({mode,configured})=>({mode,configured}))(JSON.parse(require("fs").readFileSync(0)))'
```

4. If HTTPS, routing, payment, storage or notification reconciliation fails, stop taking new requests and restore the prior known safe deployment or coming-soon assignment. Restore the recorded DNS values if changed. Keep the paid revision's webhook available until every pending intent is reconciled. Do not roll back database data. Compare access logs and Stripe events for the incident window before reopening.

## 3. Email

DNS during this run returned mx1.hostinger.com priority 5 and mx2.hostinger.com priority 10, SPF `v=spf1 include:_spf.mail.hostinger.com ~all`, DMARC `v=DMARC1; p=none`, and three hostingermail DKIM CNAMEs. This proves published DNS only. Mailbox access, Brevo sender verification and message delivery remain unverified.

```sh
dig +short MX petranstaxisalzburg.com
dig +short TXT petranstaxisalzburg.com
dig +short TXT _dmarc.petranstaxisalzburg.com
for selector in a b c
do
  dig +short CNAME "hostingermail-$selector._domainkey.petranstaxisalzburg.com"
done
```

Compare each result with hPanel → Emails → Connect Domain and [Hostinger's manual setup](https://www.hostinger.com/support/8671319-set-up-a-domain-for-hostinger-email-manually/). Restore missing records using hPanel's current values. Maintain only one SPF policy per hostname. Verify the sending domain in Brevo using the exact DNS records shown for this account before enabling production mail. The owner should perform authorized inbound and outbound tests and inspect Authentication-Results for SPF, DKIM and DMARC alignment before tightening DMARC. Never change incoming MX to a transactional provider. Email requires production runtime, explicit live mode and the notifications switch. Do not enable it for sandbox QA. WhatsApp contact links open a draft, with no automated WhatsApp delivery.

## 4. Deployment, operations and sign-off

Use repository hanzlaahmadcheema/petrans-salzburg-preview. The currently inspected Vercel project root is ./; the root vercel.json builds website/server.js and allowlists website/public assets. Keep that root/config pairing unless the Vercel root is deliberately changed to website/, where website/vercel.json becomes active. The project dashboard still labels the preset Next.js; root vercel.json now sets framework:null, which Vercel documents as the per-deployment Other preset. Verify the fresh Preview build and API routes after this config change. Do not port or build the root Next.js app. Review the exact diff and exclude unrelated card assets from the deployment branch.

Configure the variables listed in [the example](../website/.env.example). For QA and production, set `PETRANS_BOOKING_STORE=supabase` and configure the isolated environment's `SUPABASE_URL` and server-only `SUPABASE_SECRET_KEY`; PostgreSQL is the durable source of truth. Upstash is optional and is not required by the current Supabase booking path. Add separate Upstash databases and credentials only if a measured temporary need (such as rate limiting or short-lived cache) is approved. The legacy Redis booking store is retained for migration/compatibility and must not be selected as a production source of truth. Generate `OWNER_API_TOKEN` with a password manager, at least 32 random characters. Never expose it in client code. Production email requires both `PETRANS_LIVE_MODE=true` and `NOTIFICATIONS_ENABLED=true`. Delivery requires `BREVO_API_KEY` and a verified sender before enabling `NOTIFICATIONS_ENABLED`. Set `GROQ_API_KEY` and `GROQ_MODEL` only after approving data handling. Keep QA and production databases, keys, and privacy/retention settings separate. Do not seed or copy real customers into QA.

Local development in an existing checkout with dependencies installed and isolated test variables only, using Node 22 or later:

```sh
cd website
node --test tests/launch-guards.test.js
PETRANS_DATA_DIR="$(mktemp -d)" NOTIFICATIONS_ENABLED=false node --env-file=.env server.js
```

Use a local .env containing test Stripe values only and no remote database, live mail or production credentials. npm start alone does not load .env. Do not run the legacy e2e suite against any shared environment. It expects accessible customer lists and older booking fields. Its optional PaymentIntent case requires PETRANS_TEST_INTENT=true and a test-only local server. Keep it off except during authorized isolated verification.

An authorized release operator should create a preview deployment of the reviewed revision. Verify the actual branch alias, config mode, storage persistence after a cold start, access controls and signed webhook retries before promotion. Require client sign-off on fare conflicts, legal texts, photos, claims, addresses, EN and DE flow, AI and cancellation terms. Document revision, timestamp, signer, evidence and previous known safe deployment. Obtain separate production and domain approval.

Owner operations use Stripe Dashboard → Payments and the authenticated recent bookings endpoint. On a trusted machine use an owner credential from a secret manager. This example filters out customer data.

```sh
curl -fsS -H "Authorization: Bearer $OWNER_API_TOKEN" https://petranstaxisalzburg.com/api/bookings | node -e 'const data=JSON.parse(require("fs").readFileSync(0)); console.table(data.bookings.map(b=>[b.reference,b.status,b.paymentStatus,b.pricing.grossTotal,b.notification?.status]))'
```

Respond manually via WhatsApp or email within 15–30 minutes. Payment does not imply acceptance. Monitor failed notification requests and unresolved card attempts on every shift. Each week reconcile EUR totals and booking references against Stripe, inspect webhook deliveries and Vercel errors, review email bounces, check backups and provider capacity, sample both languages, and repeat a preview search and checkout. A provider acceptance ID does not guarantee inbox delivery. The success webhook retries missing or incomplete notification processing when Stripe replays an event. Delivery uses the same provider idempotency keys. The current QA code claims a 60-second durable booking-row lease before sending; an in-progress error should be retried only after checking stored status/lease. It saves accepted channels separately and never intentionally resends an accepted channel. DELIVERY_INCOMPLETE carries nextAttemptAt as an operator hint, and the default-disabled recovery worker rechecks that time; no scheduler is configured yet. An uncertain accepted-but-unrecorded attempt needs provider reconciliation; do not blindly retry after the provider idempotency window. Monitor webhook failures and reconcile unresolved notifications before the provider retry or idempotency windows expire. An identical cash request retries missing or incomplete notification processing using the original record. A protected default-disabled recovery worker is now implemented; its hosted RPC and scheduler are not configured. Follow docs/PETRANS_NOTIFICATION_RECOVERY.md before enabling it. An authenticated owner confirmation editor remains unimplemented. After a cash request failure, preserve its request ID when retrying. Reconcile with the stored booking before changing any details, because changing details creates a new request.

If a customer-store or outbox parsing warning appears, preserve the original files and backups before accepting new CRM writes. The customer API returns 503 after detecting a corrupt store. The outbox reader reports an error. Neither treats malformed storage as an empty store. The fixed log message intentionally excludes file contents. Inspect affected data only through an authorized private operations channel.

For local customer-store recovery, stop the affected process after preserving its logs, copy the original file to restricted incident storage, and restore a verified backup or repair a copy. Validate that customers.json contains an object and notifications.json contains an array before replacement. Keep file permissions private. Restart the process and verify authenticated list and lookup before allowing customer writes. Never replace the original with an empty store to clear the error. These steps require operator approval and were not executed against real data. Deployed customer CRM durability remains a separate launch gate.

## PostgreSQL booking store

The QA project is petrans-preview-qa (wfzvevqoqjhcuqabzfae) in Frankfurt. Its initial booking schema has already been applied and its service-role RPC grants have been checked. Steps 1–2 below also document fresh-environment setup. The historic local fixtures and the connected academic project are outside that environment. Use synthetic records there. Keep real backups encrypted in restricted owner storage.

1. Run the local rehearsal from the repo root with PostgreSQL server binaries available.

   ```sh
   node --test website/tests/launch-guards.test.js website/tests/postgres-bookings.test.js
   ```

2. Review the exact target in the Supabase dashboard and check its plan, region, Data API settings and backups. Use a private psql service definition called `petrans_qa` with TLS certificate verification, a protected password file and the dashboard's connection details. Check for name collisions before running the initial schema. If any objects already exist, inspect them and the recorded migration version. The initial schema intentionally stops on a collision.

   ```sh
   psql 'service=petrans_qa' -X -v ON_ERROR_STOP=1 -c "select current_database(), current_user, to_regnamespace('petrans'), to_regprocedure('public.petrans_book(jsonb)');"
   psql 'service=petrans_qa' -X -v ON_ERROR_STOP=1 -f website/db/booking-store.sql
   ```

3. Keep the private `petrans` schema outside the exposed Data API schemas. The four invoker RPCs in `public` grant execution to `service_role`. Set `SUPABASE_URL` and the server-only `SUPABASE_SECRET_KEY` in the **isolated Preview**. Set `PETRANS_BOOKING_STORE=supabase`, `PETRANS_LIVE_MODE=false` and `NOTIFICATIONS_ENABLED=false` there. Verify the hosted RPCs, fake booking creation, retries, owner-only reads, payment updates and cold-start recovery before considering a live switch. Keep user authentication and customer access testing as separate gates. [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)

4. Before any real migration, identify the actual writer and freeze booking writes and payment processing during the cutover window. Preserve incoming Stripe events for replay. Obtain a complete consistent backup of booking records, request mappings, monthly counters and notification state. The recent-bookings API returns at most 100 records. A recent list cannot establish inventory completeness. Keep the source read-only through reconciliation. Verify a restore in an isolated environment.

5. Rehearse the following with synthetic data. The input files are a private JSON array of full booking objects and a JSON object mapping six-digit months to the last counter values. Use an empty object only for a source with no separate counters. Independently reconcile any request mappings held outside booking objects before producing the booking array. Preserve existing references, IDs, Stripe identifiers and payment states. Missing historic request IDs stay absent. Unresolved local times require owner review.

   ```sh
   umask 077
   stage_dir=$(mktemp -d)
   python3 - "$BOOKINGS_JSON" "$COUNTERS_JSON" "$stage_dir" <<'PY'
   import csv, json, pathlib, sys
   bookings, counters, dest = map(pathlib.Path, sys.argv[1:])
   with (dest / "bookings.csv").open("w", newline="") as target:
       writer = csv.writer(target)
       for booking in json.loads(bookings.read_text()):
           writer.writerow([json.dumps(booking, ensure_ascii=False)])
   with (dest / "counters.csv").open("w", newline="") as target:
       csv.writer(target).writerows(json.loads(counters.read_text()).items())
   PY
   psql 'service=petrans_qa' -X -v ON_ERROR_STOP=1 \
     -c 'create temporary table petrans_import(record jsonb not null); create temporary table petrans_import_counters(month text primary key, last_number bigint not null);' \
     -c "\\copy petrans_import from '$stage_dir/bookings.csv' with (format csv)" \
     -c "\\copy petrans_import_counters from '$stage_dir/counters.csv' with (format csv)" \
     -f website/db/import-bookings.sql \
     -c "select record->>'paymentStatus' as payment_status, count(*),sum(total_cents),count(stripe_intent) from petrans.bookings where imported group by 1 order by 1;"
   ```

6. Compare counts, per-state totals in cents, unique references, Stripe IDs, original record contents and reference counter high-water marks against the independent source export. Replay the same batch and confirm no changes. Discrepancies block switching writers. For an empty new installation, skip import. The script rejects an accidentally empty batch. Dispose of private staging files under the owner's retention procedure.

7. For rollback before opening the new writer, return to the previous deployment and storage selection. After accepting writes into PostgreSQL, freeze writes again and reconcile the PostgreSQL delta, payments and outstanding provider events before enabling the previous writer. Simply switching the environment variable back at that point would lose visibility of new bookings. Keep a single authoritative writer throughout.

Local testing exercised PostgreSQL 18 on a private Unix socket with synthetic roles and a transport fixture. Hosted gateway access, account ownership, backups and production migration are separate verification gates. Notification status in a booking row is available to the owner through the recent notification endpoint. A durable delivery queue with a scheduler is still required.

The synthetic backup rehearsal used pg_dump custom format and pg_restore --single-transaction into a separate empty database. Booking document digests, counts, summed cents and monthly counters matched. [Local restore evidence](evidence/postgres-restore.txt).

The QA pooler required the Supabase root CA for hostname verification. Download the certificate from Database Settings → SSL configuration in the target dashboard and set sslrootcert in the private psql service definition. [Supabase SSL configuration](https://supabase.com/docs/guides/platform/ssl-enforcement).

## Static assets build

From website/, run npm ci then npm run build:css after changing utility classes in HTML/JS or the centralized theme. Commit public/tailwind.css with the source change; the legacy Vercel function build serves this committed artifact. The static-assets test compares a clean temporary build byte-for-byte. Fonts are served locally under public/fonts with included licenses and SOURCES.json; do not replace them without reviewing license/provenance. The production browser must request /tailwind.css and local fonts successfully and make no cdn.tailwindcss.com or Google Fonts requests. Verify representative EN/DE/mobile layouts after deployment; a successful build alone is not UI acceptance.


## Function storage control

The root and website-root configurations emit `public/images`, `public/card`, `public/logo` and `public/fonts` as CDN assets, excluding the same directories from the Node function. URLs remain unchanged. HTML, API routes and `public/vienna-time.js` remain in Express. Before approving a release, compare Deployment → Resources function size with the 69.1 MB baseline and browse representative images, font loads, card PDF, EN/DE booking and API responses. Roll back the QA configuration if any asset is missing.

The root ignored-build command compares VERCEL_GIT_PREVIOUS_SHA (previous successful project/branch deployment) with the pushed commit. It skips documentation-only changes; missing/unknown history, code changes, and same-SHA manual environment redeploys build. Do not replace this with HEAD^: a code-plus-documentation multi-commit push would be incorrectly skipped.

Review retention for this project only after preserving current production, current branch alias, a verified rollback and evidence-dependent deployments. Obtain explicit owner approval for deletion/retention changes; never apply team-wide cleanup to unrelated projects. Function storage counts retained bundles even without traffic. Vercel's metric is accrued GB-month using daily maxima, so deleting historical bundles does not erase already accrued usage or guarantee an immediate meter drop. See [deployment storage](https://vercel.com/docs/deployment-storage). No deployment deletion or paid plan change has been performed.

BrowserOS/Vercel readback on 17 Dec 2026: project `petrans-salzburg-preview` uses the Hobby account; last-30-day Usage showed Functions Storage 8.45 GB/10 GB and Deployment Storage 1.34 GB/10 GB. The inspected function bundle is 1.21 MB. The owner approved a project-only retention policy on WhatsApp. BrowserOS saved and reloaded Canceled 1 day, Errored 1 week, Pre-Production 1 week, Production 30 days. This may automatically prune older non-production previews; no manual deletion, team-wide policy, plan change or production deployment was performed. The usage meter may not fall immediately because it reports the selected usage period rather than a direct file inventory. Evidence: [fresh usage](evidence/vercel-functions-storage-2026-12-17-live.jpg), [saved retention policy](evidence/vercel-retention-policy-2026-12-17.jpg), [policy record](evidence/vercel-retention-policy-2026-12-17.json).
