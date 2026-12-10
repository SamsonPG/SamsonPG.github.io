## Pages and endpoints

Each Try site is a static Astro build served by a Cloudflare Worker (`worker.js`). The Worker serves files, adds security headers and answers a few small API routes; every tool itself runs in the visitor's browser, so no route ever receives a user's file. Generated from each site's code:

<!-- include: routes.generated.md -->

## Data

- **Ratings:** the only stored data. `/api/rate` records a 1–5 vote per page in Cloudflare KV; a hashed-IP marker stops repeat votes, and `/api/ratings` reads the totals.
- **Facts that change** (tax rules, exam photo specifications) live in data files with their source and a re-check date; the freshness watchdog warns before one goes stale.
- **No analytics database and no user accounts.** Nothing a visitor uploads is stored, because nothing is uploaded.
