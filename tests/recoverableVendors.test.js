import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchRecoverableVendors, withRecoverableVendors } from '../src/systems/purchase/utils/recoverableVendors.js';

const party_name = 'SATYAM AGENCY';
const madhura = { shop_name: 'MADHURA', party_name, is_excluded: true };

test('three excluded PO rows restore Satyam for Madhura without any pending item', async () => {
  const db = { from(table) {
    return {
      select() { return this; }, order() { return this; }, or() { return this; },
      eq(key, value) {
        assert.equal(key, 'po_status');
        assert.equal(value, 'excluded');
        return this;
      },
      range() {
        return { data: table === 'purchase_approved_indent_items'
          ? [1, 2, 3].map(id => ({ id, party_name, indent_id: 42 })) : [] };
      },
      in(key, values) {
        assert.equal(table, 'purchase_indents');
        assert.deepEqual(values, [42]);
        return { data: [{ id: 42, shop_name: 'MADHURA' }] };
      },
    };
  }};
  const rows = await fetchRecoverableVendors(db);
  const options = withRecoverableVendors([], rows, 'Madhura', ['MADHURA']);
  assert.equal(options.length, 1);
  assert.equal(options[0].key, party_name);
  assert.equal(options[0].excludedCount, 3);
  assert.equal(options[0].recoveryOnly, true);
  assert.deepEqual(withRecoverableVendors([], rows, 'TLS', null), []);
  assert.deepEqual(withRecoverableVendors([], rows, 'All', ['TLS']), []);
});

test('pending vendors stay unique, company scopes remain distinct, and rejected items are selectable', () => {
  const pending = [{ key: 'Satyam Agency' }];
  const rows = [madhura, { ...madhura, company_scope: 'ABC' },
    { ...madhura, party_name: 'VC', is_excluded: false, approval_status: 'Rejected' },
    { ...madhura, party_name: 'Unknown vendor', shop_name: 'Unknown' }];
  const options = withRecoverableVendors(pending, rows, 'MADHURA', null);
  assert.equal(options.length, 3);
  assert.equal(options[0], pending[0]);
  assert.equal(options[1].key, 'SATYAM AGENCY (ABC)');
  assert.equal(options[2].rejectedCount, 1);
  assert.equal(options[2].excludedCount, 0);
});
