# UKAYVERSE Frontend

React and Vite progressive web app (PWA) for the UKAYVERSE thrift store. All data comes from the Express API through `src/api/client.js`. The frontend holds no database credentials, payment keys, or AI keys.

- Live app: https://thrift-store-seven-ochre.vercel.app
- Backend and API docs: see the root `README.md`

## Setup

```
cd frontend
npm install
cp .env.example .env
npm run dev
```

The app runs at http://localhost:5173. The Vite dev server proxies `/api` to the backend at http://127.0.0.1:4000, so start the backend first.

## Offline mode (service worker)

The service worker runs only in the built app:

```
npm run build
npm run preview
```

Preview runs at http://localhost:4173. Rebuild after any frontend change before testing offline.

## Environment variables

| Name | Value | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | `/api/v1` | Default. Vercel rewrites `/api/*` to the Render API. |

No secrets belong in `frontend/.env`. Only `VITE_`-prefixed values are exposed to the browser, so none of them may be secret.

## Structure

- `src/api/`: the API client. It parses success and error envelopes and throws `ApiError` with the backend error code.
- `src/context/`: `AuthContext` (token and user), `CartContext` (cart, holds, and offer prices), `NetworkStatusContext` (online or offline).
- `src/hooks/`: `useOnlineStatus`.
- `src/pages/`: one component per route.
- `src/components/`: product card, offer form, bottom nav, mobile top bar, offline banner.
- `src/utils/`: currency formatting, order status labels, and photo compression for admin uploads.
- `public/`: icons, `offline.html`, and the favicon.
- `vite.config.js`: PWA manifest, Workbox caching, and the dev proxy.

## Routes

`/` (redirects to `/products`), `/products`, `/products/:id`, `/login`, `/register`, `/ai-assistant`, `/outfits`, `/cart`, `/checkout`, `/offers`, `/orders`, `/orders/:id`, `/payment/success`, `/payment/cancelled`, `/admin/offers` (admin), `/admin/products` (admin), and a custom 404 page.

Logged-in pages redirect to `/login` when there is no token. Admin pages show "Admins only" to customers.

## Payment flow

1. The checkout page sends `POST /api/v1/checkout` with a new `Idempotency-Key` (from `crypto.randomUUID()`) for each attempt.
2. The page sets `window.location.href` to the `checkoutUrl` from the response.
3. `/payment/success` and `/payment/cancelled` never mark an order paid. They read `GET /api/v1/orders/:id` to show the status from the server.

## PWA and offline behavior

- `vite-plugin-pwa` with Workbox generates the service worker and precaches the app shell.
- Manifest: name and short name "UKAYVERSE", start URL `/`, standalone display, portrait orientation, theme and background colors, and 192 and 512 pixel icons, including a maskable icon.
- Cached at runtime: `GET /api/v1/products` (stale-while-revalidate) and product images (cache-first). Nothing else is cached at runtime.
- An offline banner appears when `navigator.onLine` is false. The catalog and the local cart still work.
- Checkout, payment, login, AI search, and outfits are disabled offline, with a message explaining why.

## Viewports

Layouts target these sizes:

- 360×800: no horizontal scroll, bottom nav fully visible.
- 390×844: two-column product grid, sticky bottom bar.
- 412×915: product cards not stretched.
- 800×600: centered layout, maximum width 480px on phones and a multi-column grid on wider screens.

Tested in: `<edit this line to list what you actually checked, for example "Chrome DevTools responsive mode at the four sizes above" or "physical phone at 390×844 only">`

Touch targets are at least 44×44px. Base font size is 16px for inputs and at least 14px elsewhere.

## Lighthouse (mobile preset, live `/products`)

| Category | Score | Minimum |
|---|---|---|
| Performance | 97 | 75 |
| Accessibility | 100 | 85 |
| Best Practices | 100 | 85 |
| SEO | 92 | 80 |

PWA installability was checked in Chrome DevTools, Application tab: manifest valid and service worker active.

## Known limitations

- No automated frontend tests. Verification was manual and with Lighthouse.
- Offline mode serves only cached products. A product that was never loaded while online is not available offline.
- The Render free tier sleeps after about 15 minutes idle. The first API request after that can take 30 to 60 seconds.
- Admin pages are built for desktop and the phone top bar. They are not optimized for small phones.
- The service worker updates automatically (`registerType: 'autoUpdate'`). A user may need one refresh to see a new version.