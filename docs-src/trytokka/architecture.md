## In one paragraph

TryTokka watches what developers and small teams spend on AI APIs. You connect a provider key once (stored encrypted); a daily job pulls usage from each provider's billing endpoints, prices it from a live pricing catalogue, shows it on a dashboard and in VS Code (Scout), and alerts you by email, webhook or push before a bill surprises you. It is a **Next.js 15 (App Router)** app on **Vercel**, with **Supabase** (Postgres, Auth, row-level security), **Upstash Redis** for caching and rate limits, **Resend** for email and three payment providers. Built with Claude Code: I own the product decisions, the architecture rules below, review and testing.

## Numbers (from the code, December 2026)

| | |
|---|---|
| API route handlers | 99 |
| Pages | 90 (marketing, auth, dashboard, admin) |
| Database migrations | 72, contiguous 001 → 072 |
| Provider adapters | 8: OpenAI, Anthropic, Gemini, OpenRouter, Azure OpenAI, AWS Bedrock, xAI, Cursor |
| Payment providers | 3: Stripe, Razorpay, Dodo Payments |
| Tests | 79 unit/integration test files (740+ test runs) and 22 Playwright end-to-end suites |

## System context

```mermaid
flowchart TD
  U((Developer / team))
  S["Scout extension<br/><code>GET /api/widget-summary</code>"]
  subgraph APP["Next.js on Vercel"]
    MW["Request guard<br/><code>middleware.ts</code>"]
    API["99 API routes<br/><code>app/api/**/route.ts</code>"]
    GUARD["Guards<br/><code>security/requestGuard.ts</code>"]
    SYNC["Sync engine<br/><code>services/sync.service.ts</code>"]
    ENC["Key encryption<br/><code>security/encryption.ts</code>"]
    PRICE["Pricing + price guard<br/><code>lib/model-pricing-catalog.ts</code>"]
  end
  subgraph JOBS["Scheduled jobs"]
    CRON["12 cron routes<br/><code>app/api/cron/*</code>"]
    GHA["Backups + canaries<br/><code>.github/workflows</code>"]
  end
  subgraph STORES["Stores"]
    DB[("Supabase Postgres<br/><code>44 tables · RLS on all</code>")]
    R[("Upstash Redis<br/><code>cache + rate limits</code>")]
  end
  subgraph OUT["Outside services"]
    P["8 provider billing APIs<br/><code>infrastructure/providers</code>"]
    PAY["Stripe · Razorpay · Dodo<br/><code>app/api/webhooks</code>"]
    MAIL["Resend email · web push"]
  end
  U -->|browser| MW
  U -->|VS Code| S
  MW --> API
  S -->|read-only token| API
  API -->|checks first| GUARD
  GUARD -->|rate limits| R
  API -->|reads + writes| DB
  CRON -->|CRON_SECRET| SYNC
  GHA -->|nightly backup| DB
  SYNC -->|decrypts one key| ENC
  SYNC -->|fetches usage| P
  SYNC -->|prices it| PRICE
  SYNC -->|saves snapshots| DB
  PAY -->|signed webhooks| API
  API -->|alerts| MAIL
  class MW,API,GUARD,SYNC,ENC,PRICE blue
  class CRON,GHA indigo
  class DB,R mint
  class P,PAY,MAIL amber
  class S rose
```

## Layers (enforced in CI)

```mermaid
flowchart TB
  A["app/ + components/ — pages, route handlers (thin)"] --> B["services/ — use cases: sync, billing, audits, suggestions"]
  B --> C["db/ + infrastructure/ — Supabase repositories, provider and payment adapters, email"]
  C --> D["domain/ + security/ — types, errors, encryption, validation, allowlists"]
```

Imports only flow downwards. `npm run check:architecture` fails the build if `domain/` imports anything above it, if `security/` reaches into the database, or if a browser (`'use client'`) module imports server code. Server-only entry points (`db/server-client.ts`, `security/encryption.ts`) import `server-only`, so a mistake fails at build time instead of leaking a secret to the browser.

## Key flows

