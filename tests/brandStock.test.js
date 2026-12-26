import test from 'node:test';
import assert from 'node:assert/strict';
import { groupBrandStock, stockOptions } from '../src/systems/business-overview/stock/brandStock.js';

test('all brands are included and combined filters recalculate totals', () => {
  const base = { store_name: 'TLS', liquor_type: 'Wine', subhead: 'Red', bottles_per_case: 6, closing_qty: 12 };
  const rows = Array.from({ length: 1001 }, (_, i) => ({ ...base, brand_name: 'Brand ' + i, item_id: i }));
  const last = rows[1000];
  rows.push({ ...last, store_name: 'Balaji' }, { ...last, subhead: 'White' }, { ...last, item_id: 9999 });
  assert.equal(groupBrandStock(rows).brands.length, 1001);
  assert.deepEqual(stockOptions(rows).store_name, ['Balaji', 'TLS']);
  const filters = { store_name: new Set(['tls']), brand_name: new Set(['Brand 1000']), liquor_type: new Set(['Wine']), subhead: new Set(['Red']), search: '1000' };
  const { brands } = groupBrandStock(rows, filters);
  assert.equal(brands.length, 1);
  assert.equal(brands[0].totals.size, 1);
  assert.equal(brands[0].totals.get('tls').bottles, 24);
  assert.equal(groupBrandStock(rows, { ...filters, search: '9999' }).brands[0].totals.get('tls').bottles, 12);
  assert.equal(groupBrandStock(rows, { ...filters, liquor_type: new Set(['Beer']) }).brands.length, 0);
  const multi = groupBrandStock(rows, {
    store_name: new Set(['TLS', 'Balaji']), brand_name: new Set(['Brand 1', 'Brand 1000']),
    liquor_type: new Set(['Wine', 'Beer']), subhead: new Set(['Red', 'White']),
  });
  assert.equal(multi.brands.length, 2);
  assert.equal(multi.brands[1].totals.get('tls').bottles, 36);
  assert.equal(multi.brands[1].totals.get('balaji').bottles, 12);
  assert.equal(groupBrandStock(rows, { brand_name: new Set() }).brands.length, 1001);
});

test('brand totals use each item case size and preserve missing versus zero stock', () => {
  const row = { store_name: 'Balaji', brand_name: 'A', item_description: 'Small', closing_qty: '36', bottles_per_case: 24 };
  const { brands, shops } = groupBrandStock([
    row,
    { ...row, item_description: 'Large', closing_qty: -3, bottles_per_case: 12 },
    { ...row, store_name: 'TLS', closing_qty: 0 },
  ]);
  assert.deepEqual(shops, ['Balaji', 'TLS']);
  assert.equal(brands.length, 1);
  assert.deepEqual(brands[0].totals.get('balaji'), { bottles: 33, boxes: 1.25 });
  assert.deepEqual(brands[0].totals.get('tls'), { bottles: 0, boxes: 0 });
  assert.equal(brands[0].items[0].totals.has('tls'), false);
});

test('missing case size keeps bottle stock without inventing a box quantity', () => {
  const { brands } = groupBrandStock([{ store_name: 'TLS', closing_qty: 5, bottles_per_case: null }]);
  assert.deepEqual(brands[0].totals.get('tls'), { bottles: 5, boxes: null });
  assert.deepEqual(groupBrandStock([]), { brands: [], shops: [] });
});
