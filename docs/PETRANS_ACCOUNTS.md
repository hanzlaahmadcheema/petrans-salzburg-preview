# PETRANS customer accounts — implementation boundary

This extends the Express product under website/. Guest booking stays available. Loyalty remains disabled by owner decision.

## Implemented session boundary

`GET /api/account/session` requires a Bearer token, calls the configured Supabase Auth `/auth/v1/user` endpoint, and returns only verified user ID, email and confirmation time. It rejects anonymous/unconfirmed identities, malformed credentials and provider failures. It does not authorize from decoded browser claims or editable user metadata. The endpoint is rate limited and has the existing API no-store headers. No token, provider response or credential is logged.

Set `SUPABASE_URL` and the public `SUPABASE_PUBLISHABLE_KEY` in the selected environment. A secret key is never accepted as the publishable key. Existing server-only booking credentials are separate. Missing auth configuration fails closed; it does not affect guest booking.

The profile, history and linking API handlers are also implemented but disabled unless `PETRANS_ACCOUNTS_ENABLED=true`. Keep that setting false until the schema and OAuth acceptance checks pass. There is no customer login UI yet. These components do not close the architecture account requirement.

## Account API contract

- `POST /api/account/profile`: accepts only optional `fullName` and `phoneNumber`; verified identity/email come from the Auth server. Returns a whitelisted profile.
- `GET /api/account/bookings?cursor=...`: returns up to 20 whitelisted own-booking summaries and an opaque continuation cursor. Uses a bounded 21-row keyset query and never scans the owner's recent-booking list.
- `POST /api/account/link-booking`: accepts only `reference`, requires private receipt proof in `X-Booking-Token`, and delegates verified-email/ownership checks to the service-only transactional RPC. Incorrect proof gives a generic failure; it does not reveal another booking.
- All routes verify the session, rate limit requests, return `no-store`, and report storage failures. Profiles/history/linking return an explicit guest-booking fallback while disabled.

The RPC adapter expects the review draft's function signatures. No account request should be enabled against an unprepared database. Tests use injected providers/stores only; real database/RLS acceptance is still pending.

## Ownership model to implement

1. Use Google OAuth through Supabase with PKCE and an exact allowed callback URL per environment. Never put access/refresh tokens into URLs, analytics, reports or logs.
2. Verify the session on the server for every customer operation. New authenticated bookings receive the verified user ID from the server, overriding any client owner field.
3. Keep a customer profile keyed by the verified Supabase user ID. Use row-level security for own-profile access and keep booking/payment storage private.
4. Query owned bookings by that stable user ID with bounded pagination; never filter only the latest 100 owner records in memory.
5. Existing guest bookings require an explicit linking action, verified account email matching the booking, and proof from the private booking token or a separately delivered ownership challenge. A typed email, booking reference, or an editable profile claim is insufficient.
6. The customer API returns a whitelist of trip, pricing, payment and pending-owner status fields. Never return internal booking tokens, provider secrets, notification data, other customer contact details or owner-only notes.
7. Signing out clears browser session material and removes private account data from the page. Failed/expired sessions have a clear sign-in retry and guest booking fallback.

## Remaining configuration and verification

- [Account schema review draft](PETRANS_ACCOUNT_SCHEMA_PROPOSAL.sql) is prepared with grants, RLS, constraints and a non-destructive disable-first rollback. It is not a migration and has not been applied. The Supabase CLI is unavailable in this workspace; generate the eventual migration with the CLI after review, as required by the Supabase skill.
- Implement EN/DE account pages and callback handling in the existing theme. Do not add a nonfunctional sign-in button to the booking flow.
- Owner configures the Google OAuth client and consent screen in the intended business project, then enables it in the dedicated Supabase QA project. Keep its secret out of chat/source control.
- Verify Google sign-in, sign-out, expired/revoked tokens, account separation, guest linking, pagination and private-data caching in BrowserOS on isolated Preview. Do not use real customer accounts or send external email during this audit.

## Schema verification gate

Before applying the proposal, review permissions with the current Supabase roles and run it only in an approved isolated database. Required proofs: anonymous users cannot read/write either table or execute service functions; customer A cannot read/update B; customers cannot alter verified email or ownership; a wrong private receipt token and an email mismatch cannot link a guest record; concurrent claims cannot transfer ownership; same-owner retries are idempotent; pagination neither leaks another account nor returns private booking IDs; deleting an auth user cannot silently remove booking history. Run Supabase security advisors and inspect grants/RLS after application. The SQL is currently unexecuted and unverified; whitespace checks are not SQL verification.

## Documentation checked on 16 December 2026

- [Supabase changelog](https://supabase.com/changelog.md): reviewed relevant Auth/API changes; Node 20 SDK support and custom SMTP changes matter if those integrations are added. No SDK is installed by this session foundation.
- [getUser verification](https://supabase.com/docs/reference/javascript/auth-getuser): authenticated identity comes from the Auth server.
- [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
- [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
