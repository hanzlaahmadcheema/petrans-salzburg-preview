# PETRANS customer accounts — implementation boundary

This extends the Express product under website/. Guest booking stays available. Loyalty remains disabled by owner decision.

## Current hosted QA state — 16 December 2026

Owner WhatsApp approval APPROVE QA ACCOUNTS arrived at 13:18:23 UTC. The reviewed schema was applied to **wfzvevqoqjhcuqabzfae only**, through BrowserOS SQL Editor because the connector denied SQL/advisor access. Both new tables have RLS; anonymous profile reads and customer verified-email edits are denied; all four functions are SECURITY INVOKER with empty search_path and execution limited to service_role. Existing bookings stayed at 23 and their aggregate digest was unchanged. No account rows were created and accounts remain disabled. [Readback](../audit/evidence/account-schema-qa-verification.json), [permissions screenshot](../audit/evidence/account-schema-qa-permissions-browser.jpg).

Refreshed Security Advisor: zero errors, two warnings about public/signed-in execution of the pre-existing SECURITY DEFINER function public.rls_auto_enable(), plus two information suggestions not yet inspected. That function is outside the new account schema; inspect its definition and event-trigger usage before proposing a targeted privilege fix. Do not call the database security-clean. OAuth, deployed authenticated RLS/account separation and Data API acceptance remain incomplete. No production schema or application enablement changed. Historical local-only statements below describe the earlier stage; this section records the current hosted boundary.

## Implemented session boundary

`GET /api/account/session` requires a Bearer token, calls the configured Supabase Auth `/auth/v1/user` endpoint, and returns only verified user ID, email and confirmation time. It rejects anonymous/unconfirmed identities, malformed credentials and provider failures. It does not authorize from decoded browser claims or editable user metadata. The endpoint is rate limited and has the existing API no-store headers. No token, provider response or credential is logged.

Set `SUPABASE_URL` and the public `SUPABASE_PUBLISHABLE_KEY` in the selected environment. A secret key is never accepted as the publishable key. Existing server-only booking credentials are separate. Missing auth configuration fails closed; it does not affect guest booking.

The profile, history and linking API handlers are disabled unless `PETRANS_ACCOUNTS_ENABLED=true`. Keep that setting false until schema/OAuth acceptance passes. English `/account.html` and German `/de/account.html` provide Google PKCE sign-in, profile editing, paginated history and local/remote sign-out handling. Unconfigured accounts show guest/contact alternatives and hide sign-in. They are not linked from the main guest flow yet. These components do not close the architecture account requirement.

## Account API contract

- `POST /api/account/profile`: accepts only optional `fullName` and `phoneNumber`; verified identity/email come from the Auth server. Returns a whitelisted profile.
- `GET /api/account/bookings?cursor=...`: returns up to 20 whitelisted own-booking summaries and an opaque continuation cursor. Uses a bounded 21-row keyset query and never scans the owner's recent-booking list.
- `POST /api/account/link-booking`: accepts only `reference`, requires private receipt proof in `X-Booking-Token`, and delegates verified-email/ownership checks to the service-only transactional RPC. Incorrect proof gives a generic failure; it does not reveal another booking.
- All routes verify the session, rate limit requests, return `no-store`, and report storage failures. Profiles/history/linking return an explicit guest-booking fallback while disabled.

The RPC adapter expects the review draft's function signatures. No account request should be enabled against an unprepared database. Provider/API tests use injected fixtures; the SQL proposal now also passes the disposable local PostgreSQL checks described below. Hosted Supabase/Auth/browser acceptance remains pending.

## Receipt linking implementation

Completed booking confirmations now retain minimal private proof in the current tab's sessionStorage through booking-proof.js (up to 24 hours, removed when the tab session ends). No token is put into a URL, localStorage or displayed form. The authenticated account page asks for the public reference, reads the private proof from that tab, then sends the explicit link request. The server checks verified identity and the database function checks email/proof and exclusive ownership. Successful linking clears the tab's proof and refreshes history. Missing proof directs the guest to their original booking tab or PETRANS; it does not infer ownership or silently link by email.

