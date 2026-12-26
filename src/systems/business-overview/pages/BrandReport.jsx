import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  TrendingUp, RefreshCw, Search, Calendar, Store, Download,
  CheckCircle2, AlertTriangle
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import {
  getDefaultDateRange,
  loadStockRange,
  invalidateStockCache
} from '../stock/stockData';

const fmtMoney = (n) =>
  Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const fmtPct = (n) => `${Number(n || 0).toFixed(1)}%`;

const csvCell = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export default function BrandReport() {
  const defaultRange = useMemo(() => getDefaultDateRange(), []);
  const [fromDate, setFromDate] = useState(defaultRange.start);
  const [toDate, setToDate] = useState(defaultRange.end);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [shopFilter, setShopFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [thresholdInput, setThresholdInput] = useState('80');
  const threshold = Math.min(100, Math.max(0, Number(thresholdInput) || 0));
  const [search, setSearch] = useState('');
  const latestRequestRef = useRef(0);

  const fetchRows = useCallback(async () => {
    if (!fromDate || !toDate) return;
    const requestId = ++latestRequestRef.current;
    setLoading(true);
    try {
      const data = await loadStockRange(fromDate, toDate);
      if (requestId !== latestRequestRef.current) return;
      setRows(data || []);
    } catch (err) {
      if (requestId !== latestRequestRef.current) return;
      console.error('Brand report fetch error:', err);
      toast.error('Failed to load sales data: ' + (err.message || 'unknown error'));
      setRows([]);
    } finally {
      if (requestId === latestRequestRef.current) setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const handleRefresh = async () => {
    await invalidateStockCache();
    fetchRows();
  };

  const shops = useMemo(
    () => [...new Set(rows.map((r) => r.store_name).filter(Boolean))].sort(),
    [rows]
  );
  const types = useMemo(
    () => [...new Set(rows.map((r) => r.liquor_type).filter(Boolean))].sort(),
    [rows]
  );

  const { paretoRows, grandTotal, vitalCount, trivialCount } = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => {
      if (shopFilter && r.store_name !== shopFilter) return;
      if (typeFilter && r.liquor_type !== typeFilter) return;
      const saleQty = Number(r.qty_out) || 0;
      const mrpRate = Number(r.mrp_bottle_rate) || 0;
      const saleAmt = saleQty * mrpRate;
      if (saleAmt <= 0) return;

      const key = r.item_id || r.item_description;
      if (!key) return;
      const prev = map.get(key) || {
        key,
        name: r.item_description || r.item_id,
        liquorType: r.liquor_type || '—',
        subhead: r.subhead || '—',
        saleAmount: 0
      };
      prev.saleAmount += saleAmt;
      map.set(key, prev);
    });

    const sorted = [...map.values()].sort((a, b) => b.saleAmount - a.saleAmount);
    const total = sorted.reduce((s, it) => s + it.saleAmount, 0);
    const pctThreshold = Math.min(100, Math.max(1, Number(threshold) || 80));

    let cum = 0;
    let vital = 0;
    let trivial = 0;

    const computed = sorted.map((it, idx) => {
      cum += it.saleAmount;
      const cumPct = total > 0 ? (cum / total) * 100 : 0;
      const indPct = total > 0 ? (it.saleAmount / total) * 100 : 0;
      const isVital = cumPct <= pctThreshold;
      if (isVital) vital += 1;
      else trivial += 1;

      return {
        ...it,
        rank: idx + 1,
        cumulativeAmount: cum,
        cumulativePct: cumPct,
        individualPct: indPct,
        isVital,
        categoryLabel: isVital
          ? `TOP ${pctThreshold}% (Vital Few)`
          : `BOTTOM ${100 - pctThreshold}% (Trivial Many)`,
        impactLabel: isVital ? 'KEY PRODUCT' : 'LOW IMPACT'
      };
    });

    const term = search.trim().toLowerCase();
    const filtered = term
      ? computed.filter((r) =>
          `${r.name} ${r.key} ${r.subhead}`.toLowerCase().includes(term)
        )
      : computed;

    return {
      paretoRows: filtered,
      grandTotal: total,
      vitalCount: vital,
      trivialCount: trivial
    };
  }, [rows, shopFilter, typeFilter, threshold, search]);

  const exportCsv = () => {
    const out = [
      [
        'Rank',
        'Product Name',
        'Sale Amount (₹)',
        'Cumulative Amount (₹)',
        'Cumulative %',
        'Individual %',
        'Category',
        'Label'
      ]
    ];
    paretoRows.forEach((r) =>
      out.push([
        r.rank,
        r.name,
        r.saleAmount.toFixed(0),
        r.cumulativeAmount.toFixed(0),
        `${r.cumulativePct.toFixed(1)}%`,
        `${r.individualPct.toFixed(1)}%`,
        r.categoryLabel,
        r.impactLabel
      ])
    );
    out.push(['GRAND TOTAL', '', grandTotal.toFixed(0), '', '', '', '', '']);
    const blob = new Blob([out.map((r) => r.map(csvCell).join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brand-pareto-report_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-full min-w-0 p-3 sm:p-4 md:p-6 space-y-4 overflow-x-hidden flex flex-col flex-1">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100/80 shadow-sm shrink-0">
            <TrendingUp size={24} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight truncate">
              Brand Report
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Total Sale Amount: <b className="text-slate-700">₹{fmtMoney(grandTotal)}</b> · Products Analysed:{' '}
              <b className="text-slate-700">{vitalCount + trivialCount}</b>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={exportCsv}
            disabled={loading || paretoRows.length === 0}
            className="flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 rounded-xl transition-all cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-indigo-600' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center gap-2.5 min-w-0">
        <div className="relative w-full sm:w-60">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search product..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-4 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
          />
        </div>

        <div className="flex items-center gap-1.5 h-9 bg-slate-50 border border-slate-200 px-2.5 rounded-xl">
          <Calendar size={13} className="text-slate-400 shrink-0" />
          <span className="text-[11px] font-semibold text-slate-500">From:</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => e.target.value && setFromDate(e.target.value)}
            className="bg-transparent text-xs text-slate-700 outline-none font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5 h-9 bg-slate-50 border border-slate-200 px-2.5 rounded-xl">
          <Calendar size={13} className="text-slate-400 shrink-0" />
          <span className="text-[11px] font-semibold text-slate-500">To:</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => e.target.value && setToDate(e.target.value)}
            className="bg-transparent text-xs text-slate-700 outline-none font-medium"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            const r = getDefaultDateRange();
            setFromDate(r.start);
            setToDate(r.end);
          }}
          className="h-9 text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold px-3 rounded-xl hover:bg-indigo-50 transition cursor-pointer"
        >
          Reset (7D)
        </button>

        <div className="flex items-center gap-1.5 h-9 bg-slate-50 border border-slate-200 px-2.5 rounded-xl">
          <Store size={14} className="text-slate-400 shrink-0" />
          <select
            value={shopFilter}
            onChange={(e) => setShopFilter(e.target.value)}
            className="bg-transparent text-xs font-semibold text-slate-700 outline-none cursor-pointer"
          >
            <option value="">All Shops</option>
            {shops.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 h-9 bg-slate-50 border border-slate-200 px-2.5 rounded-xl">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-transparent text-xs font-semibold text-slate-700 outline-none cursor-pointer"
          >
            <option value="">All Liquor Types</option>
            {types.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 h-9 bg-indigo-50/70 border border-indigo-200 px-2.5 rounded-xl">
          <span className="text-[11px] font-bold text-indigo-700">Threshold %:</span>
          <input
            type="number"
            min={0}
            max={100}
            value={thresholdInput}
            onChange={(e) => setThresholdInput(e.target.value)}
            onBlur={() => {
              if (thresholdInput === '') setThresholdInput('80');
            }}
            className="w-12 bg-transparent text-xs font-bold text-indigo-900 outline-none text-center"
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500">Total Sale Amount</div>
          <div className="text-lg font-bold text-indigo-700 mt-1 tabular-nums">₹{fmtMoney(grandTotal)}</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500">Products Analysed</div>
          <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">{vitalCount + trivialCount}</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500">TOP {threshold}% (Vital Few)</div>
          <div className="text-lg font-bold text-emerald-700 mt-1 tabular-nums">{vitalCount} products</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500">BOTTOM {100 - threshold}% (Trivial Many)</div>
          <div className="text-lg font-bold text-amber-700 mt-1 tabular-nums">{trivialCount} products</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex-1 flex flex-col min-h-0">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#1e293b] text-white text-[11px] uppercase tracking-wider sticky top-0 z-10">
              <tr>
                <th className="px-3 py-3 font-semibold">Rank</th>
                <th className="px-3 py-3 font-semibold">Product Name</th>
                <th className="px-3 py-3 font-semibold text-right">Sale Amount (₹)</th>
                <th className="px-3 py-3 font-semibold text-right">Cumulative Amount (₹)</th>
                <th className="px-3 py-3 font-semibold text-right">Cumulative %</th>
                <th className="px-3 py-3 font-semibold text-right">Individual %</th>
                <th className="px-3 py-3 font-semibold">Category</th>
                <th className="px-3 py-3 font-semibold">Label</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw size={20} className="animate-spin text-indigo-600" />
                      <span className="text-xs font-semibold text-slate-600">Loading sales data...</span>
                    </div>
                  </td>
                </tr>
              ) : paretoRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    No sales data found for the selected filters.
                  </td>
                </tr>
              ) : (
                paretoRows.map((r) => (
                  <tr key={r.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-3 py-2.5 font-semibold text-slate-700">{r.rank}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">{r.name}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                      {fmtMoney(r.saleAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {fmtMoney(r.cumulativeAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-indigo-700">
                      {fmtPct(r.cumulativePct)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {fmtPct(r.individualPct)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          r.isVital
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {r.categoryLabel}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          r.isVital
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {r.isVital ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                        {r.impactLabel}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {paretoRows.length > 0 && (
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 text-xs font-bold text-slate-900">
                <tr>
                  <td className="px-3 py-2.5" colSpan={2}>GRAND TOTAL</td>
                  <td className="px-3 py-2.5 text-right">₹{fmtMoney(grandTotal)}</td>
                  <td colSpan={5} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
