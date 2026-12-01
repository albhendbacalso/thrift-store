# UKAYVERSE

UKAYVERSE is a thrift store for one-of-a-kind fashion. Every item is quantity one. Customers can add items to a 15-minute cart hold, make offers, pay through PayMongo, and use Gemini to find items by style or occasion.

- Live frontend: https://thrift-store-seven-ochre.vercel.app
- Live API: https://thrift-store-api-jv55.onrender.com/api/v1

## Stack

- Frontend: React, Vite, vite-plugin-pwa (Workbox), React Router
- Backend: Node.js, Express 5, Mongoose, Zod, JWT, bcrypt, helmet, express-rate-limit
- Database: MongoDB Atlas
- Payments: PayMongo Checkout Sessions (test mode) with signed webhooks
- AI: Google Gemini with keyword fallback
- Tests: Jest and Supertest

## Repository layout

- `backend/`: Express API (`src/` organized into config, routes, controllers, services, repositories, models, middleware, patterns, validators, utils), tests in `tests/`
- `frontend/`: React PWA (`src/` with api, components, context, hooks, pages, utils)
- `docs/`: architecture, database, design patterns, AI integration, payment integration, business rules, test plan, code review, contributions
- `postman/`: API collection and environment example

## Setup

### Backend

```
cd backend
npm install
cp .env.example .env
```

Fill in the values in `backend/.env`. Then run:

```
npm run dev
```

The API runs on http://localhost:4000.

### Frontend

```
cd frontend
npm install
cp .env.example .env
npm run dev
```

The app runs on http://localhost:5173. The Vite dev server proxies `/api` to the backend.

The service worker (offline mode) works only in the built app:

```
npm run build
npm run preview
```

Preview runs on http://localhost:4173.

## Environment variables

See `backend/.env.example` and `frontend/.env.example`. Real values go only in `.env` files, which Git ignores. Never commit real keys.

## Tests

```
cd backend
npm test
```

There are 18 tests across 7 suites. They cover health, auth, the product parser, the cart hold, the offer minimum, admin access control, and webhook duplicate handling. The tests run against the database named in `MONGODB_URI` with the name `thrift_store_test`. The test helper refuses to clear any other database.

## Viewports

Layouts are designed for 360×800, 390×844, 412×915, and 800×600.

## Lighthouse (mobile preset, live `/products`)

| Category       | Score | Minimum |
|----------------|-------|---------|
| Performance    | 97    | 75      |
| Accessibility  | 100   | 85      |
| Best Practices | 100   | 85      |
| SEO            | 92    | 80      |

PWA installability was checked in the Application tab (manifest and service worker active).

## Known limitations

- A role change (for example, making a user an admin) takes effect at the next login, because the role is stored in the JWT.
- MongoDB Atlas allows access from `0.0.0.0/0` because the Render free tier has no fixed outbound IPs.
- If a multi-item order goes to `review_required` because an item was already sold, the admin refunds the whole order manually.
- Reconciliation for missed webhooks is not built. Orders stay `pending_payment` until the webhook arrives.
- Product photos are stored in MongoDB as compressed JPEG data URLs, limited to 5 photos per product.
- Admin pages are built for desktop and the phone top bar only.
- `PaymentProvider` has one subclass (`PayMongoProvider`). A second provider (MayaProvider) is not built.
- PayMongo runs in test mode only, using the test card `4343 4343 4343 4345`.
- If Gemini is unavailable, AI search returns keyword results with `meta.aiStatus: "AI_UNAVAILABLE"`.
- An AI-based price suggestion is planned but not built.