# Business Rules

All money is stored and sent as integer centavos. ₱1.00 is 100 centavos.

## Inventory

- Every item is a one-of-one piece. Quantity is always 1.
- A product has one of three statuses: `available`, `held`, or `sold`.
- Only `available` products appear in the shop listing (`GET /api/v1/products`).
- Admins can see all products, including held and sold ones (`GET /api/v1/admin/products`).
- Product prices must be between ₱20.00 (2000 centavos) and ₱1,000,000.00 (100000000 centavos).
- A product can have up to 5 photos. Photos are JPEG data URLs compressed in the browser, or https links.

## Cart holds (15 minutes)

- Adding an item to the cart holds it for 15 minutes (`HOLD_MINUTES`).
- Another shopper who tries to add a held item gets `409 ITEM_ON_HOLD`.
- An item that is already sold gets `409 ITEM_SOLD`.
- Adding an item that is already in your cart does nothing new (idempotent).
Expired holds are released when products, the cart, or AI search are read, so the item becomes available again.
- Removing an item from the cart releases its hold.

## Offers

- A customer can have one open offer per item. A second open offer on the same item from the same customer gets `409 OFFER_ALREADY_PENDING`. Other customers can still make their own offers.
- An offer must be lower than the asking price. Otherwise: `422 OFFER_NOT_BELOW_ASKING`.
- Offers have a hidden minimum, set to 70% of the asking price by default. Offers below it get `422 OFFER_BELOW_MINIMUM`. The minimum is never sent to the frontend.
- Offer statuses: `pending`, `countered`, `accepted`, `rejected`, `expired`.
- An admin can accept, reject, or counter an offer. A counter is a new price the customer can accept.
- When an offer is accepted, the item is placed in the buyer's cart at the offer price, held for a 30-minute checkout window.
- When one offer is accepted, the other open offers on the same item are rejected.
- If the checkout window ends, the offer price no longer applies. The cart then uses the asking price.

## Checkout

- Checkout needs an `Idempotency-Key` header. Missing it gives `400 IDEMPOTENCY_KEY_REQUIRED`.
- Sending the same key again returns the original order instead of creating a second one.
- Checkout needs a non-empty cart (`409 CART_EMPTY`) and holds that have not expired (`409 HOLD_EXPIRED`).
- Each line uses the offer price when an accepted offer is still inside its window. Otherwise it uses the asking price.
- The server calculates all totals. The frontend never decides a price.
- A new order starts as `pending_payment`.
- Shipping address rules: full name 2 to 100 characters, phone 7 to 20 characters (digits, spaces, `+`, `(`, `)`, `-`), address line 5 to 200 characters, city and province 2 to 100 characters, postal code exactly 4 digits.

## Payment and order status

- Only the PayMongo webhook (`checkout_session.payment.paid`) can mark an order `paid`.
- Before marking an order paid, the server gets the checkout session from PayMongo and checks that the amount matches the order total.
- The payment success page only reads the order status from the server. It never marks an order paid.
- Order statuses:
  - `pending_payment`: waiting for payment.
  - `paid`: payment confirmed and items marked sold.
  - `review_required`: needs admin attention. This happens when the amount does not match, or when an item was sold to someone else before payment finished.
  - `cancelled` and `expired`: allowed by the data model. The current code does not set them automatically.
- When an order is `review_required` with more than one item, the admin refunds the whole order by hand. Items that were already marked sold stay sold.
- If a webhook is delivered twice, the second one is ignored. Each event ID is stored.

## Accounts and roles

- Customers and admins both log in with email and password. Passwords are hashed with bcrypt.
- The role (`customer` or `admin`) is stored in the JWT. A role change takes effect at the user's next login.
- Admin-only routes return `403 FORBIDDEN` for customers.
- Login and registration allow 10 failed attempts per 15 minutes per IP address. Successful requests are not counted. The limit is stored in memory, so it resets when the server restarts.
## AI search and outfits

- AI search and outfit building require login.
- AI search and outfit building are limited to 10 requests per minute per signed-in user.
- Results come from database records only. Gemini chooses from the matching products, and the server checks every returned ID against the database.
- If Gemini fails or times out, the server returns keyword results with `meta.aiStatus: "AI_UNAVAILABLE"`, and the request still returns HTTP 200.
- Outfit styles: `streetwear`, `minimalist`, `y2k`, `old-money`.