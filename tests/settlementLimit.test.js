import test from 'node:test';
import assert from 'node:assert/strict';
import { initialSettlement, settlementLimit, settlementMatched, verifiedAmount } from '../src/systems/petty-cash/services/settlementLimit.js';

test('each electronic settlement starts at 97.5% of its own total', () => {
  for (const mode of ['Card', 'GPay', 'Paytm', 'PhonePe']) {
    assert.equal(initialSettlement(mode, 10000), '9750');
    assert.equal(settlementLimit(mode, 10000), 9750);
    assert.equal(initialSettlement(mode, 0), '');
  }
});

test('round down to paise to retain at least 2.5%', () => {
  assert.equal(settlementLimit('Card', 100.01), 97.5);
  assert.equal(settlementLimit('Paytm', 99.99), 97.49);
  assert.equal(initialSettlement('GPay', 0.01), '');
  assert.equal(settlementLimit('PhonePe', 0.4), 0.39);
});

test('cash retains the entire total, less any other cash deposits', () => {
  assert.equal(initialSettlement('Cash', 10000), '10000');
  assert.equal(settlementLimit('Cash', 100.01, 60.02), 39.99);
  assert.equal(settlementLimit('Cash', 100, 100), 0);
});

test('the exact reserve is matched only for electronic settlements', () => {
  for (const mode of ['Card', 'GPay', 'Paytm', 'PhonePe']) {
    assert.equal(settlementMatched(mode, 10000, 9750), true);
    assert.equal(settlementMatched(mode, 10000, 9749.99), false);
    assert.equal(settlementMatched(mode, 10000, 9750.01), false);
    assert.equal(settlementMatched(mode, 99.99, 97.49), true);
    assert.equal(settlementMatched(mode, 0.01, 0), false);
  }
  assert.equal(settlementMatched('Cash', 10000, 9750), false);
  assert.equal(settlementMatched('Cash', 10000, 10000), true);
});

test('matched electronic amounts count fully towards verified totals without crediting partial cash', () => {
  assert.equal(verifiedAmount('Card', 10000, 9750), 10000);
  assert.equal(verifiedAmount('GPay', 10000, 9749.99), 9749.99);
  assert.equal(verifiedAmount('Cash', 10000, 9750), 9750);
  assert.equal(verifiedAmount('Paytm', 99.99, 97.49), 99.99);
  assert.equal(verifiedAmount('PhonePe', 100, 0), 0);
});
