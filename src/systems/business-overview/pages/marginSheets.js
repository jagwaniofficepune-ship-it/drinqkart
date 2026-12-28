const staging = 'margin_report_staging';
export const shopKey = name => (name || '').trim().toLowerCase();

// PostgREST caps individual responses. Filters and saves need the entire sheet.
export async function loadMarginRows(db, table, columns = '*') {
  const rows = [];
  const saved = table === 'margin_report_saved';
  while (true) {
    let query = db.from(table).select(columns);
    if (saved) query = query.order('saved_at', { ascending: false });
    const { data, error } = await query.order('id', { ascending: !saved })
      .range(rows.length, rows.length + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export async function checkUploadShop(db, shop) {
  const rows = await loadMarginRows(db, staging, 'shop_name');
  if (rows.some(row => shopKey(row.shop_name) === shopKey(shop))) {
    throw new Error(`A sheet is already uploaded for "${shop}". Clear it first.`);
  }
}

export async function clearUploadedRows(db, rows) {
  // Never delete the master record here. Saved reports still reference it.
  const sheets = [...new Set(rows.map(row => row.sheet_id).filter(id => id != null))];
  const legacy = rows.filter(row => row.sheet_id == null).map(row => row.id);
  for (const [key, ids] of [['sheet_id', sheets], ['id', legacy]]) {
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await db.from(staging).delete().in(key, ids.slice(i, i + 100));
      if (error) throw error;
    }
  }
}
