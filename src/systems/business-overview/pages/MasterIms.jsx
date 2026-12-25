import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Layers, Plus, RefreshCw, Save, Search, Store } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { supabase } from '../../../lib/supabase';
import MultiSelectDropdown from '../components/MultiSelectDropdown';

const groupKey = (r) => [r.liquor_type || '—', r.subhead || '—', r.type5 || '—'].join('||');

export default function MasterIms() {
  const [groups, setGroups] = useState([]);
  const [shops, setShops] = useState([]);
  const [selectedShops, setSelectedShops] = useState(() => new Set());
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [newRow, setNewRow] = useState({ liquorType: '', category: '', biobii: 'BII' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: masterRows, error }, storesRes] = await Promise.all([
        supabase
          .from('master_ims')
          .select('shop_name, liquor_type, category, bii_bio, req_qty, req_purchase, req_mrp'),
        supabase.from('shop').select('shop_name'),
      ]);
      if (error) throw error;

      const shopSet = new Set();
      (storesRes.data || []).forEach((s) => {
        if (s.shop_name) shopSet.add(s.shop_name);
      });
      const gMap = new Map();
      (masterRows || []).forEach((r) => {
        if (r.shop_name) shopSet.add(r.shop_name);
        const k = [r.liquor_type || '—', r.category || '—', r.bii_bio || '—'].join('||');
        if (!gMap.has(k)) {
          gMap.set(k, {
            key: k,
            liquorType: r.liquor_type || '—',
            category: r.category || '—',
            biobii: r.bii_bio || '—',
          });
        }
      });

      const sortedShops = Array.from(shopSet).sort();
      const sortedGroups = Array.from(gMap.values()).sort((a, b) =>
        `${a.liquorType}|${a.category}|${a.biobii}`.localeCompare(`${b.liquorType}|${b.category}|${b.biobii}`)
      );

      const nextDraft = {};
      (masterRows || []).forEach((r) => {
        const k = `${r.shop_name}||${r.liquor_type}||${r.category}||${r.bii_bio}`;
        nextDraft[k] = {
          qty: r.req_qty != null ? String(r.req_qty) : '',
          purchase: r.req_purchase != null ? String(r.req_purchase) : '',
          mrp: r.req_mrp != null ? String(r.req_mrp) : '',
        };
      });

      setShops(sortedShops);
      setGroups(sortedGroups);
      setDraft(nextDraft);
    } catch (err) {
      toast.error(err.message || 'Failed to load Master IMS data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const visibleShops = useMemo(
    () => (selectedShops.size === 0 ? shops : shops.filter((s) => selectedShops.has(s))),
    [selectedShops, shops]
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.liquorType.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.biobii.toLowerCase().includes(q)
    );
  }, [groups, search]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const rowsToSave = [];
      groups.forEach((g) => {
        shops.forEach((s) => {
          const k = `${s}||${g.liquorType}||${g.category}||${g.biobii}`;
          const entry = draft[k];
          if (!entry) return;
          if (entry.qty !== '' || entry.purchase !== '' || entry.mrp !== '') {
            rowsToSave.push({
              shop_name: s,
              liquor_type: g.liquorType,
              category: g.category,
              bii_bio: g.biobii,
              req_qty: Number(entry.qty) || 0,
              req_purchase: Number(entry.purchase) || 0,
              req_mrp: Number(entry.mrp) || 0,
              updated_at: new Date().toISOString(),
            });
          }
        });
      });
      if (rowsToSave.length) {
        const { error } = await supabase
          .from('master_ims')
          .upsert(rowsToSave, { onConflict: 'shop_name,liquor_type,category,bii_bio' });
        if (error) throw error;
        console.log('Master IMS saved:', rowsToSave);
      } else {
        console.warn('Master IMS: no rows to save', { groups, shops, draft });
      }
      toast.success('Master IMS saved');
      await loadData();
    } catch (err) {
      console.error('Master IMS save error:', err);
      toast.error(err.message || 'Failed to save Master IMS');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRow = () => {
    const liquorType = newRow.liquorType.trim().toUpperCase();
    const category = newRow.category.trim().toUpperCase();
    const biobii = newRow.biobii.trim().toUpperCase() || 'BII';
    if (!liquorType || !category) {
      toast.error('Enter Liquor Type and Category');
      return;
    }
    const key = [liquorType, category, biobii].join('||');
    if (groups.some((g) => g.key === key)) {
      toast.error('This group already exists');
      return;
    }
    setGroups((prev) => [{ key, liquorType, category, biobii }, ...prev]);
    setNewRow({ liquorType: '', category: '', biobii: 'BII' });
    toast.success('Row added — enter values and click Save All');
  };

  return (
    <div className="w-full max-w-full min-w-0 p-3 sm:p-4 md:p-6 space-y-4 flex flex-col flex-1">
      <Toaster position="top-right" />

      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100/80 shadow-sm">
            <Layers size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Master IMS</h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Set required Closing Qty, Purchase Value and MRP Value per shop &amp; group for Valuation Report comparison.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-indigo-600' : ''} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors disabled:opacity-50"
          >
            <Save size={14} />
            {saving ? 'Saving...' : 'Save All'}
          </button>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search liquor type, category, BII/BIO..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <MultiSelectDropdown
            label="Shop"
            icon={Store}
            options={shops}
            selected={selectedShops}
            onChange={setSelectedShops}
          />
        </div>
        <span className="text-xs text-slate-500 font-semibold">
          Groups: <b className="text-slate-800">{filteredGroups.length}</b>
        </span>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-700 mr-1">Add New Group:</span>
        <input
          type="text"
          placeholder="Liquor Type (e.g. IMFL)"
          value={newRow.liquorType}
          onChange={(e) => setNewRow((r) => ({ ...r, liquorType: e.target.value }))}
          className="w-40 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-indigo-500"
        />
        <input
          type="text"
          placeholder="Category (e.g. SAMBUKA)"
          value={newRow.category}
          onChange={(e) => setNewRow((r) => ({ ...r, category: e.target.value }))}
          className="w-44 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-indigo-500"
        />
        <select
          value={newRow.biobii}
          onChange={(e) => setNewRow((r) => ({ ...r, biobii: e.target.value }))}
          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="BII">BII</option>
          <option value="BIO">BIO</option>
        </select>
        <button
          type="button"
          onClick={handleAddRow}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
        >
          <Plus size={14} />
          Add Row
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex-1">
        <div className="overflow-auto max-h-[72vh] table-scrollbar">
          <table className="w-full text-left text-xs whitespace-nowrap border-collapse">
            <thead className="bg-slate-800 text-slate-200 uppercase font-bold text-[10px] tracking-wider sticky top-0 z-10">
              <tr>
                <th rowSpan={2} className="px-3 py-3">Liquor Type</th>
                <th rowSpan={2} className="px-3 py-3">Category</th>
                <th rowSpan={2} className="px-3 py-3">BII/BIO</th>
                {visibleShops.map((s) => (
                  <th key={s} colSpan={3} className="px-3 py-2 text-center border-l border-slate-600">
                    {s}
                  </th>
                ))}
              </tr>
              <tr>
                {visibleShops.map((s) => (
                  <React.Fragment key={s}>
                    <th className="px-3 py-2 text-right border-l border-slate-600">Closing Qty</th>
                    <th className="px-3 py-2 text-right">Purchase Value</th>
                    <th className="px-3 py-2 text-right">MRP Value</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3 + shops.length} className="text-center py-12 text-slate-400">
                    Loading Master IMS...
                  </td>
                </tr>
              ) : filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={3 + shops.length} className="text-center py-12 text-slate-400">
                    No groups found.
                  </td>
                </tr>
              ) : (
                filteredGroups.map((g) => (
                  <tr key={g.key} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-900">{g.liquorType}</td>
                    <td className="px-3 py-2 text-slate-800">{g.category}</td>
                    <td className="px-3 py-2 text-slate-600">{g.biobii}</td>
                    {visibleShops.map((s) => {
                      const k = `${s}||${g.liquorType}||${g.category}||${g.biobii}`;
                      const entry = draft[k] || { qty: '', purchase: '', mrp: '' };
                      return (
                        <React.Fragment key={s}>
                          <td className="px-2 py-1.5 border-l border-slate-200 text-right">
                            <input
                              type="number"
                              className="w-20 px-2 py-1 rounded border border-slate-300 text-right font-mono text-xs focus:outline-none focus:border-indigo-500"
                              placeholder="0"
                              value={entry.qty}
                              onChange={(ev) =>
                                setDraft((d) => ({ ...d, [k]: { ...(d[k] || { qty: '', purchase: '', mrp: '' }), qty: ev.target.value } }))
                              }
                            />
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              className="w-24 px-2 py-1 rounded border border-slate-300 text-right font-mono text-xs focus:outline-none focus:border-indigo-500"
                              placeholder="0.00"
                              value={entry.purchase}
                              onChange={(ev) =>
                                setDraft((d) => ({ ...d, [k]: { ...(d[k] || { qty: '', purchase: '', mrp: '' }), purchase: ev.target.value } }))
                              }
                            />
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              className="w-24 px-2 py-1 rounded border border-slate-300 text-right font-mono text-xs focus:outline-none focus:border-indigo-500"
                              placeholder="0.00"
                              value={entry.mrp}
                              onChange={(ev) =>
                                setDraft((d) => ({ ...d, [k]: { ...(d[k] || { qty: '', purchase: '', mrp: '' }), mrp: ev.target.value } }))
                              }
                            />
                          </td>
                        </React.Fragment>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
