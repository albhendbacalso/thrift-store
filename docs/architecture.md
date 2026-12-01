# Architecture

UKAYVERSE is one repository with two deployable apps and three external services.

## System diagram

```
Browser (phone or desktop)
   |
   |  HTTPS
   v
Vercel: React PWA (frontend/)
   |  /api/* rewritten to the API
   v
Render: Express API (backend/)  <---- webhook POST ---- PayMongo
   |        |                      
   |        +--- HTTPS ---> PayMongo Checkout Sessions API
   |        +--- HTTPS ---> Google Gemini API (AI search and outfits)
   v
MongoDB Atlas (database)
```

## Hosting

| Part | Service | Source folder |
|---|---|---|
| Frontend (PWA) | Vercel | `frontend/` |
| Backend API | Render | `backend/` |
| Database | MongoDB Atlas (M0) | none (data only) |
| Payments | PayMongo, test mode | none (external API) |
| AI | Google Gemini | none (external API) |

The Vercel `vercel.json` rewrites `/api/*` to the Render API and sends every other path to `index.html`, so React Router routes work on refresh.

## Backend layers

- `routes/`: URL paths, middleware (`requireAuth`, `requireRole('admin')`, rate limiters).
- `controllers/`: read the request and send the response envelope.
- `services/`: business rules (holds, offers, checkout, webhook, AI, outfits).
- `repositories/`: product data access.
- `models/`: Mongoose schemas.
- `patterns/`: payment provider base class, PayMongo subclass, and factory.
- `validators/`: Zod schemas for request bodies, queries, and params.
- `middleware/`: auth, roles, rate limits, error handling, request IDs.
- `utils/`: money helpers, signature check, AI parsing.
- `config/`: database connection and Swagger UI.

## Frontend structure

- `src/api/client.js`: the only place that calls the API. It parses success and error envelopes and throws `ApiError`.
- `src/context/`: `AuthContext` (token and user), `CartContext` (cart and holds), `NetworkStatusContext` (online or offline).
- `src/pages/`: one component per route.
- `src/components/`: shared UI such as product cards, the bottom nav, the mobile top bar, and the offline banner.
- `src/utils/`: currency formatting, order status labels, image compression.
- `vite.config.js`: PWA manifest, Workbox caching rules, and the dev proxy to port 4000.

## Request path security

- `helmet` sets security headers.
- CORS allows only `FRONTEND_ORIGIN`.
- Rate limits: auth (10 failed attempts per 15 minutes per IP), AI and outfits (10 per minute per user).
- JWT with a secret from the environment, 1-hour expiry.
- Every admin route runs `requireAuth` and then `requireRole('admin')`.
- Errors return a `requestId` and never a stack trace.

## Known limitations

- The API and the frontend are deployed separately, so a Render cold start (30 to 60 seconds on the free tier) delays the first request after idle time.
- The database allows connections from `0.0.0.0/0` because Render's free tier has no fixed outbound IP.