The feature remains disabled and this path has not passed a real authenticated database/browser test. Existing older receipts without retained proof need an approved ownership-recovery process. The server now verifies an optional booking Authorization header and routes authenticated requests through the proposed service-only `petrans_account_book` RPC. Its draft creates the booking and ownership in one transaction; replay of an existing guest request ID cannot claim ownership. Guest requests without credentials keep the existing store path. Invalid/expired credentials never silently fall back to guest booking. The account schema and RPCs were applied only to the isolated hosted QA project after owner approval on 16 December 2026; the account-booking RPC has disposable local PostgreSQL coverage and accounts remain disabled; the EN/DE booking browser now offers an unchecked account-saving choice only when a tab has account session material, verifies that session through the server, and attaches its bearer token only after explicit selection. Guest requests keep their previous idempotency scope; authenticated requests use a separate verified-account scope. Expired sessions require reauthentication or an explicit guest choice. Cash conversion retains the existing booking ownership rather than relinking it. Real authenticated booking acceptance remains incomplete.

## Ownership model to implement

1. Use Google OAuth through Supabase with PKCE and an exact allowed callback URL per environment. Never put access/refresh tokens into URLs, analytics, reports or logs.
2. Verify the session on the server for every customer operation. New authenticated bookings receive the verified user ID from the server, overriding any client owner field.
3. Keep a customer profile keyed by the verified Supabase user ID. Use row-level security for own-profile access and keep booking/payment storage private.
4. Query owned bookings by that stable user ID with bounded pagination; never filter only the latest 100 owner records in memory.
5. Existing guest bookings require an explicit linking action, verified account email matching the booking, and proof from the private booking token or a separately delivered ownership challenge. A typed email, booking reference, or an editable profile claim is insufficient.
6. The customer API returns a whitelist of trip, pricing, payment and pending-owner status fields. Never return internal booking tokens, provider secrets, notification data, other customer contact details or owner-only notes.
7. Signing out clears browser session material and removes private account data from the page. Failed/expired sessions have a clear sign-in retry and guest booking fallback.

## Remaining configuration and verification

- [Account schema review draft](PETRANS_ACCOUNT_SCHEMA_PROPOSAL.sql) is prepared with grants, RLS, constraints and a non-destructive disable-first rollback. Its reviewed schema is applied only to dedicated QA project `wfzvevqoqjhcuqabzfae`; it is not applied to production. The Supabase CLI was unavailable when the hosted QA schema was applied through BrowserOS SQL Editor; see the dated QA readback above.
- Browser-verify EN/DE account pages and callback handling. Keep the guest flow free of nonfunctional sign-in controls; add navigation after account acceptance.
- Owner configures the Google OAuth client and consent screen in the intended business project, then enables it in the dedicated Supabase QA project. Keep its secret out of chat/source control.
- Verify Google sign-in, sign-out, expired/revoked tokens, account separation, guest linking, pagination and private-data caching in BrowserOS on isolated Preview. Do not use real customer accounts or send external email during this audit.

## Local SQL verification — 16 December 2026

`node --test website/tests/postgres-accounts.test.js` creates a fresh PostgreSQL 18 cluster with Unix sockets only, fake Auth users/roles and a minimal `auth.uid()` fixture, applies the existing booking schema and this account proposal, then stops that cluster. It never uses hosted credentials or connects to Supabase. The first run reproduced an ownership primary-key violation when replaying an identical signed-in booking. The draft now returns an already-owned booking for the same verified owner and still rejects a different owner's claim. A second run passed all six reported tests (parent plus five subtests). The final combined account suite, including a strengthened nonempty second-page assertion, passed 15 tests with zero failures or skips.

The checks exercise real table/column grants and RLS: no anonymous profile access or customer private-booking access; service RPCs denied to anonymous/authenticated roles; own-profile read/edit with cross-account rows hidden and verified-email/user-ID edits rejected; wrong receipt proof and email mismatch rejected; concurrent claims yield exactly one owner; same-owner linking and request retries are idempotent; guest request replay cannot implicitly claim ownership; history has bounded keyset pages and omits private IDs/customer/notification fields; deleting an Auth user with history is rejected by the foreign key. This is database evidence, not proof of Google sign-in, actual Supabase JWT behavior, Data API grants, deployed RLS advisors or BrowserOS account separation. Hosted QA schema application is verified separately in the readback linked above. Accounts remain disabled.

