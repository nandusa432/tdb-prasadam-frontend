# `tdb-prasadam-frontend`

A temple prasadam pre-order web application built with React, TypeScript (strict mode), Tailwind CSS, React Router, TanStack Query, and Vitest.

## Scripts

```bash
npm run dev      # Start Vite dev server
npm run build    # Type-check with tsc -b and build production bundle
npm test         # Run Vitest unit/component tests once
npm run lint     # Run oxlint
```

## Mock API (`src/api/`)

All data is stored in memory using a deterministic seed (`src/api/seed.ts`):

- **2 temples**: Sabarimala Sree Dharma Sastha Temple and Guruvayur Sree Krishna Temple
- **9 prasadam items per temple** (18 total): includes `Aravana` (₹100), `Appam` (₹50), and 1 inactive item per temple
- **2 counters per temple** (4 total)
- **50 orders** dated around today with `confirmed`, `collected`, and `cancelled` statuses

### Endpoints

- `getTemples()`
- `getItems(templeId)`
- `getCounters(templeId)`
- `createOrder(request)` — idempotent on `requestId`, computes prices server-side, and rejects inactive items, past local dates, wrong-temple counters, and quantities exceeding an item's daily limit
- `getOrders(query)` — filters by `templeId`, `status`, `collectionDate`, and `search`
- `cancelOrder(orderId)` — cancels a `confirmed` order

### Simulated Network Behaviour

- Default latency: random **200–1000 ms** per call
- Default failure rate: **10%** (`ApiError` with code `'NETWORK_ERROR'`)
- Override failure rate in the browser via query string: `?failRate=1` forces failures, `?failRate=0` disables random failures
- Override delay/failure rate in tests via `configureMockApi(...)` and `resetMockApiConfig()`
