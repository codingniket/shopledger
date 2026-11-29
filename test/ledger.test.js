const test = require('node:test');
const assert = require('node:assert/strict');
const ledger = require('../lib/ledger');

test('string settlement adds numerically and reduces the balance by its amount', () => {
  const db = { nextSettlementId: 1, customers: [{ id: 1, openingBalance: 450,
    totalBilled: 1982.01, totalSettled: 1200 }] };
  const result = ledger.recordSettlement(db, 1, '500', 'cash');
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('invalid settlement amounts do not change the customer or create receipts', () => {
  for (const amount of ['invalid', 'Infinity', 0, -1, '']) {
    const db = { nextSettlementId: 1, customers: [{ id: 1, totalSettled: 1200 }] };
    const before = structuredClone(db);
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, before);
  }
});