## Schema verification gate

The proposal has been applied to isolated hosted QA with owner approval. Continue with OAuth and BrowserOS identity/ownership acceptance, inspect remaining Security Advisor warnings, and verify actual Data API behavior before enabling accounts. Local fake Auth roles do not certify the hosted Auth/Data API boundary. No production schema change has been made.

## Documentation checked on 16 December 2026

- [Supabase changelog](https://supabase.com/changelog.md): reviewed relevant Auth/API changes; Node 20 SDK support and custom SMTP changes matter if those integrations are added. No SDK is installed by this session foundation.
- [getUser verification](https://supabase.com/docs/reference/javascript/auth-getuser): authenticated identity comes from the Auth server.
- [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
- [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
- [Supabase Auth OpenAPI](https://github.com/supabase/auth/blob/master/openapi.yaml): authorize parameters, s256 challenge and `grant_type=pkce` token exchange.

## OAuth deployment runbook

1. In the PETRANS-owned Google Cloud project, configure the consent screen with verified brand/contact details and only owner-approved QA tester accounts. Do not use or edit the academic portal's Google project.
2. Create a Web application OAuth client. In Authorized redirect URIs, copy the exact callback shown in Supabase Dashboard → Authentication → Sign In / Providers → Google for project `wfzvevqoqjhcuqabzfae` (expected format: `https://wfzvevqoqjhcuqabzfae.supabase.co/auth/v1/callback`). The Dashboard value is authoritative; compare it character-for-character.
3. In Authorized JavaScript origins, add `https://petrans-salzburg-preview-hanzla-ahmads-projects.vercel.app`. Add `https://petranstaxisalzburg.com` only after domain cutover approval. Do not add wildcard origins or Vercel production aliases.
4. Enter the OAuth client ID and secret in the dedicated PETRANS Supabase QA Google provider. In Authentication → URL Configuration, set the QA site URL and allow only `https://petrans-salzburg-preview-hanzla-ahmads-projects.vercel.app/account.html` and `/de/account.html`. Add final-domain URLs only after owner approval.
5. Set `SUPABASE_URL=https://wfzvevqoqjhcuqabzfae.supabase.co` and that project's public `SUPABASE_PUBLISHABLE_KEY` in Vercel Preview only. Keep service credentials server-side and Google client secrets out of the repository and client/build variables. Keep `PETRANS_ACCOUNTS_ENABLED=false` until provider configuration and QA acceptance pass.
4. After approval and database verification, enable the account feature in isolated QA and redeploy. Test real Google sign-in with an explicitly authorized QA identity, cancellation, wrong/expired state, expired tokens, sign-out and cross-account separation. No real customer account should be used by the audit agent.
5. PKCE verifier/state live only in the initiating tab's sessionStorage and expire after ten minutes. Callback code/state are removed from the URL before exchange. The app stores only access token/expiry in sessionStorage, discards refresh/provider tokens, and requires sign-in again after expiry. Server authorization always calls Supabase Auth.
6. On sign-out, the page immediately clears account data and browser session material, then attempts provider `logout?scope=local`. If that fails it explicitly reports that remote sign-out was not verified. Test this failure mode and token expiry; do not claim immediate invalidation of all already-issued JWTs.

### Owner configuration checklist

- [ ] Confirm the PETRANS Google Cloud project and approved QA tester email(s).
- [ ] Create the Web OAuth client with the callback and origins above.
- [ ] Enable that Google provider in the dedicated PETRANS Supabase QA project.
- [ ] Add its public key to Vercel Preview; do not touch the academic project.
- [ ] Run BrowserOS sign-in, sign-out, cancellation, expiry and cross-account tests before enabling accounts.
- [ ] Production credentials and domain remain off until separate production approval.
