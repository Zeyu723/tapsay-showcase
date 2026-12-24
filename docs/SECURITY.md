# Security notes

## Tenant isolation

- RLS is enabled on every table. Policies call `has_merchant_role()`, a `SECURITY DEFINER` function with an empty `search_path` that only looks at the caller's own memberships.
- The `anon` role has no table privileges. Public pages go through the server.
- Column-level grants limit which fields an owner can change. Quota, slug, demo flag and tag token are not among them.
- A user who is not a member gets the same 404 as for a shop that does not exist.

`supabase/tests/rls_isolation.sql` verifies these rules from the point of view of a real user role.

## Rate limiting

Limits are counted in PostgreSQL by `take_rate_limit()`, one atomic statement per check.

| Action | Limits |
| --- | --- |
| Draft | 60 per IP per 10 minutes, 300 per shop per hour, 10 per visit per hour, plus the shop's monthly AI quota |
| Event | 120 per IP per 10 minutes, 3000 per shop per hour |
| Sign-in | 20 per IP and 8 per email per 15 minutes |
| Password reset email | 5 per IP and 3 per email per hour |
| Password change | 8 per user per 15 minutes |

### Client IP

Anyone can send an `X-Forwarded-For` header, and proxies append to it, so its first entry is chosen by the caller. `src/lib/client-ip.ts` believes only one of these:

1. `TRUSTED_IP_HEADER`: a single header that the hosting platform always overwrites.
2. `TRUSTED_PROXY_HOPS=n`: the n-th `X-Forwarded-For` entry **from the right**, where n is the number of our own proxies.
3. On Vercel, `x-vercel-forwarded-for` by default.

Block direct access to the origin. Every route must pass through the same number of trusted proxies, each appending its peer address. Too many configured hops can select a client-supplied value. Too few can group visitors behind a proxy. A single trusted header must be overwritten on every request.

In production a missing policy or zero hops prevents startup unless LOCAL_DEMO=1 is explicitly set for a single-user, loopback-only preview. Development and tests also allow a shared demo counter without a proxy. With a configured proxy, a missing or invalid address always fails closed. The server logs configuration and address failures separately, returns 503 for draft generation, drops events with 204 and rejects sign-in and reset email requests before Auth. It never falls back to an untrusted header.

Known limit: IPv6 addresses are counted individually, not per /64 network. The per-shop, per-email and quota limits still apply.

### Hash key

Rate-limit counters never store raw IPs or emails. Counters use an HMAC-SHA-256 keyed by `RATE_LIMIT_SALT`:

- It is separate from the database credentials, so either can be rotated alone.
- It must be at least 32 characters.
- In production a missing or short value fails at startup with a clear message, and every request gets a 500. There is no built-in default.
- In development a random key is made for each process. Tests set their own value in `vitest.config.mts`.

## Input and output

- API bodies, forms and JSON columns are validated with Zod.
- Uploaded photos are identified by their first bytes, not by the MIME type the browser claims. They are size-limited and stored under random names. Photo edits validate every key against the authenticated merchant UUID and a single generated filename before changing the row or deleting an object.
- Customer notes enter the initial request in a delimited user data block. A retry can include the current draft. Model output is checked before use and shown in a plain text field.
- Logs contain IDs, error codes and matched keywords. They never contain customer notes, full drafts or credentials.

## Accounts

- Sign-in gives the same message for an unknown email and a wrong password. The confirmation after a reset request does not say whether the account exists.
- The normal change action verifies the current password. The recovery action requires a signed grant. These checks apply to this app's actions. Configure Supabase Auth policies separately for direct API clients.
- Set the trusted Site URL in Supabase and configure the [Reset Password email template](https://supabase.com/docs/guides/auth/passwords) to link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`. Generic code callbacks and redirect parameters do not prove recovery intent.
- Set RESET_SIGNING_KEY to an independent random secret of at least 32 characters (generate with `openssl rand -hex 32`) shared by all instances. Apply migration 0005. Without these prerequisites recovery cannot complete.
- After Supabase verifies a recovery OTP, the server verifies the returned access token and sets a 15-minute HttpOnly, SameSite=Lax cookie (Secure in production). HMAC-SHA-256 authenticates the user ID, verified [session_id](https://supabase.com/docs/guides/auth/sessions), password_reset purpose, expiry and a random UUID (jti). This binds the grant to that session across token refreshes.
- After form validation and rate checks, the action verifies the grant against the current claims and atomically inserts its jti into used_password_resets before changing the password. The primary key allows one winner. Database errors and replays are rejected. A failed Auth update still consumes the grant and requires a new link. Daily cleanup removes receipts older than one day.
