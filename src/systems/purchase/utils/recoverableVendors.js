import { parsePartyAndCompany } from './poTransformer.js';
import { resolveExcludedItems } from './resolveExcludedItems.js';

async function readPages(query) {
  const rows = [];
  while (true) {
    const { data, error } = await query().order('id', { ascending: false })
      .range(rows.length, rows.length + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

// Only fetch identifiers for the dropdown. The popup loads quantities on demand.
export async function fetchRecoverableVendors(db) {
  const [indents, approved] = await Promise.all([
    readPages(() => db.from('purchase_indent_items')
      .select('id,party_name,is_excluded,approval_status,purchase_indents(shop_name)')
      .or('is_excluded.eq.true,approval_status.ilike.*rejected*')),
    readPages(() => db.from('purchase_approved_indent_items')
      .select('id,party_name,company_scope,indent_id').eq('po_status', 'excluded')),
  ]);
  return resolveExcludedItems(db, indents, approved.map(row => ({ ...row, is_excluded: true })), 'All');
}

export function vendorKey(row) {
  const { party, company } = parsePartyAndCompany(row.party_name);
  const scope = row.company_scope?.trim() || company;
  return party && (scope ? party + ' (' + scope + ')' : party);
}

export function withRecoverableVendors(pending, rows, selectedShop, allowedShops) {
  const options = new Map(pending.map(option => [option.key.toLowerCase(), option]));
  const target = selectedShop?.trim().toLowerCase();
  const allowed = allowedShops && new Set(allowedShops.map(name => name.trim().toLowerCase()));
  for (const row of rows) {
    const shop = row.shop_name?.trim().toLowerCase();
    if (!shop || shop === 'unknown' || (allowed && !allowed.has(shop))) continue;
    if (target && target !== 'all' && shop !== target) continue;
    const key = vendorKey(row);
    if (!key) continue;
    const id = key.toLowerCase();
    if (!options.has(id)) {
      const { party, company } = parsePartyAndCompany(key);
      options.set(id, {
        key, label: key, partyName: party, companyName: company, companyScope: company || null,
        recoveryOnly: true, excludedCount: 0, rejectedCount: 0,
      });
    }
    const option = options.get(id);
    if (!option.recoveryOnly) continue;
    if (row.approval_status?.toLowerCase().includes('rejected')) option.rejectedCount++;
    if (row.is_excluded) option.excludedCount++;
  }
  return [...options.values()];
}
