# `tdb-prasadam-frontend`

A mobile-first Kerala temple prasadam pre-order web application built with React, TypeScript (strict mode), Tailwind CSS, React Router, TanStack Query, and Vitest.

## Run & Test Steps

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server at http://localhost:5173
npm run build    # Type-check with tsc -b and build production bundle
npm test         # Run Vitest test suite once (9 test files, 44 tests)
```

### Simulated Network Testing

- Default mock API latency: random **200–1000 ms** per call with **10%** failure rate (`NETWORK_ERROR`).
- Append `?failRate=1` in the URL to force failures and test error-with-retry states, or `?failRate=0` to disable random failures.

## Keyboard Walkthrough

1. Press `Tab` on initial load to reveal and focus the **Skip to main content** link, then press `Enter` to jump to `#main-content` (skipping the header navigation).
2. `Tab` to **Temple** and use Arrow keys to pick a temple (`?temple=` updates in the URL without stealing focus).
3. `Tab` to **Search prasadam** to filter offerings case-insensitively.
4. `Tab` to any **Add to cart** button and press `Enter` or `Space` to add offerings.
   - Adding from a different temple moves focus to **Replace cart** inside the confirmation dialog; choosing **Replace cart** or **Keep current cart** restores focus sensibly.
5. In **Your Offering Cart**, `Tab` to `−`, `+`, or **Remove** buttons; removing an item moves focus to the next/previous **Remove** button or the cart heading when emptied.
6. `Tab` through **Devotee name**, **Indian mobile number**, **Collection counter**, **Collection date**, and **Place order**.
   - On invalid submit, focus moves to the first invalid field and a live region announces errors.
   - On failed submission, focus moves to the alert message so keyboard users can retry.
7. On successful submission, the route changes to `/confirmation`, `document.title` updates, and focus moves to the **Order Confirmed** heading above the counter token.
8. Use **Staff Orders** (`/orders`) in the header to filter by date, status, or phone (`Tab` + Arrow keys), paginate, and cancel confirmed orders inside a native `<dialog>` modal (Escape/Close blocked while cancelling).

## Assumptions

- Item prices are whole INR integers formatted with `Intl.NumberFormat('en-IN')` (`maximumFractionDigits: 0`).
- `dailyLimit` is the temple's total quantity per `(templeId, collectionDate)` across all devotees (counting `confirmed` and `collected` orders; `cancelled` orders release quota).
- Confirmation state is passed via React Router `location.state`, so refreshing `/confirmation` preserves the token while opening `/confirmation` directly in a new tab redirects to `/`.
- Serif headings use a system serif font stack (`Georgia, 'Palatino Linotype', 'Book Antiqua', serif`) so typography works offline.

## Known Limits

- **No payment**: Order placement generates a counter token without online payment processing.
- **No staff login**: `/orders` is directly accessible from the header navigation without authentication.
- **Orders reset on reload**: Mock API data is stored in memory, so created/cancelled orders and token numbers reset on page reload (the cart itself persists in `localStorage`).
- **`oxlint` blocked on laptop**: Running `npm run lint` (`oxlint`) is blocked by a Windows Application Control policy on the `oxlint` native binary.

## Problem Pull Requests

- **P1 (Temple selector, prasadam items list & design system)**: https://github.com/nandusa432/tdb-prasadam-frontend/pull/2
- **P2 (Persistent cart, `en-IN` currency & validated order form)**: https://github.com/nandusa432/tdb-prasadam-frontend/pull/3
- **P3 (Order submission, idempotency, cart lock & counter token)**: https://github.com/nandusa432/tdb-prasadam-frontend/pull/4
- **P4 (Staff orders list, URL filters, pagination & dialog cancel)**: https://github.com/nandusa432/tdb-prasadam-frontend/pull/5
- **P5 (360px mobile polish, keyboard/screen-reader accessibility & final README)**: https://github.com/nandusa432/tdb-prasadam-frontend/pull/6
