# Architecture

## Main ideas

- **The tag token is the only identity a customer brings.** An NFC tag or QR code holds `/t/<token>`. The server resolves the token to a shop, and no API accepts a shop ID from the client.
- **Two database clients with different powers.** Choosing the right one is the main security decision in the code.
- **Works without a database.** With no Supabase settings the app serves the fictional shops in `src/lib/merchants/data.ts`. Tests, CI and local demos use this path.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Showcase home page with links to the demo shops |
| `/t/[token]` | Shop page opened by a tag |
| `/t/[token]/share` | Choose platform → tick options → draft → copy and open the app |
| `/m/[slug]` | Public shop page for friends who receive a link |
| `POST /api/generate` | Creates a draft |
| `POST /api/events` | Records allow-listed browser events. Always answers 204 |
| `/login`, `/forgot-password`, `/auth/confirm` | Sign-in and password reset |
| `/dashboard/[slug]/…` | Statistics, profile, options, photos and tags |

## Database clients

| Client | Acts as | Used for |
| --- | --- | --- |
| `sessionDb()` | The signed-in user, under RLS | Every dashboard read, and every dashboard write to a table |
| `adminDb()` | The server, bypassing RLS | Resolving public tokens, events, quota and limits, atomic password recovery claims, and photo storage after a role check |

## Data model

| Table | Contents | Access for signed-in users |
| --- | --- | --- |
| `merchants` | Shop profile, options and photos | Members read; owners and editors update content columns |
| `merchant_members` | User ↔ shop, with role `owner`, `editor` or `viewer` | Read own rows |
| `tags` | Permanent tokens | Members read; owners and editors create, pause, archive and delete |
| `events` | Usage events, kept for 90 days | Members read |
| `usage_counters` | AI drafts per shop per month | Members read |
| `used_password_resets` | Redeemed grant IDs and timestamps, cleaned daily after 24 hours | None |
| `rate_limits`, `generation_requests` | Short-lived guards, kept for one day | None |

Options and photos are JSON columns validated with Zod on write and again on read. A malformed value becomes an empty list instead of breaking the page.

## Draft generation

```mermaid
sequenceDiagram
  participant B as Browser
  participant API as /api/generate
  participant PG as PostgreSQL
  participant AI as Model
  B->>API: token, option IDs, note, requestId
  API->>PG: resolve token (uncached)
  API->>PG: per-IP, per-shop and per-visit limits
  API->>API: accept only options this shop configured
  API->>PG: claim requestId
  API->>PG: reserve one unit of monthly quota
  API->>AI: prompt
  AI-->>API: draft
  API->>API: check, and retry at most once
  API-->>B: draft, labelled "ai" or "template"
```

If no model is configured, the quota is used up, or the model fails, the customer still gets a template draft that is labelled as one.

If a limit, quota or claim query itself fails, the app logs it and carries on: rate limits fall back to a per-instance counter, and the quota and claim checks allow the request. This favours the customer flow over strict accounting during a database outage.

## Caching

The app uses Next.js Cache Components. Token and shop lookups are cached with `use cache` and tagged `tag:<token>` and `merchant:<id>`. Server Actions call `updateTag` after a save, so the next visit sees the change. Token lookups in `/api/generate` and `/api/events` bypass the cache. The slug branch of `/api/events` uses the cached shop lookup.

## AI prompts

`src/lib/ai/prompt.ts` holds the shared rules and `src/lib/ai/prompts/` one small file per type of shop. These are generic demo prompts and short sample word lists. The tuned production prompts are kept in the private commercial repository. A request UUID selects a preset opening style. Other customer drafts are never used as prompt examples.

## Running with a database

1. Create a Supabase project, or start a local stack with the Supabase CLI.
2. Run the files in `supabase/migrations/` in order, then `supabase/seed.sql`.
3. Fill in the three Supabase settings and `RATE_LIMIT_SALT` in `.env.local`. For password resets, also configure a separate `RESET_SIGNING_KEY` and the [recovery email template](SECURITY.md#accounts).
4. Create a user in Supabase Auth, then link it to a shop:

   ```sql
   insert into public.merchant_members (merchant_id, user_id, role)
   select id, '<auth user id>', 'owner' from public.merchants where slug = 'lantern-noodle-house';
   ```

5. Run `supabase/tests/rls_isolation.sql`. Every row should say `pass = true`.

`supabase/seed.sql` is generated from `src/lib/merchants/data.ts` with `pnpm seed:gen`.
