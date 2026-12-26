const byName = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

export const stockFilters = {
  store_name: 'shops',
  brand_name: 'brands',
  liquor_type: 'liquor types',
  subhead: 'categories',
};

function label(row, field) {
  return row[field]?.trim() || (field === 'store_name' ? 'Unassigned shop'
    : field === 'brand_name' ? 'Unbranded' : 'Unspecified');
}

export function stockOptions(rows) {
  return Object.fromEntries(Object.keys(stockFilters).map(field => {
    const values = new Map();
    for (const row of rows) {
      const value = label(row, field);
      if (!values.has(value.toLowerCase())) values.set(value.toLowerCase(), value);
    }
    return [field, [...values.values()].sort(byName.compare)];
  }));
}

function addStock(totals, shop, bottles, caseSize) {
  const stock = totals.get(shop) ?? { bottles: 0, boxes: 0 };
  stock.bottles += bottles;
  if (caseSize > 0) {
    if (stock.boxes !== null) stock.boxes += bottles / caseSize;
  } else if (bottles !== 0) {
    stock.boxes = null;
  }
  totals.set(shop, stock);
}

export function groupBrandStock(rows, filters = {}) {
  const search = filters.search?.trim().toLowerCase();
  const active = Object.keys(stockFilters).flatMap(key => {
    const selected = filters[key];
    if (!selected?.size) return [];
    const values = new Set(Array.from(selected, value => value.toLowerCase()));
    return [row => values.has(label(row, key).toLowerCase())];
  });
  const shops = new Map();
  const brands = new Map();
  for (const row of rows) {
    if (!active.every(matches => matches(row))) continue;
    const brandName = label(row, 'brand_name');
    const itemName = row.item_description?.trim() || String(row.item_id ?? 'Unnamed item');
    if (search && ![brandName, itemName, String(row.item_id ?? '')].some(value => value.toLowerCase().includes(search))) continue;
    const name = label(row, 'store_name');
    const shop = name.toLowerCase();
    if (!shops.has(shop)) shops.set(shop, name);
    const brandKey = brandName.toLowerCase();
    const itemKey = itemName.toLowerCase();
    if (!brands.has(brandKey)) {
      brands.set(brandKey, { name: brandName, totals: new Map(), items: new Map() });
    }
    const brand = brands.get(brandKey);
    if (!brand.items.has(itemKey)) brand.items.set(itemKey, { name: itemName, totals: new Map() });
    const bottles = Number(row.closing_qty);
    if (row.closing_qty == null || !Number.isFinite(bottles)) continue;
    const size = Number(row.bottles_per_case);
    addStock(brand.totals, shop, bottles, size);
    addStock(brand.items.get(itemKey).totals, shop, bottles, size);
  }
  const sortRows = (map) => [...map.values()].sort((a, b) => byName.compare(a.name, b.name));
  return {
    shops: [...shops.values()].sort(byName.compare),
    brands: sortRows(brands).map(brand => ({ ...brand, items: sortRows(brand.items) })),
  };
}
