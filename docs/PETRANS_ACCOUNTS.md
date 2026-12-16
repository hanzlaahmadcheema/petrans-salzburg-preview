# PETRANS customer accounts — implementation boundary

This extends the Express product under website/. Guest booking stays available. Loyalty remains disabled by owner decision.

## Implemented session boundary

`GET /api/account/session` requires a Bearer token, calls the configured Supabase Auth `/auth/v1/user` endpoint, and returns only verified user ID, email and confirmation time. It rejects anonymous/unconfirmed identities, malformed credentials and provider failures. It does not authorize from decoded browser claims or editable user metadata. The endpoint is rate limited and has the existing API no-store headers. No token, provider response or credential is logged.

Set `SUPABASE_URL` and the public `SUPABASE_PUBLISHABLE_KEY` in the selected environment. A secret key is never accepted as the publishable key. Existing server-only booking credentials are separate. Missing auth configuration fails closed; it does not affect guest booking.

This is a session foundation only. There is no customer login UI or booking access endpoint yet. It does not close the architecture account requirement.

## Ownership model to implement

1. Use Google OAuth through Supabase with PKCE and an exact allowed callback URL per environment. Never put access/refresh tokens into URLs, analytics, reports or logs.
2. Verify the session on the server for every customer operation. New authenticated bookings receive the verified user ID from the server, overriding any client owner field.
3. Keep a customer profile keyed by the verified Supabase user ID. Use row-level security for own-profile access and keep booking/payment storage private.
4. Query owned bookings by that stable user ID with bounded pagination; never filter only the latest 100 owner records in memory.
5. Existing guest bookings require an explicit linking action, verified account email matching the booking, and proof from the private booking token or a separately delivered ownership challenge. A typed email, booking reference, or an editable profile claim is insufficient.
6. The customer API returns a whitelist of trip, pricing, payment and pending-owner status fields. Never return internal booking tokens, provider secrets, notification data, other customer contact details or owner-only notes.
7. Signing out clears browser session material and removes private account data from the page. Failed/expired sessions have a clear sign-in retry and guest booking fallback.

## Remaining configuration and verification

- Prepare a reviewable profile/booking-ownership schema with grants, RLS, constraints and rollback before requesting the required migration approval. No account migration has been run.
- Implement EN/DE account pages and callback handling in the existing theme. Do not add a nonfunctional sign-in button to the booking flow.
- Owner configures the Google OAuth client and consent screen in the intended business project, then enables it in the dedicated Supabase QA project. Keep its secret out of chat/source control.
- Verify Google sign-in, sign-out, expired/revoked tokens, account separation, guest linking, pagination and private-data caching in BrowserOS on isolated Preview. Do not use real customer accounts or send external email during this audit.

## Documentation checked on 16 December 2026

- [Supabase changelog](https://supabase.com/changelog.md): reviewed relevant Auth/API changes; Node 20 SDK support and custom SMTP changes matter if those integrations are added. No SDK is installed by this session foundation.
- [getUser verification](https://supabase.com/docs/reference/javascript/auth-getuser): authenticated identity comes from the Auth server.
- [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
- [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
