const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');

test('invoice matches the billed total and HSN GST breakdown for a rice sale', () => {
  const order = { id: 1, items: [{ id: 1, name: 'Rice', hsn: '1006', price: 640, qty: 1 }],
    subtotal: 640, discount: 0, tax: 32, total: 672 };
  const actual = invoice.computeInvoiceFigures(order);
  assert.equal(actual.total, 672);
  assert.equal(actual.tax, 32);
  assert.equal(actual.cgst, 16);
  assert.equal(actual.sgst, 16);
  assert.equal(actual.rows[0].gstPercent, 5);
  assert.equal(actual.rows[0].lineTax, 32);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice:/);
});
