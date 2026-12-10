**Commands:** `astro-ops integrity` · `astro-ops build-id` · `astro-ops freshness` · `astro-ops discovery` · `astro-ops links` · `astro-ops budgets`

### integrity

| Option | Default |
|---|---|
| `minFreeBytes` | `2147483648` |
| `scanEmpty` | `true` |

### buildId

| Option | Default |
|---|---|
| `include` | `["dist"]` |
| `out` | `"build-id.js"` |
| `constName` | `"BUILD_ID"` |
| `skipDirs` | `[".git","node_modules",".wrangler",".vercel",".netlify",".DS_Store"]` |
| `skipFiles` | `[]` |
| `length` | `16` |

### external

| Option | Default |
|---|---|
| `dist` | `"dist"` |
| `allowHosts` | `[]` |
| `allowUrlPrefixes` | `[]` |

### freshness

| Option | Default |
|---|---|
| `claims` | `[]` |
| `scan` | `null` |
| `files` | `[]` |
| `fileKeys.lastVerified` | `"VERIFIED_ON"` |
| `fileKeys.recheckBy` | `"RECHECK_BY"` |
| `fileKeys.sourceUrl` | `"SOURCE_URL"` |
| `recheckMonths` | `12` |
| `warnWindowDays` | `45` |
| `driftApi` | `null` |
| `driftTimeoutMs` | `8000` |
| `requireSourceUrl` | `false` |

### discovery

| Option | Default |
|---|---|
| `dist` | `"dist"` |
| `ignoreRoutes` | `[]` |
| `rules.maxTitle` | `60` |
| `rules.maxDescription` | `160` |
| `rules.requireCanonical` | `true` |
| `rules.requireOg` | `true` |
| `rules.requireH1` | `true` |
| `rules.requireJsonLd` | `false` |
| `rules.checkErrorPages` | `false` |

### links

| Option | Default |
|---|---|
| `dist` | `"dist"` |
| `requireTrailingSlash` | `true` |
| `ignore` | `[]` |

### budgets

| Option | Default |
|---|---|
| `url` | `null` |
| `categories.accessibility.min` | `90` |
| `categories.accessibility.blocking` | `true` |
| `categories.performance.min` | `80` |
| `categories.performance.blocking` | `false` |
| `categories.best-practices.min` | `90` |
| `categories.best-practices.blocking` | `false` |
| `categories.seo.min` | `90` |
| `categories.seo.blocking` | `false` |
| `preset` | `"desktop"` |
| `timeoutMs` | `180000` |
