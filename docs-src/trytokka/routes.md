## How requests are guarded

Every API route is a Next.js route handler in `app/api/**/route.ts`, running on Vercel. A route does no work until its guards pass, and the guards are named helpers, so they can be read straight from the code:

- **signed-in user**: the Supabase session is read on the server (`getUser`); no session, no data.
- **workspace owner / member who can edit**: viewers can read but never change anything (checked on the server, not only hidden in the UI).
- **admin + 2FA unlock**: founder-only routes need a fresh two-factor unlock.
- **origin check**: state-changing requests must come from TryTokka's own pages (CSRF protection).
- **rate limit**: per user or per IP, backed by Upstash Redis.
- **cron secret / signed webhook / widget token**: machine callers prove who they are with a shared secret, a provider signature (Razorpay, Dodo, Stripe, Slack) or a hashed read-only token (Scout).

The table below is generated from the route files: path, the HTTP methods it exports, the guards it calls, and the route's own one-line description.

<!-- include: routes.generated.md -->
