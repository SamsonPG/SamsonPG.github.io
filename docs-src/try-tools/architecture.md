## In one paragraph

The Try family is three free web tools from my studio Acsaven: **TryQuickImg** (image tools: compress, resize, convert HEIC, passport and exam photos, PDF), **TryDevSnip** (developer utilities) and **TryCalculatingNow** (calculators), plus the **acsaven.com** hub. Together about 250 static pages, built with **Astro** and **Tailwind**, served from **Cloudflare Workers**. Every tool runs **in the visitor's own browser**: files are read into memory, processed and handed back as a download, never uploaded. Built with Claude Code; I set the product rules (privacy, no third-party scripts, page quality) and own review and release.

## Request path

```mermaid
flowchart TD
  V((Visitor))
  subgraph EDGE["Cloudflare"]
    WK["Worker: HTTPS, headers, small APIs<br/><code>worker.js</code>"]
    KV[("KV: page ratings")]
  end
  subgraph BUILD["Astro build (dist/)"]
    PG["Tool pages<br/><code>src/pages/*.astro</code>"]
    LY["Shared layout + SEO<br/><code>src/layouts/</code>"]
    SC["One script per tool<br/><code>src/scripts/*.ts</code>"]
  end
  subgraph BROWSER["In the visitor's browser"]
    API["Canvas · Web Crypto · pdf-lib · pdf.js · heic-to · MediaPipe"]
    DL["Result as a download<br/><code>never uploaded</code>"]
  end
  V --> WK
  WK -->|serves| PG
  WK -->|/api/rate| KV
  PG --> LY
  PG -->|imports| SC
  SC -->|runs| API
  API --> DL
  class WK,KV indigo
  class PG,LY,SC blue
  class API,DL mint
```

No server code touches a user's file. The Worker only serves files and adds headers; the browser does the processing with Canvas, Web Crypto and bundled libraries (pdf-lib and pdf.js for PDFs, heic-to for iPhone photos, MediaPipe selfie segmentation for background removal). **No third-party scripts, fonts or trackers load at runtime**; everything is bundled at build time, which keeps the pages fast and the privacy promise true.

## How one tool page is built

An Astro page has a build-time half (title, description, JSON-LD schema; never sent to the browser), a template (the HTML), and one `<script>` that imports the tool's code from `src/scripts/`. A shared `Layout` gives every page the same header, footer and SEO tags.

## Data-driven pages

One file can make dozens of correct pages. `compress-to-[kb]kb.astro` returns `[10, 20, 50, 100, 200, 300, 500]` from `getStaticPaths()` and Astro builds `/compress-to-10kb/` … `/compress-to-500kb/`. The same pattern makes resize sizes, exam photo specifications (NEET, JEE, CUET …) and comparison pages. Adding a page is adding one value to a list. Where a hand-written page exists for a slug, it wins over the generated one.

## Page quality over page count

After a "low value" review, pages that didn't earn their place were **retired**, not kept for count: a page-inventory gate decides what is built, removed pages redirect properly, and duplication between pages is measured. The calculators carry an advisory system for cases where the user's whole premise is wrong, instead of returning a confident wrong number.

## Build → deploy

```mermaid
flowchart TB
  G[git push] --> CI[GitHub Actions: verify]
  CI --> GATES[check · build · SEO · links · external assets · ads gate · unit · Playwright smoke]
  GATES -->|all pass| D[deploy dist/ to Cloudflare Workers]
  D --> PG[purge cache · IndexNow]
  PG --> PS[post-deploy smoke on the live origin]
```

Nothing ships unless `verify` passes, and a deploy isn't done until the smoke test passes against the live site. A second deploy route (`deploy:cf` from a machine) exists for when CI is unavailable. Each site also serves itself from its free Cloudflare address if its domain ever lapses.

## Shared operations

The same production gates run on all four sites and were extracted into the npm package **@acsaven/astro-ops** (see the companion document): source integrity, content-hashed build ids, freshness watchdogs for facts that can change (tax rules, exam photo specs), an external-asset tripwire, discovery wiring, link integrity and performance budgets. A `/social/` wall on each site reads YouTube, Reddit and GitHub feeds **server-side**, so no third-party widget or cookie ever loads.

## Stack

Astro (static output), Tailwind 4, TypeScript, Cloudflare Workers + KV (ratings), GitHub Actions, Vitest, Playwright, pdf-lib, pdf.js, heic-to, browser-image-compression, JSZip, MediaPipe.
