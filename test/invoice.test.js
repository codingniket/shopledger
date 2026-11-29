const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Fixtures are constructed in memory. Do not import the server or persistence layer.
function item(overrides = {}) {
  return { id: 1, name: 'Fixture item', sku: 'TEST-1', hsn: '1006', price: 100, qty: 1, ...overrides };
}

function figures(items, coupon = '') {
  return invoice.computeInvoiceFigures({ items, coupon });
}

test('empty invoice has zero totals and no rows', () => {
  assert.deepEqual(invoice.computeInvoiceFigures({}), {
    subtotal: 0, discount: 0, tax: 0, cgst: 0, sgst: 0, total: 0, rows: []
  });
});

test('invoice uses mixed HSN slabs when gstRate is absent', () => {
  const items = [item(), item({ id: 2, hsn: '0405' }), item({ id: 3, hsn: '0902' })];
  const billed = pricing.computeTotals(items, '');
  assert.equal(billed.tax, 35);
  assert.equal(billed.total, 335);
  const actual = figures(items);
  assert.deepEqual(actual, {
    subtotal: 300, discount: 0, tax: 35, cgst: 17.5, sgst: 17.5, total: 335,
    rows: items.map((it, index) => ({ name: it.name, sku: it.sku, hsn: it.hsn,
      qty: 1, price: 100, gstPercent: [5, 12, 18][index], line: 100, lineTax: [5, 12, 18][index] }))
  });
});

test('explicit percentage gstRate is used and GST is split with the odd paisa in CGST', () => {
  const actual = figures([item({ price: 0.2, gstRate: 5 })]);
  assert.equal(actual.tax, 0.01);
  assert.equal(actual.cgst, 0.01);
  assert.equal(actual.sgst, 0);
  assert.equal(actual.total, 0.21);
});

test('zero gstRate remains zero', () => {
  const items = [item({ gstRate: 0 })];
  assert.equal(pricing.computeTotals(items, '').tax, 0);
  assert.equal(figures(items).tax, 0);
});

test('decimal gstRate is accepted as a fractional rate', () => {
  const items = [item({ gstRate: 0.05 })];
  assert.equal(pricing.computeTotals(items, '').tax, 5);
  const actual = figures(items);
  assert.equal(actual.tax, 5);
  assert.equal(actual.rows[0].gstPercent, 5);
});

test('percentage discount respects the cap and reduces taxable value', () => {
  const items = [item({ price: 2000, gstRate: 5 })];
  const billed = pricing.computeTotals(items, 'SAVE10');
  assert.equal(billed.discount, 150);
  assert.equal(billed.tax, 92.5);
  assert.equal(billed.total, 1942.5);
  const actual = figures(items, 'SAVE10');
  assert.equal(actual.discount, 150);
  assert.equal(actual.tax, 92.5);
  assert.equal(actual.total, 1942.5);
});

test('flat discount reduces taxable value before GST', () => {
  const items = [item({ price: 400, gstRate: 5 })];
  assert.equal(pricing.computeTotals(items, 'FLAT50').tax, 17.5);
  const actual = figures(items, 'FLAT50');
  assert.equal(actual.discount, 50);
  assert.equal(actual.tax, 17.5);
  assert.equal(actual.total, 367.5);
});

test('invoice ignores expired coupons and respects minimum order values', () => {
  const items = [item({ gstRate: 5 })];
  assert.equal(pricing.computeTotals(items, 'DIWALI20').discount, 0);
  assert.equal(figures(items, 'DIWALI20').discount, 0);
  assert.equal(pricing.computeTotals(items, 'SAVE10').discount, 0);
  assert.equal(figures(items, 'SAVE10').discount, 0);
});

test('ineligible flat discount does not produce a negative total', () => {
  const actual = figures([item({ price: 10, gstRate: 5 })], 'FLAT50');
  assert.equal(actual.discount, 0);
  assert.equal(actual.total, 10.5);
});

test('invoice normalizes coupon whitespace and case', () => {
  const items = [item({ price: 500, gstRate: 5 })];
  assert.equal(pricing.computeTotals(items, ' save10 ').discount, 50);
  assert.equal(figures(items, ' save10 ').discount, 50);
  assert.equal(figures(items, 'UNKNOWN').discount, 0);
});

test('GST aggregate equals the sum of rounded row taxes', () => {
  const actual = figures([item({ price: 0.03, gstRate: 18 }), item({ price: 0.03, gstRate: 18 })]);
  assert.deepEqual(actual.rows.map(row => row.lineTax), [0.01, 0.01]);
  assert.equal(actual.tax, 0.02);
  assert.equal(actual.total, 0.08);
});

test('invoice agrees with stored billing figures without mutating the order', () => {
  const order = { id: 42, items: [item()], subtotal: 100, discount: 0, tax: 5, total: 105 };
  const before = structuredClone(order);
  assert.equal(invoice.computeInvoiceFigures(order).total, 105);
  const html = invoice.render(order);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice:/);
  assert.match(html, /<td class="r">5%<\/td>/);
  assert.deepEqual(order, before);
});

test('CURRENT BEHAVIOUR: HTML does not warn about a GST-only mismatch when totals match', () => {
  const html = invoice.render({ id: 43, items: [item({ gstRate: 18 })], total: 118, tax: 5 });
  assert.doesNotMatch(html, /Accountant Reconciliation Notice:/);
  assert.match(html, /CGST \+ SGST \(Total GST\)/);
  assert.match(html, /₹18\.00/);
});