**Connecting a provider:** the form posts to `/api/connections/add` → the body is validated with a Zod schema → the key's class is checked (a dedicated admin or billing key where the provider requires one) → `encrypt()` (AES-256-GCM, server only) → stored → a key-access audit row is written → the response never contains the raw key.

**Daily sync:**

```mermaid
sequenceDiagram
  participant C as Scheduler
  participant A as /api/sync
  participant S as sync.service
  participant P as Provider API
  participant D as Supabase
  participant N as Alerts
  C->>A: GET with CRON_SECRET
  A->>S: syncAllProviders(user)
  S->>D: load connections
  S->>S: decrypt key (server only)
  S->>P: fetch usage (paged)
  P-->>S: usage rows
  S->>D: upsert usage_snapshots (priced at that day's price)
  S->>D: write key audit
  S->>N: threshold crossed? email / webhook (allowlisted host) / push
  S->>D: invalidate cached dashboard and widget data
```

**Payments:** hosted checkout per provider; every webhook is verified, recorded in `processed_webhook_events` (so a replay is a no-op) and applied through one billing state machine (`lib/subscription-policy.ts`). A checkout lock (migration 047) stops two tabs from starting two subscriptions.

## Pricing that adapts by itself

Model prices change often and new models appear every week. A daily job reads the OpenRouter model feed and updates the catalogue through a **price guard** (`lib/price-guard.ts`):

```mermaid
flowchart TB
  F[Feed price differs from current] --> X{How big is the change?}
  X -->|up to 10x| A[Adopt; record from when it applies]
  X -->|10x to 100x| H[Hold; adopt only if seen again next day]
  X -->|over 100x| R[Refuse and log]
  A --> L[(model_price_changes)]
  H --> L
  R --> L
  L --> B{Too many changes at once?}
  B -->|yes| BR[Circuit breaker stops the run]
```

Usage is costed at **the price on that day**, not today's price. A promotional price cut that bounces back is held for a day before it is used. A daily canary calls each provider's public model endpoints without keys and raises an alarm if a response shape changes. This came from a real incident: production was mispricing 5 of 22 Anthropic model ids by up to 50× because of dashed versus dotted model names; ids are now matched in a canonical form.

## Data (core tables)

`workspaces` (with billing fields and the checkout lock), `workspace_members` (roles owner / member / viewer; every write goes through one `assertCanMutate` check and a CI script fails the build if a write route skips it), `workspace_invites`, `connections` (encrypted keys), `usage_snapshots` (with a scope discriminator so two projects can't overwrite each other), `alert_configs` and budget groups, `key_access_log`, `model_pricing` and `model_price_changes`, `notifications` and push subscriptions, `processed_webhook_events`. Every table has row-level security; internal `SECURITY DEFINER` functions are executable by the service role only (migration 072).

## Security

AES-256-GCM key encryption (envelope encryption with a cloud KMS planned), CSRF and origin checks, distributed rate limits, an allowlist for outbound alert webhooks, an SSRF-hardened image proxy (host allowlist, redirect re-validation, type sniffing, size cap), TOTP two-factor with recovery codes, session invalidation on password change, hashed widget tokens, and a key-access audit trail. A weekly job re-checks every public claim on the site (for example "we never see your prompts") against the code.

## Running it without me

Scheduled jobs keep it healthy: pricing sync with the guard, provider canary, catalogue refresh, weekly claims check, database backup, and a daily watchdog that opens a GitHub issue ("Automated jobs need attention") when a job, the domain, the certificate, email DNS or the free-tier budgets need a look. Everything stays inside the free tiers (Vercel Hobby, Supabase Free, GitHub Free).

## Quality gates

`typecheck`, `check:architecture`, unit and integration tests, critical billing and webhook tests, 22 Playwright end-to-end suites, an accessibility pass, a Lighthouse 13 runner with assertions, and dependency audits. New checks are mutation-tested: each one must fail on the old code before it is trusted.

## Status

Technically complete and live at [trytokka.com](https://trytokka.com) with internal accounts syncing real OpenAI and OpenRouter usage daily. No paying customers yet; the next step is moderated tests with five real developers.
