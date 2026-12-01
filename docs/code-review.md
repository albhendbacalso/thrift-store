# Code Review

This is a self-review of the backend and frontend, done before the defense. No peer review was done. The project is an individual project, so the review was done by the author.

## What was checked

- Money handling, authorization, input validation, error responses, payment verification, and secrets handling.
- Every admin route for `requireAuth` and `requireRole('admin')`.
- Every route that changes data for input validation.
- The webhook for signature checking, idempotency, and amount checks.
- The Git history for leaked secrets (no matches for PayMongo, Gemini, or MongoDB connection strings).

## Strengths

- All money is stored and sent as integer centavos.
- The webhook is verified on the raw body with HMAC-SHA256 and a 5-minute window. The amount is checked against PayMongo before an order is marked paid.
- Checkout uses an `Idempotency-Key`, and a repeated key returns the original order.
- Only the server can mark an order paid. The success page reads status from the API.
- Passwords are hashed with bcrypt (cost 12). JWTs are signed with an environment secret.
- Admin routes are protected by both authentication and role middleware.
- Responses use one envelope format. Errors include a `requestId` and never a stack trace.
- Secrets are read from environment variables. The `.env` files are ignored by Git.

## Issues found and fixed during development

- Two route files overwrote existing public product code and caused a server crash. Fixed by restoring the files and using separate admin file names.
- The webhook route was mounted twice. The second mount was dead code. Fixed to one mount before JSON parsing.
- An accepted offer did not reach the cart, so checkout ignored it. Fixed.
- Cart totals used the asking price instead of the offer price. Fixed.
- Order responses returned a `null` request ID on 404. Fixed.
- Mongoose's deprecated `new: true` option was replaced with `returnDocument: 'after'`.
- Frontend checkout validation did not match backend rules. Fixed so both use the same limits.
- Gemini's reason text used prices in centavos, which the model misread. Prices are now sent in pesos.

## Open issues

- Malformed ID validation has no dedicated automated test.
- The `review_required` path has no automated test.
- Missed webhooks are not reconciled. An order can stay `pending_payment`.
- The login rate limiter is in memory, so it resets on restart.
- A role change takes effect only at the next login, because the role is in the JWT.
- The database allows connections from `0.0.0.0/0`, because the Render free tier has no fixed outbound IP.
- Product photos are stored in the database. Object storage would be a better long-term choice.
- Admin pages are built for desktop and the phone top bar only.
- The AI reason text can include details that are not in the product record. Results are labeled AI-Assisted, and the product itself comes from the database.
- Dependency audit reports 18 moderate vulnerabilities. They were not fixed with `npm audit fix --force`, because that can break the app.

## Planned improvements (in priority order)

1. Add tests for malformed IDs and the `review_required` path.
2. Add webhook reconciliation for `pending_payment` orders.
3. Move photos to object storage.
4. Restrict the database network access when hosting allows it.