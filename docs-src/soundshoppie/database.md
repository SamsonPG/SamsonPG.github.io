## Collections and how they connect

```mermaid
erDiagram
  USER ||--o| CART : has
  USER ||--o| WISHLIST : keeps
  USER ||--o| WALLET : owns
  USER ||--o{ ORDER : places
  CATEGORY ||--o{ PRODUCT : groups
  CART }o--o{ PRODUCT : "lines point to"
  WISHLIST }o--o{ PRODUCT : saves
  ORDER }o--o{ PRODUCT : "lines point to"
  WALLET ||--o{ ORDER : "credits from"
  COUPONS ||--o{ ORDER : "applied to (by code)"
  USER {
    string name
    string email
    string mobile
    buffer imageData
    number wallet
  }
  PRODUCT {
    string title
    number price
    number offerprice
    number stock
  }
  ORDER {
    string orderStatus
    string paymentMethod
    string paymentStatus
    string backStockStatus
  }
```

Eleven collections. Shoppers, products and orders are the core; carts, wishlists and wallets each belong to one user; coupons are referenced by their code on the cart and the order; `admins`, `carousels` and `storedimages` stand alone. A shopper's addresses are embedded in the user (up to three), and an order copies the chosen address and the cart lines, so later changes to a product or an address never rewrite an old order.

## Design notes

- **Orders keep their own copy** of each line's final price, the coupon, the wallet amount and the delivery address. An order is a record of what happened, not a live view of the catalogue.
- **`backStockStatus`** makes refunds and restocking happen exactly once: it is claimed atomically before any money or stock moves.
- **`paymentStatus` defaults to `failed`** and flips to `success` only when the payment is confirmed; online orders still unpaid after an hour are cleaned up without restocking.
- **Prices are stored as numbers in rupees**, and `offerprice` is a discount in rupees (validated: never above the price).
- **Photos live in MongoDB** (`users.imageData`, `storedimages`): Render's free disk is wiped on every restart. `imageData` is hidden from normal reads, so it never ends up in a session.
- **The 2023 plan** (published alongside) had no wallet, wishlist or banner collections and modelled the address as its own collection; the as-built schema below is what the app runs on today.

## Every field

<!-- include: database.generated.md -->
