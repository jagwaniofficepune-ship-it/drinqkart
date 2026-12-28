import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveExcludedItems } from '../src/systems/purchase/utils/resolveExcludedItems.js';

const db = {
  from(table) {
    assert.equal(table, 'purchase_indents');
    return {
      select(columns) {
        assert.equal(columns, 'id, shop_name');
        return { in(key, ids) {
          assert.equal(key, 'id');
          assert.deepEqual(ids, ['101']);
          return { data: [{ id: 101, shop_name: 'TLS' }] };
        } };
      },
    };
  },
};
const gin = [180, 750].map(size => ({
  item_name: `SECTOR LONDON DRY GIN ${size} ML`, indent_id: '101',
  exclusion_reason: 'removed_from_po', shop_name: 'Unknown',
}));
const local = [{ item_name: 'ROYAL GREEN', purchase_indents: { shop_name: 'MADHURA' } }];

test('PO exclusions belong to the parent shop even when another shop shares the vendor', async () => {
  const rows = await resolveExcludedItems(db, local, gin, 'Madhura');
  assert.deepEqual(rows.map(r => r.item_name), ['ROYAL GREEN']);
  const tls = await resolveExcludedItems(db, local, gin, ' tls ');
  assert.deepEqual(tls.map(r => r.shop_name), ['TLS', 'TLS']);
  assert.deepEqual(await resolveExcludedItems(db, local, gin, 'Test Shop'), []);
});

test('unknown stays out of specific shops and All shows resolved names', async () => {
  const rows = [...gin, { shop_name: 'UNKNOWN' }, { shop_name: 'TLS East' }];
  assert.deepEqual((await resolveExcludedItems(db, [], rows, 'All')).map(r => r.shop_name),
    ['TLS', 'TLS', 'Unknown', 'TLS East']);
  assert.equal((await resolveExcludedItems(db, [], rows, 'TLS')).length, 2);
});
