# Database

UKAYVERSE uses MongoDB Atlas (cluster Cluster0, M0 free tier) through Mongoose 9. The app connects as the `thrift_app` user, which has readWrite access. Live data is in `thrift_store`. Tests use `thrift_store_test`, and the test helper refuses to clear any other database.

## Collections

| Collection | Model file | Purpose |
|---|---|---|
| users | `models/User.js` | Customer and admin accounts. Stores name, email, bcrypt password hash, and role. |
| products | `models/Product.js` | One-of-one items with status, price, photos, measurements, and hold data. |
| carts | `models/Cart.js` | One cart per user, with held items and hold expiry times. |
| offers | `models/Offer.js` | Offers on products, with amounts, status, and checkout window. |
| orders | `models/Order.js` | Orders with items, shipping address, totals, status, and PayMongo IDs. |
| webhookevents | `models/WebhookEvent.js` | Stored PayMongo event IDs for duplicate detection. |

## Key fields

- **Money:** every amount is an integer in centavos (fields ending in `Centavos`). The database never stores decimal pesos.
- **Product status:** `available`, `held`, or `sold`. Hold fields are `heldBy` and `holdExpiresAt`. A sold item has `soldOrderId`.
- **Product photos:** `imageUrls` holds up to 5 entries. Each is a JPEG data URL (400,000 characters at most) or an https link. Photos are stored inside the product document, which stays well under MongoDB's 16 MB document limit.
- **Hidden fields:** `heldBy` and `minimumOfferCentavos` are not returned in API responses.
- **Offer fields:** `amountCentavos`, `counterAmountCentavos`, `checkoutPriceCentavos`, `checkoutExpiresAt`, `status`.
- **Order fields:** `userId`, `items` (each with product ID, name, unit price, and source `offer` or `asking`), `shippingAddress`, `subtotalCentavos`, `totalCentavos`, `status`, `paymentProvider`, `providerCheckoutId`, `checkoutUrl`, `paidAt`.

## Indexes and uniqueness

- `orders`: unique index on `{ userId, idempotencyKey }`. This makes a repeated checkout with the same key return the original order.
- `webhookevents`: unique index on `eventId`. This makes a repeated webhook a no-op.
- Registration checks for an existing email and returns `409 EMAIL_TAKEN`.

## Relationships

- An order references its buyer by `userId` and its products by product ID inside `items`.
- An offer references a product and a user.
- A cart belongs to one user.
- Products are not copied into orders at purchase time, except for the name and unit price stored on each order line.

## Limitations

- Atlas allows connections from `0.0.0.0/0` because Render's free tier has no fixed outbound IP. A production system would use an IP allowlist or private networking.
- Photos are stored in the database, not in object storage. This is simple but makes product documents larger.
- There are no automatic backups configured in this project. Atlas M0 provides limited backup options.