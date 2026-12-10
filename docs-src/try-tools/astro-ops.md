## What it is

**@acsaven/astro-ops** (npm, v0.2.5, zero dependencies) packages the production gates that keep an Astro site *correct* six months later, when nobody is looking at it. It was extracted from my four live sites, where the same ~20 build scripts had been copy-pasted into every repository and were drifting: 7 of 12 core scripts were still byte-identical across three repos, the other 5 differed by 1–4 lines (a site name, a path, a threshold), yet fixes landed in one repo and not the others. One site carried a known-broken build id for months after another had fixed it. The thesis: **one maintained implementation, one config file per site.**

## The seven gates

| Gate | Catches | Command |
|---|---|---|
| Source integrity | a machine out of disk silently emptying source files mid-build | `check:integrity` |
| Content-hashed build id | a deploy serving last week's HTML from a cache that was never invalidated | `check:build-id` |
| Freshness watchdog | a fact you verified once (a tax rule, an exam photo size) changed by the authority without telling you | `check:freshness` |
| External-asset tripwire | a third-party script, font or embed appearing without anyone deciding to add it | `check:external` |
| Discovery wiring | a sitemap and pages that no longer agree: noindex conflicts, canonicals pointing at 404s | `check:discovery` |
| Link integrity | links to pages you no longer ship, and trailing-slash drift that costs a redirect | `check:links` |
| Performance budgets | a slow regression nobody would have blocked, because the score was only ever a dashboard (advisory by default: Lighthouse moves several points between identical runs) | `check:budgets` |

Each gate answers a failure a normal test suite can't see: in every case the origin is fine and only the edge, the crawler or the calendar is wrong.

## How a site uses it

```mermaid
flowchart LR
  C[astro-ops.config.mjs: one file per site] --> G[astro-ops gates]
  B[astro build] --> D[(dist/)]
  D --> G
  G -->|all pass| DEP[deploy]
  G -->|any fails| STOP[build fails with the reason]
```

A site adds one config file and calls the gates from its build and CI. The package ships a `template/`: a working Astro site with every gate wired in, green out of the box, and **each documented failure verified to fail** (a gate that can't fail is worse than no gate).

## A lesson that shaped it

On TryCalculatingNow the freshness watchdog first hashed the raw HTML of each authority's page, so it opened the same false-alarm issue every week (a changing timestamp or tracking parameter). It now hashes the **visible main text**, records fetch failures separately from content changes, and fails the build on an upstream 5xx instead of silently passing. Sources that had never actually been fetched were removed, because "watched" must mean watched.

## Stack

Plain Node.js ES modules, zero runtime dependencies, Node test runner; published to npm as @acsaven/astro-ops.

## Reference: commands and options

Generated from the package itself: the CLI commands and every option's default (`DEFAULTS` in `src/config.mjs`).

<!-- include: astro-ops.generated.md -->
