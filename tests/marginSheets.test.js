import test from 'node:test';
import assert from 'node:assert/strict';
import { checkUploadShop, clearUploadedRows, loadMarginRows } from '../src/systems/business-overview/pages/marginSheets.js';

function database(staged) {
  const tables = {
    margin_report_staging: staged,
    margin_sheet: [{ id: 1 }, { id: 2 }],
    margin_report_saved: [{ sheet_id: 1, status: 'Pending' }],
  };
  return {
    tables,
    from(table) {
      return {
        select() { return this; },
        order() { return this; },
        range(start, end) { return { data: tables[table].slice(start, end + 1) }; },
        delete() { return this; },
        in(key, ids) {
          tables[table] = tables[table].filter(row => !ids.includes(row[key]));
          return {};
        },
      };
    },
  };
}

test('clearing an upload preserves saved rows, master records and other shops', async () => {
  const madhura = { id: 1, sheet_id: 1, shop_name: 'Madhura' };
  const tls = { id: 2, sheet_id: 2, shop_name: 'TLS' };
  const db = database([madhura, tls]);
  await assert.rejects(checkUploadShop(db, ' madhura '), /Clear it first/);
  await clearUploadedRows(db, [madhura]);
  await checkUploadShop(db, 'Madhura');
  await assert.rejects(checkUploadShop(db, 'TLS'), /Clear it first/);
  assert.deepEqual(db.tables.margin_report_staging, [tls]);
  assert.deepEqual(db.tables.margin_sheet, [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(db.tables.margin_report_saved, [{ sheet_id: 1, status: 'Pending' }]);
});

test('large sheets include rows beyond the first page and legacy rows clear by ID', async () => {
  const rows = Array.from({length: 1100}, (_, id) => ({ id, shop_name: 'TLS', sheet_id: 2 }));
  const legacy = { id: 1100, shop_name: 'Madhura', sheet_id: null };
  const db = database([...rows, legacy]);
  await assert.rejects(checkUploadShop(db, 'Madhura'), /Clear it first/);
  await clearUploadedRows(db, [legacy]);
  assert.deepEqual(await loadMarginRows(db, 'margin_report_staging'), rows);
});
