const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('exact sellable quantity is accepted while wholesale holds remain protected', () => {
  assert.equal(inventory.check([{ id: 1, stock: 4, reserved: 3 }], [{ id: 1, qty: 1 }]).ok, true);
  assert.equal(inventory.check([{ id: 1, stock: 4, reserved: 3 }], [{ id: 1, qty: 2 }]).ok, false);
  assert.equal(inventory.check([{ id: 1, stock: 1, reserved: 0 }], [{ id: 1, qty: 1 }]).ok, true);
});

test('cancellation restores physical stock once without changing wholesale holds', () => {
  const db = { products: [{ id: 1, stock: 4, reserved: 3 }],
    orders: [{ id: 7, status: 'pending', items: [{ id: 1, qty: 2 }] }] };
  assert.equal(orders.cancel(db, 7).ok, true);
  assert.equal(db.products[0].stock, 6);
  assert.equal(db.products[0].reserved, 3);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.equal(orders.cancel(db, 7).ok, false);
  assert.equal(db.products[0].stock, 6);
});
