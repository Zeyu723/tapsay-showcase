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

This assumes the app cannot be reached except through that platform or those proxies. If no valid address is found, the request joins one shared "unknown" bucket, so a wrong setting limits too much instead of too little.

Known limit: IPv6 addresses are counted individually, not per /64 network. The per-shop, per-email and quota limits still apply.

### Hash key

IPs and emails are never stored. Counters use an HMAC-SHA-256 keyed by `RATE_LIMIT_SALT`:

- It is separate from the database credentials, so either can be rotated alone.
- It must be at least 32 characters.
- In production a missing or short value fails at startup with a clear message, and every request gets a 500. There is no built-in default.
- In development a random key is made for each process. Tests set their own value in `vitest.config.mts`.

## Input and output

- API bodies, forms and JSON columns are validated with Zod.
- Uploaded photos are identified by their first bytes, not by the MIME type the browser claims. They are size-limited and stored under random names.
- Customer notes reach the model only inside a delimited data block. Model output is checked before use and shown in a plain text field.
- Logs contain IDs, error codes and matched keywords. They never contain customer notes, full drafts or credentials.

## Accounts

- Sign-in gives the same message for an unknown email and a wrong password. The confirmation after a reset request does not say whether the account exists.
- Changing a password needs the current one. After a reset link is verified, a 15-minute `HttpOnly` cookie allows setting a new one.
- Reset links are built from the request host, so the Redirect URLs allow-list in Supabase must contain only real domains.
