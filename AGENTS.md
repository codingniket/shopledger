# ShopLedger

## Current stack

- Node.js with CommonJS modules, Express 4, and body-parser 1.
- Plain HTML, CSS, and browser JavaScript; no frontend build step.
- Business data is stored in `data/db.json`, read and rewritten synchronously by `lib/store.js`.
- `config.js` contains shop details, tax rates, inventory settings, coupons, and the admin key.

## Module map

- `server.js`: Express entry point, static UI, API router mounting, and printable invoice endpoint.
- `public/`: browser UI for sales, orders, customer khata, and inventory/GST audit.
- `routes/products.js`: product catalog and active coupons.
- `routes/orders.js`: order listing, creation, lookup, and cancellation.
- `routes/customers.js`: customer balances and settlements.
- `routes/reports.js`: dashboard, GST reconciliation, pricing preview, and admin export.
- `lib/store.js`: JSON persistence and audit entries.
- `lib/orders.js`: order records, cancellation, and filtering.
- `lib/inventory.js`: sellable stock, availability checks, deduction, and release.
- `lib/pricing.js`, `lib/tax.js`, `lib/coupons.js`: order totals, GST, and coupon validation/calculation.
- `lib/ledger.js`: customer credit limits, khata debits, reversals, and settlements.
- `lib/invoice.js`: invoice calculations and printable HTML.
- `lib/reports.js`: dashboard summaries and invoice/ledger reconciliation.
- `lib/dates.js`: date formatting, normalization, and fiscal-year helpers.

## Commands

Run from the repository root:

- `npm start` or `node server.js`: starts the app on `PORT`, defaulting to 3000.
- `npm test`: currently prints `Error: no test specified` and exits with status 1; it does not run tests.
- No build or lint scripts are defined in `package.json`.

## Rules for changes

- Write characterization tests for existing behavior before changing behavior.
- Change only the module the ticket is about. Keep characterization tests scoped to that module; do not refactor unrelated modules.
- Tests must never read, write, replace, or otherwise touch `data/db.json`. Use isolated fixtures or in-memory data.
- Add no dependencies.
