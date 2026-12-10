## How to read this

SoundShoppie is server-rendered, so most routes return an EJS page or redirect; a few return JSON for the browser (search, order-status updates, payment creation and verification, chart data). The **Guards** column lists what runs before the handler:

| Guard | Meaning |
|---|---|
| shopper login / admin login | no session → back to the login page |
| own account only / own order only | the id in the URL must belong to the signed-in shopper |
| same-site only | refuses requests that come from a link on another website (cross-site request forgery on link-style actions) |
| login rate limit | 5 wrong passwords per email and 30 per IP in 15 minutes |
| file upload | multer with size and type limits; for admin routes the login is checked first |

"inline" means the handler is written in the route file itself; otherwise the controller and function are named. Compared with the 2023 API specification v1.0 (published alongside), the real routes grew from about 30 planned endpoints to 102: wallet, wishlist, returns, two online payment providers, banners, a sales report and OTP login were all added during the build.

<!-- include: routes.generated.md -->
