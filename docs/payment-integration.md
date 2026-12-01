# Payment Integration

UKAYVERSE uses PayMongo Checkout Sessions in test mode. No real money is charged.

## Checkout flow

1. The customer adds items to the cart. Each item is held for 15 minutes.
2. The customer submits a shipping address to `POST /api/v1/checkout` with an `Idempotency-Key` header.
3. The server builds the order from the cart. Each line uses the offer price if an accepted offer is inside its 30-minute window, otherwise the asking price. All amounts are integer centavos.
4. The server calls PayMongo `POST https://api.paymongo.com/v1/checkout_sessions` with the line items, a success URL (`/payment/success?orderId=...`), and a cancel URL (`/payment/cancelled?orderId=...`). Each line item must be at least ₱20.00 (2000 centavos).
5. The server saves `providerCheckoutId` and `checkoutUrl` on the order, sets the status to `pending_payment`, and returns `checkoutUrl`.
6. The frontend redirects the browser with `window.location.href = checkoutUrl`.
7. The customer pays on PayMongo's page. Test card: `4343 4343 4343 4345`, any future expiry date, CVC `123`.
8. PayMongo sends the `checkout_session.payment.paid` event to `POST /api/v1/webhooks/paymongo`.
9. The server verifies the signature, re-fetches the session from PayMongo, checks the amount, marks the items sold, and marks the order `paid`.
10. The success page calls `GET /api/v1/orders/:id` to read the status. It never marks an order paid.

## Webhook signature verification

- The webhook route is mounted before `express.json`, so the raw request body is kept.
- The `Paymongo-Signature` header contains a timestamp (`t=`) and a signature (`te=` for test mode, `li=` for live mode).
- The signed string is `${t}.${rawBody}`, hashed with HMAC-SHA256 using `PAYMONGO_WEBHOOK_SECRET`.
- Signatures older than 5 minutes are rejected.
- The comparison uses `crypto.timingSafeEqual`.
- An invalid signature returns `401 INVALID_SIGNATURE`, and nothing changes in the database.

## Idempotency

- Each event ID is stored in the `WebhookEvent` collection with a unique index.
- A repeated event returns `{ duplicate: true }` and does nothing.
- If an order is already paid, a new event returns `{ alreadyProcessed: true, status }`.
- If processing fails, the stored event ID is deleted so PayMongo's retry can run again.

## Amount check before marking paid

- The server re-fetches the checkout session from PayMongo.
- If the paid amount does not equal the order's `totalCentavos`, the order becomes `review_required`.

## Item sale

- Each item is marked sold with a guarded update. The update succeeds only if the item is held by this buyer, still available, or already sold to this order.
- If any item cannot be sold, the order becomes `review_required`.

## Secrets

- `PAYMONGO_SECRET_KEY` and `PAYMONGO_WEBHOOK_SECRET` exist only in the backend environment: Render and the local `backend/.env`.
- The frontend never receives payment keys.
- PayMongo API calls use HTTP Basic authentication with the secret key followed by a colon.

## Known limitations

- Missed webhooks are not reconciled. An order can stay `pending_payment` if the webhook never arrives. A planned fix is an endpoint or job that queries PayMongo for old `pending_payment` orders.
- If a multi-item order becomes `review_required`, the admin refunds the whole order manually in PayMongo. Items already marked sold stay sold.
- The `cancelled` and `expired` statuses exist in the data model, but the code does not set them automatically.
- Only PayMongo test mode is used. Live payments are not enabled.