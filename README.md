# TapSay — Engineering Showcase

> **Note:** The production commercial repositories (overseas & mainland China) are private. This showcase repository exposes a sanitized core architecture focusing on Next.js 16, PostgreSQL RLS, security hardening, and CI/CD.

**Live demo:** https://tapsay.zeyu.app (runs the private production version, so its content and look differ from this repository)

TapSay helps customers of physical shops share a real visit. A customer taps an NFC tag or scans a QR code, ticks what they had, and gets a short draft post to edit and publish themselves. Shop owners manage their page, options, photos, tags and statistics in a dashboard.

Every shop in this repository is fictional, and the AI prompts are short generic versions. The tuned production prompts stay in the private repository.

## Architecture

```mermaid
flowchart LR
  C["Customer phone<br/>NFC tap or QR scan"] --> T["/t/[token]<br/>cached page"]
  T --> G["POST /api/generate"]
  T --> E["POST /api/events"]
  M["Shop owner"] --> P["proxy.ts<br/>session refresh"] --> D["/dashboard/[slug]<br/>Server Components + Actions"]

  subgraph Next["Next.js 16 server"]
    T
    G
    E
    P
    D
    A["Admin client<br/>public flows, uploads"]
    S["Session client<br/>acts as the signed-in user"]
  end

  T --> A
  G --> A
  E --> A
  D --> S
  D -->|"after a role check"| A
  G --> AI["OpenAI-compatible model<br/>or local template"]

  subgraph PG["PostgreSQL (Supabase)"]
    F["Atomic functions<br/>rate limit, quota, request claim"]
    R["RLS policies<br/>+ column grants"]
    DB[("merchants, tags,<br/>events, usage")]
  end

  A --> F --> DB
  A --> DB
  S --> R --> DB
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/SECURITY.md](docs/SECURITY.md).

## Stack

| Area | Used here |
| --- | --- |
| Web | Next.js 16 (App Router, Cache Components, Server Actions), React 19, TypeScript, Tailwind CSS 4 |
| Data | PostgreSQL on Supabase: SQL migrations, row-level security, Auth, Storage |
| Validation | Zod on API input, dashboard forms and JSON columns |
| Quality | Vitest, ESLint, `tsc`, GitHub Actions |

## Engineering highlights

**Multi-tenant isolation in the database.** Dashboard queries run as the signed-in user, so row-level security decides what they can see. Column grants stop an owner from changing their own quota, slug or tag tokens. [`rls_isolation.sql`](supabase/tests/rls_isolation.sql) checks 11 cross-tenant and privilege cases, then rolls back.
→ [`supabase/migrations/`](supabase/migrations), [`src/lib/dashboard/access.ts`](src/lib/dashboard/access.ts)

**Concurrency handled by single SQL statements.** Monthly AI quota, rate limits and duplicate-request claims are each one `INSERT … ON CONFLICT`, so parallel serverless instances cannot overshoot a limit through read-then-write races. Inside one instance, repeated requests with the same request ID share one result.
→ [`0001_init.sql`](supabase/migrations/0001_init.sql), [`0002_limits_cleanup.sql`](supabase/migrations/0002_limits_cleanup.sql), [`src/lib/ai/generate.ts`](src/lib/ai/generate.ts)

**Consistent state after an edit.** Public pages are cached and tagged per shop and per token, and dashboard saves expire those tags. Endpoints that spend money or write data skip the cache, so pausing a tag takes effect on the next request. A check constraint guarantees that an archived tag is always paused.
→ [`src/lib/merchants/index.ts`](src/lib/merchants/index.ts), [`0004_tag_archive.sql`](supabase/migrations/0004_tag_archive.sql)

**Hardened rate limiting.** The client IP comes from an explicit trust policy (a platform header, or a number of proxy hops counted from the right), so a forged `X-Forwarded-For` does not buy a new allowance. IPs and emails are stored only as HMACs keyed by a dedicated `RATE_LIMIT_SALT`, and production fails at startup without it.
→ [`src/lib/client-ip.ts`](src/lib/client-ip.ts), [`src/lib/rate-limit-salt.ts`](src/lib/rate-limit-salt.ts), [`src/instrumentation.ts`](src/instrumentation.ts)

**AI output treated as untrusted.** Customer text goes in a delimited data block, never in the system prompt. Each draft is checked for invented details, prohibited claims and missing items, retried at most once, and replaced by a deterministic template if the model fails or breaks a hard rule.
→ [`src/lib/ai/`](src/lib/ai)

**CI quality gate without secrets.** Every push to `main` and every pull request runs typecheck, lint, tests and a production build on fictional demo data.
→ [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

## Run it locally

Needs Node.js 22+ and pnpm 10. No database, API key or `.env` file is required.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000 and pick a demo shop. Drafts come from templates until an AI provider is configured. The dashboard needs a Supabase project; see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#running-with-a-database). Its interface is in Chinese. The customer pages are in English and Chinese.

To run the production build locally, set a salt first:

```bash
pnpm build
RATE_LIMIT_SALT=$(openssl rand -hex 32) pnpm start
```

All settings are described in [`.env.example`](.env.example).

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

The RLS test is SQL and needs a database, so it is run by hand and is not part of CI.

## License

All rights reserved. This code is available for personal study and technical review for hiring purposes only. Commercial use, redistribution and hosted deployment are not permitted. See [LICENSE](LICENSE).
