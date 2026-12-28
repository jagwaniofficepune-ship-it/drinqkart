const cleanShop = value => {
  const name = value?.trim();
  return name && name.toLowerCase() !== 'unknown' ? name : '';
};

export async function resolveExcludedItems(db, indentRows, approvedRows, selectedShop) {
  // Approved items carry the parent ID but do not always have a shop_name.
  const ids = [...new Set(approvedRows.map(row => row.indent_id).filter(id => id != null && id !== ''))];
  const shops = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await db.from('purchase_indents')
      .select('id, shop_name').in('id', ids.slice(i, i + 100));
    if (error) throw error;
    for (const parent of data) shops.set(String(parent.id), parent.shop_name);
  }

  const target = selectedShop?.trim().toLowerCase();
  const items = [];
  for (const row of [...indentRows, ...approvedRows]) {
    const parent = Array.isArray(row.purchase_indents) ? row.purchase_indents[0] : row.purchase_indents;
    const name = cleanShop(parent?.shop_name) || cleanShop(shops.get(String(row.indent_id))) || cleanShop(row.shop_name);
    if (target && target !== 'all' && (!name || name.toLowerCase() !== target)) continue;
    items.push({ ...row, shop_name: name || 'Unknown' });
  }
  return items;
}
