# Design Patterns and OOP

The backend uses layered MVC-style organization, a factory for payment providers, and an abstract base class with a concrete subclass. Each pattern below points to the file where it appears.

## 1. Layered architecture (MVC-style)

Requests flow through these layers:

- **Routes** (`backend/src/routes/`): map URLs to controllers and attach middleware such as `requireAuth`, `requireRole('admin')`, and the rate limiters.
- **Controllers** (`backend/src/controllers/`): read the request, call a service, and send the response envelope (`success`, `data`, `meta` or `error`, `requestId`).
- **Services** (`backend/src/services/`): hold the business rules. Examples: `cart.service.js` (15-minute holds), `offer.service.js` (hidden minimum, one open offer per customer per item), `checkout.service.js`, and `webhook.service.js`.
- **Models** (`backend/src/models/`): Mongoose schemas for User, Product, Cart, Offer, Order, and WebhookEvent.
- **Repositories** (`backend/src/repositories/`): wrap product data access. `product.repository.js` exposes `findMany`, `findById`, `claimProduct`, `extendHold`, `releaseHold`, and `releaseExpiredHolds`.

Controllers do not contain business rules, and services do not send HTTP responses.

## 2. Creational pattern: Factory

**File:** `backend/src/patterns/paymentProviderFactory.js`

`getPaymentProvider(name)` looks up the name in a registry (`{ paymongo: PayMongoProvider }`), creates the provider once, and returns the cached instance. Callers ask for a provider by name and never call `new PayMongoProvider()` themselves. If no name is given, the factory uses `PAYMENT_PROVIDER` from the environment, or `paymongo` by default.

Callers:
- `checkout.service.js` calls `getPaymentProvider()`.
- `webhook.service.js` calls `getPaymentProvider('paymongo')`.

## 3. Abstract base class with a concrete subclass (Strategy-style)

**Files:** `backend/src/patterns/PaymentProvider.js` (base) and `backend/src/patterns/PayMongoProvider.js` (subclass)

- The base class `PaymentProvider` cannot be instantiated. Its constructor checks `new.target` and throws if the base class is used directly.
- It declares two abstract operations:
  - `createCheckout(input)`: must return `{ checkoutId, checkoutUrl }`.
  - `verifyWebhook(rawBody, signatureHeader)`: verifies a webhook signature.
  - Calling either one on a subclass that does not implement it throws an error.
- `PayMongoProvider` extends `PaymentProvider` and implements both operations. It also has `getCheckoutSession(id)`, which the webhook uses to re-check the amount before marking an order paid.

**Composition:** `CheckoutService` holds a provider and calls `createCheckout`. It stores the provider name, checkout ID, and checkout URL on the order. The services depend on the base class's interface, not on PayMongo's code, so swapping providers does not require changing the checkout logic.

**Current limit:** Only one subclass exists (`PayMongoProvider`). A second provider, MayaProvider, is not built. The base class and factory make it a matter of writing a subclass and adding it to the registry. This pattern is prepared for a second provider, but it has not yet been used with one.

## 4. Middleware chain

Express runs middleware in order. Admin routes use `requireAuth` (401 `UNAUTHENTICATED` or `INVALID_TOKEN`), then `requireRole('admin')` (403 `FORBIDDEN`), then the controller. Each step either passes control on or ends the request.

## 5. Object-oriented use

OOP appears mainly in the payment provider classes (sections 3 above) and the `AppError` class used for error responses. Most other modules are plain functions. The design relies on modules and functions for business logic, with classes only where a shared interface is needed.

## Summary

| Pattern | Type | Where |
|---|---|---|
| Layered MVC-style architecture | Architectural | `routes/`, `controllers/`, `services/`, `models/` |
| Factory with registry and cache | Creational | `patterns/paymentProviderFactory.js` |
| Abstract base class with subclass | Behavioral (Strategy-style) | `patterns/PaymentProvider.js`, `patterns/PayMongoProvider.js` |
| Middleware chain | Behavioral | `middleware/`, admin routes |