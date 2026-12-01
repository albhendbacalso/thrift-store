# Test Plan

## Scope

The backend has automated tests with Jest and Supertest, and an API collection in Postman. The frontend is tested by hand on the viewports listed in the README, and by Lighthouse on the live site.

## Automated tests (Jest and Supertest)

Run with `cd backend && npm test`. The current result is 18 tests in 7 suites, all passing.

| Suite | Tests | What it checks |
|---|---|---|
| `health.test.js` | 3 | Health endpoint returns the success envelope. Unknown routes return 404 with a `requestId`. An unsigned webhook returns 401 `INVALID_SIGNATURE`. |
| `auth.test.js` | 3 | Cart without a token returns 401 `UNAUTHENTICATED`. AI search without a token returns 401. A garbage bearer token returns 401 `INVALID_TOKEN`. |
| `parser.test.js` | 3 | "tops under 500" gives category `tops` and a maximum of 50000 centavos. "something for sneakers" gives category `shoes`. A query with no filters gives no category. |
| `cart.test.js` | 2 | A second shopper gets 409 `ITEM_ON_HOLD` for a held item. The cart returns `holdExpiresAt`. |
| `offer.test.js` | 2 | An offer of 50000 against an asking price of 100000 returns 422 `OFFER_BELOW_MINIMUM`. An offer of 80000 returns 201. |
| `webhook.test.js` | 2 | The same event ID twice marks the order paid once. A new event for an already paid order returns `alreadyProcessed`. |
| `admin.test.js` | 3 | No token returns 401 on admin routes. A customer gets 403 `FORBIDDEN`. An admin gets 200. |

### Test setup

- Tests run against the MongoDB Atlas database `thrift_store_test`, set by `MONGODB_URI`. The helper refuses to clear any other database name.
- `tests/helpers/env.js` sets test-only values for `JWT_SECRET` and `PAYMONGO_WEBHOOK_SECRET`.
- The payment provider is mocked in the webhook tests, so no real PayMongo calls are made.
- Jest runs with `--runInBand` and a 120-second timeout (`backend/jest.config.js`).

### Known gaps

- **ID validation** has no dedicated test. Invalid IDs are covered only indirectly. Unknown product and order IDs return 404 (checked in Postman). A focused test for malformed IDs is not written.
- The `review_required` path (amount mismatch or item conflict) has no automated test. It is covered by code review only.
- Gemini ranking is not tested with a live key in the suite. The parser is tested, and the fallback is checked manually and in Postman (`aiStatus` must be one of the known values).

## API tests (Postman)

The collection `postman/collection.json` has 32 requests and 68 assertions. It covers auth, products, offers, cart, checkout, orders, AI, outfits, webhooks, and admin. It runs on the live Render URL.

Latest run: **68 passed, 0 failed**.

The run creates test data: one customer account, one pending order, and one product named "Postman Test Jacket."

## Manual tests

| Check | Expected result | Status |
|---|---|---|
| Phone 360×800 | No horizontal scroll, bottom nav fully visible | Checked in Chrome DevTools responsive mode |
| Phone 390×844 | Two-column product grid, sticky bottom bar | Checked in Chrome DevTools responsive mode |
| Phone 412×915 | Cards not stretched | Checked in Chrome DevTools responsive mode |
| Desktop 800×600 | Centered layout | Checked in Chrome DevTools responsive mode |
| Offline | Banner shows. Cached catalog and cart still work. Checkout, login, and AI are disabled with a message. | Tested on the built app (`npm run build`, `npm run preview`) |
| Sandbox payment | Test card leads to the success page. Order shows `paid` after the webhook. | Tested live (order status `paid`) |
| Photo upload | Previews appear. Photo shows on the card and product page. | Tested live |

## Lighthouse (live `/products`, mobile preset)

Performance 97, Accessibility 100, Best Practices 100, SEO 92. Minimums: 75, 85, 85, 80. PWA installability was checked in the Application tab (manifest and service worker active).