# Decisions

This document outlines the architectural decisions, trade-offs, and assumptions made during the development of this POS workflow.

**A Note on My Background:**
My primary expertise is in Frontend development. Building a highly concurrent, multi-tenant POS backend with strict data-layer security boundaries was a new and complex challenge for me. To understand how these concepts are professionally implemented, I used AI as an educational tool and pair-programmer. While I conceptually understand the mechanisms below, I am still actively learning how to build and modify advanced backend architectures from scratch.

### 1. Tenant & Role Flow (Identity)
The system extracts `tenantId` and `role` from the JWT upon login (`middleware/auth.js`). This guarantees that every downstream database query inherently includes `{ tenantId: req.user.tenantId }`. 
*The Ambiguity:* The spec left the handling of missing tenants open. In my implementation, if a token is valid but lacks a `tenantId`, it shouldn't proceed. However, the strict block (`if (!req.user.tenantId) throw...`) was omitted due to time constraints, but it is a known gap that should be closed at the middleware level.

### 2. Search & N+1 Fix
The search endpoint (`GET /api/products`) uses a single MongoDB `$or` query rather than resolving relationships iteratively. 
*Indexes:* I added `{ tenantId: 1, barcode: 1 }` and a text index on `{ tenantId: 1, name: 'text' }`. `tenantId` is placed first in the compound index because it provides the highest cardinality and isolates the data immediately before filtering by barcode or text.

### 3. Server-Trusted Prices vs. Client Cart
The frontend cart is purely presentational. When `POST /api/orders` is called, the server only accepts `productId` and `quantity`. The server fetches the true `price` and `costPrice` directly from the database to compute the totals. The client cannot dictate prices.

### 4. No-Oversell Guarantee & Concurrency
To prevent overselling the last unit of a product, the backend uses MongoDB's optimistic concurrency control during the update:
```javascript
Product.findOneAndUpdate(
  { _id: item.productId, stock: { $gte: item.quantity } },
  { $inc: { stock: -item.quantity } }
)
```
*Where it breaks:* Due to the lack of a Replica Set in my local environment, I opted for a manual rollback loop instead of `session.startTransaction()`. If the Node server crashes during this loop, the manual rollback will fail, leaving the DB in an inconsistent state. A true ACID transaction is required for production.

### 5. Margin Block at the Data Layer
To ensure cashiers never see `costPrice` or margin, the boundary is enforced in the DB projection. In the `GET /api/orders/:id` endpoint, the code applies `select: req.user.role === 'cashier' ? '-costPrice' : ''`. Hiding it in React is unsafe; stripping it before serialization guarantees safety.

### 6. Webhook Idempotency
The webhook endpoint is protected by an HMAC SHA-256 signature. Idempotency is handled simply: if the webhook fires for an order that is already marked as `paid`, it immediately returns a `200 OK` without modifying the database again.

### 7. Trade-offs and Pushbacks
*What I cut:* I did not implement caching for the Admin Sales Report. Computing aggregations on every request is inefficient. If time permitted, I would cache the result in Redis or memory and invalidate it inside the webhook handler when a new paid order arrives.
*Pushback:* If a PM handed me this, I would push back on processing payments synchronously without a dead-letter queue. If the webhook fails to update the DB, the payment provider might retry, but having our own background job queue to reconcile missing payments is safer for a POS system.
