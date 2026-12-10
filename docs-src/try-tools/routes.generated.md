### TryQuickImg <small>(50 page files in src/pages; dynamic files expand to many pages at build)</small>

| Path | Method | Guard | Notes |
|---|---|---|---|
| `/api/ratings` | GET | public |  |
| `/api/rate` | POST | public |  |
| `/api/freshness` | GET | public |  |
| `/api/social` | GET | public | /social/ post wall. GET-only and same-origin — these read public feeds and re-serve thumbnails, so unlike /api/rate there is nothing to write and no origin gate needed. |
| `/api/social-image` | GET | public |  |
| `/video/tryquickimg-intro.jpg` | GET | public | Legacy JPG intro posters → WebP (old SW / RUM still request .jpg). |
| `/fonts/…` | GET | public |  |
| `/_astro/…` | GET | public |  |

### TryDevSnip <small>(65 page files in src/pages; dynamic files expand to many pages at build)</small>

| Path | Method | Guard | Notes |
|---|---|---|---|
| `/api/ratings` | GET | public |  |
| `/api/rate` | POST | public |  |
| `/api/social` | GET | public | /social/ post wall. GET-only and same-origin — these read public feeds and re-serve thumbnails, so unlike /api/rate there is nothing to write and no origin gate needed. |
| `/api/social-image` | GET | public |  |
| `/video/trydevsnip-intro.jpg` | GET | public | Legacy JPG intro posters → WebP (old SW / RUM still request .jpg). |
| `/fonts/…` | GET | public |  |
| `/_astro/…` | GET | public |  |

### TryCalculatingNow <small>(104 page files in src/pages; dynamic files expand to many pages at build)</small>

| Path | Method | Guard | Notes |
|---|---|---|---|
| `/api/ratings` | GET | public |  |
| `/api/rate` | POST | public |  |
| `/api/freshness` | GET | public |  |
| `/api/social` | GET | public | /social/ post wall. GET-only and same-origin — these read public feeds and re-serve thumbnails, so unlike /api/rate there is nothing to write and no origin gate needed. |
| `/api/social-image` | GET | public |  |
| `/video/trycalculatingnow-intro.jpg` | GET | public | Legacy JPG intro posters → WebP (old SW / RUM still request .jpg). |
| `/fonts/…` | GET | public |  |
| `/_astro/…` | GET | public |  |

### acsaven.com <small>(0 page files in src/pages; dynamic files expand to many pages at build)</small>

Static site: no server routes; the Worker only serves files and adds headers.
