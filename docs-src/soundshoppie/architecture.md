## In one paragraph

SoundShoppie is a headphones and speakers shop: a server-rendered **Node.js + Express** app with **EJS** views, **MongoDB** through Mongoose, sessions stored in MongoDB, and three ways to pay (cash on delivery, and Razorpay and PayPal in test mode). I first built it in 2023 as my training capstone. In December 2026 I revived it with Claude Code: a security and bug review, a rebuilt catalogue, a responsive UI pass, real-browser tests, and free hosting on **Render + MongoDB Atlas** at [soundshoppie.onrender.com](https://soundshoppie.onrender.com/). The design documents from 2023 are kept next to these as-built ones, so you can compare the plan with what exists.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Server | Node.js 22, Express 4.21 | Simple routing and middleware; one process serves pages and JSON |
| Views | EJS 3 + Bootstrap, one shared product-card partial | Server-rendered pages work without a JS framework and index well |
| Data | MongoDB Atlas (free M0), Mongoose 7.8 | Documents fit carts, orders and wishlists; schema validation in the models |
| Sessions | express-session + connect-mongo | Logins survive Render restarts and sleeps |
| Payments | Cash on delivery; Razorpay and PayPal in test mode | Real checkout flows with no real money |
| Images | multer uploads → sharp thumbnails → stored in MongoDB | Render's free disk is wiped on every restart |
| Popups | SweetAlert2 (with a fallback to the browser box) | One consistent, accessible dialog style |
| Hosting | Render free web service, auto-deploys `main` | `npm ci --omit=dev`, health check on `/healthz` |

## How a request flows

```mermaid
flowchart TD
  B((Shopper / admin))
  subgraph SERVER["Express app on Render"]
    APP["App + middleware order<br/><code>app.js</code>"]
    MW["Session, wishlist, guards<br/><code>middlewares/middlewares.js</code>"]
    UP["Upload limits<br/><code>middlewares/uploadLimits.js</code>"]
    RT["Routers<br/><code>routes/user.js · admin.js · landing.js</code>"]
    C["Controllers<br/><code>controller/*.js</code>"]
    IMG["Images kept in MongoDB<br/><code>utils/storedImages.js</code>"]
    V["Pages<br/><code>views/**/*.ejs</code>"]
  end
  subgraph DATA["Data"]
    M["Mongoose models<br/><code>models/</code>"]
    DB[("MongoDB Atlas")]
  end
  subgraph PAY["Payments (test mode)"]
    RZ["Razorpay<br/><code>razorpayController.js</code>"]
    PP["PayPal<br/><code>paypalController.js</code>"]
  end
  B -->|HTTPS| APP
  APP -->|headers, session| MW
  MW --> RT
  RT -->|login, own order, same-site, rate limit| C
  C -->|admin uploads| UP
  UP -->|saves| IMG
  C --> M
  M --> DB
  IMG --> DB
  C --> RZ
  C --> PP
  C -->|renders| V
  class APP,MW,UP,RT,C,IMG,V blue
  class M,DB mint
  class RZ,PP amber
```

Middleware runs in that order: security headers first, then the session, then static files (so images and scripts never cost a database query), then a small middleware that reads the shopper's wishlist for the navbar badge and the filled hearts, then the three routers.

## The parts

- **Storefront:** home page with in-place pagination, product list with category filters, a price-range slider (₹0–50k+, ₹500 steps) and sorting by the price shoppers actually see, product pages with an image gallery and a looping "Other Products" strip.
- **Account:** email sign-up (with a profile photo), login with a rate limit, optional text-message OTP through Twilio, profile, up to three addresses.
- **Cart & checkout:** cart prices are refreshed to today's price before every cart, checkout and payment step; coupons (never more than half the order); wallet balance; cash on delivery, Razorpay or PayPal.
- **Orders:** history, invoice PDF, cancel (only while Processing or Delayed and paid), return with a reason (only after delivery).
- **Admin:** dashboard charts, products (with a discount field limited to 30% of the price), categories with offers, coupons, banners, orders with status changes, users (block/unblock), sales report.

## One price rule, one product card

Every place that shows a price (cards, product page, cart, Buy Now) uses `utils/price.js`: the product's own discount, or the category offer when that is bigger. Earlier versions did the maths separately in several views and they disagreed with the cart. The same goes for the product card: one partial instead of nine copies.

## Order life cycle

```mermaid
stateDiagram-v2
  [*] --> Processing: order placed (stock taken atomically)
  Processing --> Shipped
  Processing --> Delayed
  Delayed --> Shipped
  Shipped --> Delivered
  Processing --> Cancel: shopper or admin
  Delayed --> Cancel
  Delivered --> Return: shopper, with a reason
  Return --> ReturnApproved: admin
  Return --> ReturnCancelled: admin
  Cancel --> [*]: refund what was paid, restock once
  ReturnApproved --> [*]: refund to wallet, restock once
```

Refunds go through one function (`controller/orderSettlement.js`). It first **claims** the order atomically (`backStockStatus` goes from `notUploaded` to `uploaded` in a single update), so a double click or two admins can never refund or restock the same order twice. The refund is exactly what was paid; for cash on delivery that means only the wallet part.

## Security choices (from the December 2026 review)

| Risk found | Fix |
|---|---|
| Mongoose `sanitizeFilter` (on app-wide) silently turned code-written `$lte`, `$in`, `$regex` into literal matches, which broke the cart, coupons, search and price filter | every code-written operator is wrapped in `mongoose.trusted()`, with user values forced to numbers or escaped first |
| Links on other sites could trigger actions (delete from cart, admin deletes) | `sameSiteOnly` middleware refuses `Sec-Fetch-Site: cross-site` on link-style actions |
| Unlimited password guessing | login rate limit: 5 failures per email and 30 per IP in 15 minutes |
| Sessions held the password hash and kept their id across login | session regenerated at login; the stored user never includes the hash |
| Admin upload accepted files before checking the login | login checked before the upload middleware runs |
| Overselling and double refunds under load | stock taken with one atomic `updateOne` with a stock condition; refunds claimed atomically |
| Prices could be changed between cart and payment | cart lines repriced from the database before checkout and before each payment |
| A coupon or offer could make an order free | coupon capped at half the order; offer ≤ price; category offer ≤ 90%; coupon ≥ ₹1 (model validators) |
| Path tricks on the image routes | file names reduced to their base name; missing photos redirect to the default avatar |

## Testing

| Suite | What it covers | Result |
|---|---|---|
| `npm test` | 30 regression tests, no database needed | 30/30 |
| `npm run test:e2e` | the whole shop on an in-memory MongoDB: sign-up, cart, wishlist, checkout, orders, and every attack above | 28/28 |
| `npm run test:browser` | real browser (Edge) on a local copy: 14 shopper checks and 23 admin checks (all 16 admin pages) | 14/14 · 23/23 |
| `npm run check:live` | 22 checks against the live site, no sign-in | 22/22 |

Every new check is first run against the old code and must fail there. That is how I know a check can actually catch the bug it is named after.

## Deploy

Render builds with `npm ci --omit=dev` (test tools never reach the server) and starts `node app.js`, which connects to Atlas, upgrades the demo catalogue when its version changes, and serves. Free instances sleep after 15 minutes and wipe their disk on every restart, which is why sessions, profile photos and admin-uploaded images all live in MongoDB.

## How I built it

The 2023 version was my capstone at Brototype. The 2026 revival was done with Claude Code: I set the goals, reviewed every change, wrote down the rules above, and verified each fix with the tests and in a real browser. The design documents I wrote in 2023 (database design, API specification v1.0 and module list) are published alongside, unchanged.
