const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');

const fixture = () => ({ orders: [
  { id: 1, date: '28/12/2021' }, { id: 4, date: '30/01/2022' },
  { id: 8, date: '15/03/2022' }, { id: 2, date: '05/01/2022' }
] });

test('order history sorts newest first across months and years', () => {
  assert.deepEqual(orders.list(fixture()).map(o => o.id), [8, 4, 2, 1]);
});

test('date range filters compare full dates with inclusive boundaries', () => {
  assert.deepEqual(orders.list(fixture(), { from: '2022-01-01', to: '2022-01-29' }).map(o => o.id), [2]);
  assert.deepEqual(orders.list(fixture(), { from: '05/01/2022', to: '30/01/2022' }).map(o => o.id), [4, 2]);
});
