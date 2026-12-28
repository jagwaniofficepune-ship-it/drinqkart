import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarRange,
  ChevronRight,
  Download,
  PackageOpen,
  RefreshCw,
  RotateCcw,
  Search
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import { getShopPalette } from '../stock/shopPalette';
import { stockFilters, stockOptions } from '../stock/brandStock';
import { invalidateStockCache, loadStockRange, todayISO, toISODate } from '../stock/stockData';

const byName = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const fmtQty = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmtBox = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const control =
  'min-w-0 h-7 rounded-lg border border-[#badbf4] bg-white px-2 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500';

const csvCell = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function getDefaultMonthlyRange() {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth(), 1);
  return { start: toISODate(start), end: toISODate(end) };
}

function fieldLabel(row, field) {
  return (
    row[field]?.trim() ||
    (field === 'store_name'
      ? 'Unassigned shop'
      : field === 'brand_name'
      ? 'Unbranded'
      : 'Unspecified')
  );
}

function formatMonthLabel(ym, multiYear) {
  const [y, m] = ym.split('-');
  const name = MONTH_NAMES[Number(m) - 1] || ym;
  return multiYear ? `${name} ${y.slice(-2)}` : name;
}

function MonthlyRow({ row, months, onToggle, expanded }) {
  const summary = Boolean(onToggle);
  const background = summary ? 'bg-white text-slate-900 font-bold' : 'bg-slate-50/70 text-slate-700';
  return (
    <tr
      className={summary ? `${background} group cursor-pointer hover:bg-indigo-50` : `${background} group`}
      onClick={onToggle}
    >
      <th
        scope="row"
        className={`sticky left-0 border-b border-r border-slate-200 py-1.5 pl-8 pr-2 text-left break-words ${background} ${
          summary ? '' : 'font-normal pl-11'
        }`}
      >
        {summary ? (
          <button type="button" aria-expanded={expanded} className="relative block w-full text-left">
            <ChevronRight
              aria-hidden="true"
              size={15}
              className={`absolute -left-6 top-1/2 -translate-y-1/2 transition-transform ${expanded ? 'rotate-90' : ''}`}
            />
            {row.name}
          </button>
        ) : (
          row.name
        )}
      </th>
      {months.map(({ key, palette }) => {
        const m = row.byMonth.get(key);
        const saleQty = m ? m.saleQty : 0;
        const boxSale = m ? m.boxSale : 0;
        return (
          <React.Fragment key={key}>
            <td className={`${palette.cellBg} border-b border-slate-100 px-1.5 py-1.5 text-center`}>
              {fmtQty.format(saleQty)}
            </td>
            <td className={`${palette.cellBg} ${palette.borderR} border-b border-b-slate-100 px-1.5 py-1.5 text-center`}>
              {fmtBox.format(boxSale)}
            </td>
          </React.Fragment>
        );
      })}
      <td className="border-b border-slate-100 bg-indigo-50/70 px-1.5 py-1.5 text-center font-bold text-indigo-900">
        {fmtQty.format(row.totalSaleQty)}
      </td>
      <td className="border-b border-slate-100 bg-indigo-50/70 px-1.5 py-1.5 text-center font-bold text-indigo-900">
        {fmtBox.format(row.totalBoxSale)}
      </td>
    </tr>
  );
}

function BrandGroup({ brand, months }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <tbody>
      <MonthlyRow row={brand} months={months} expanded={expanded} onToggle={() => setExpanded((open) => !open)} />
      {expanded && brand.items.map((item) => <MonthlyRow key={item.name} row={item} months={months} />)}
    </tbody>
  );
}

export default function MonthlyReport() {
  const defaultRange = useMemo(() => getDefaultMonthlyRange(), []);
  const [fromDate, setFromDate] = useState(defaultRange.start);
  const [toDate, setToDate] = useState(defaultRange.end);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({});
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
      console.error('Monthly report fetch error:', err);
      toast.error('Failed to load monthly stock data: ' + (err.message || 'unknown error'));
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

  const options = useMemo(() => stockOptions(rows), [rows]);

  const { months, brands, grandTotals, totalItems } = useMemo(() => {
    const search = filters.search?.trim().toLowerCase();
    const active = Object.keys(stockFilters).flatMap((key) => {
      const selected = filters[key];
      if (!selected?.size) return [];
      const values = new Set(Array.from(selected, (v) => v.toLowerCase()));
      return [(row) => values.has(fieldLabel(row, key).toLowerCase())];
    });

    const monthKeys = new Set();
    const brandMap = new Map();

    const addMetrics = (target, ym, saleQty, boxSale) => {
      const prev = target.byMonth.get(ym) || { saleQty: 0, boxSale: 0 };
      prev.saleQty += saleQty;
      prev.boxSale += boxSale;
      target.byMonth.set(ym, prev);
      target.totalSaleQty += saleQty;
      target.totalBoxSale += boxSale;
    };

    for (const row of rows) {
      if (!active.every((fn) => fn(row))) continue;
      const brandName = fieldLabel(row, 'brand_name');
      const itemName = row.item_description?.trim() || String(row.item_id ?? 'Unnamed item');
      if (
        search &&
        ![brandName, itemName, String(row.item_id ?? '')].some((v) => v.toLowerCase().includes(search))
      ) {
        continue;
      }

      const snap = row.snapshot_date;
      if (!snap || snap.length < 7) continue;
      const ym = snap.slice(0, 7);
      monthKeys.add(ym);

      const saleQty = Number(row.qty_out) || 0;
      const bpc = Number(row.bottles_per_case) || 0;
      const boxSale = bpc > 0 ? saleQty / bpc : 0;

      const brandKey = brandName.toLowerCase();
      const itemKey = itemName.toLowerCase();

      if (!brandMap.has(brandKey)) {
        brandMap.set(brandKey, {
          name: brandName,
          byMonth: new Map(),
          totalSaleQty: 0,
          totalBoxSale: 0,
          items: new Map()
        });
      }
      const brand = brandMap.get(brandKey);
      if (!brand.items.has(itemKey)) {
        brand.items.set(itemKey, {
          name: itemName,
          byMonth: new Map(),
          totalSaleQty: 0,
          totalBoxSale: 0
        });
      }

      addMetrics(brand, ym, saleQty, boxSale);
      addMetrics(brand.items.get(itemKey), ym, saleQty, boxSale);
    }

    const sortedKeys = [...monthKeys].sort();
    const years = new Set(sortedKeys.map((k) => k.slice(0, 4)));
    const multiYear = years.size > 1;
    const monthsList = sortedKeys.map((key, index) => ({
      key,
      label: formatMonthLabel(key, multiYear),
      palette: getShopPalette(index)
    }));

    const sortRows = (map) => [...map.values()].sort((a, b) => byName.compare(a.name, b.name));
    const brandList = sortRows(brandMap).map((b) => ({
      ...b,
      items: sortRows(b.items)
    }));

    const totals = {
      byMonth: new Map(),
      totalSaleQty: 0,
      totalBoxSale: 0
    };
    let itemCount = 0;
    for (const b of brandList) {
      itemCount += b.items.length;
      totals.totalSaleQty += b.totalSaleQty;
      totals.totalBoxSale += b.totalBoxSale;
      for (const [ym, val] of b.byMonth.entries()) {
        const prev = totals.byMonth.get(ym) || { saleQty: 0, boxSale: 0 };
        prev.saleQty += val.saleQty;
        prev.boxSale += val.boxSale;
        totals.byMonth.set(ym, prev);
      }
    }

    return {
      months: monthsList,
      brands: brandList,
      grandTotals: totals,
      totalItems: itemCount
    };
  }, [rows, filters]);

  const exportCsv = () => {
    if (!brands.length) return;
    const headers = [
      'Type',
      'Brand',
      'Item',
      ...months.flatMap((m) => [`${m.label} Sale Qty`, `${m.label} Box Sale`]),
      'Grand Total Sale Qty',
      'Grand Total Box Sale'
    ];
    const lines = [headers.map(csvCell).join(',')];
    for (const b of brands) {
      const bCells = [
        'Brand',
        b.name,
        '',
        ...months.flatMap((m) => {
          const v = b.byMonth.get(m.key);
          return [v ? v.saleQty : 0, (v ? v.boxSale : 0).toFixed(2)];
        }),
        b.totalSaleQty,
        b.totalBoxSale.toFixed(2)
      ];
      lines.push(bCells.map(csvCell).join(','));
      for (const it of b.items) {
        const iCells = [
          'Item',
          b.name,
          it.name,
          ...months.flatMap((m) => {
            const v = it.byMonth.get(m.key);
            return [v ? v.saleQty : 0, (v ? v.boxSale : 0).toFixed(2)];
          }),
          it.totalSaleQty,
          it.totalBoxSale.toFixed(2)
        ];
        lines.push(iCells.map(csvCell).join(','));
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monthly_report_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    const r = getDefaultMonthlyRange();
    setFromDate(r.start);
    setToDate(r.end);
    setFilters({});
  };

  const metrics = [
    ['Brands', fmtQty.format(brands.length), 'text-indigo-900'],
    ['Items', fmtQty.format(totalItems), 'text-slate-800'],
    ['Total Sale Qty', fmtQty.format(grandTotals.totalSaleQty), 'text-emerald-800'],
    ['Total Box Sale', fmtBox.format(grandTotals.totalBoxSale), 'text-sky-900'],
    ['Months', months.length, 'text-purple-900']
  ];

  return (
    <section className="w-full min-w-0 space-y-2.5 p-2.5 text-slate-800 sm:p-3 md:p-4" aria-labelledby="monthly-report-title">
      <Toaster position="top-right" />

      <header className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
        <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-1.5 text-indigo-700 shadow-2xs">
          <CalendarRange size={18} aria-hidden="true" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 id="monthly-report-title" className="text-base font-extrabold tracking-tight">
              Monthly Sales Report
            </h1>
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
              {fromDate} → {toDate}
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-500">
            Month-wise Sum of Sale Qty &amp; Box Sale by Brand / Item · Click a brand to expand items
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || brands.length === 0}
            className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download size={13} /> Export CSV
          </button>
          <button
            type="button"
            aria-label="Refresh monthly sales report"
            disabled={loading}
            onClick={handleRefresh}
            className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </header>

      <div className="space-y-2 rounded-xl border-2 border-[#badbf4] bg-[#edf6fe] p-2.5 shadow-2xs sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#badbf4] bg-white px-2 h-7 text-xs">
            <Calendar size={13} className="text-slate-400" />
            <span className="font-bold text-slate-500">From</span>
            <input
              type="date"
              value={fromDate}
              max={toDate || todayISO()}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-transparent font-semibold text-slate-700 outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-[#badbf4] bg-white px-2 h-7 text-xs">
            <Calendar size={13} className="text-slate-400" />
            <span className="font-bold text-slate-500">To</span>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              max={todayISO()}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-transparent font-semibold text-slate-700 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_1.5fr_auto]">
          {Object.entries(stockFilters).map(([field, label], index) => (
            <MultiSelectDropdown
              key={field}
              compact
              alignEnd={index % 2 === 1}
              label={label}
              options={options[field]}
              selected={filters[field]}
              onChange={(selected) => setFilters((prev) => ({ ...prev, [field]: selected }))}
            />
          ))}
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className={`${control} w-full pl-7`}
              placeholder="Brand, item or ID"
              aria-label="Search brand, item or ID"
              value={filters.search ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <button
            type="button"
            className={`${control} flex items-center justify-center gap-1 hover:bg-slate-50 cursor-pointer`}
            onClick={resetAll}
          >
            <RotateCcw size={12} className="text-indigo-600" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        {metrics.map(([label, value, color]) => (
          <div
            key={label}
            className="flex flex-wrap items-center justify-between gap-1 rounded-xl border-2 border-[#badbf4] bg-white px-3 py-1.5 shadow-2xs last:col-span-2 lg:last:col-span-1"
          >
            <span className="text-[11px] font-bold text-slate-500">{label}</span>
            <span className={`text-sm font-black tabular-nums sm:text-base ${color}`}>{value}</span>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="max-h-[72dvh] overflow-auto [scrollbar-gutter:stable]" role="region" aria-label="Monthly sales columns" tabIndex={0}>
          <table
            style={{ minWidth: 220 + (months.length + 1) * 168 }}
            className="w-full table-fixed border-separate border-spacing-0 text-center text-xs tabular-nums"
          >
            <caption className="sr-only">Monthly sale quantity and box sale by brand and item</caption>
            <colgroup>
              <col className="w-44 sm:w-64" />
            </colgroup>
            {months.map(({ key }) => (
              <colgroup key={key} span={2} />
            ))}
            <colgroup span={2} />
            <thead className="sticky top-0 z-20 bg-[#180e5b] text-[11px] text-white">
              <tr>
                <th
                  scope="col"
                  rowSpan={2}
                  className="sticky left-0 z-10 border-r border-indigo-900 bg-[#180e5b] pl-8 pr-2 text-left font-black tracking-wide"
                >
                  Row Labels
                </th>
                {months.map(({ key, label, palette }) => (
                  <th
                    key={key}
                    scope="colgroup"
                    colSpan={2}
                    className={`border-r-2 border-slate-900/50 py-1.5 font-black tracking-wide ${palette.header}`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`size-2 rounded-full ${palette.dot}`} />
                      {label}
                    </span>
                  </th>
                ))}
                <th scope="colgroup" colSpan={2} className="bg-[#180e5b] py-1.5 font-black tracking-wide">
                  Grand Total
                </th>
              </tr>
              <tr className="text-[10px]">
                {months.map(({ key, palette }) => (
                  <React.Fragment key={key}>
                    <th scope="col" className={`px-1 py-1 text-center ${palette.subHeader} ${palette.accent}`}>
                      Sum of Sale Qty
                    </th>
                    <th
                      scope="col"
                      className={`border-r-2 border-slate-900/50 px-1 py-1 text-center ${palette.subHeader} ${palette.accent}`}
                    >
                      Sum of Box Sale
                    </th>
                  </React.Fragment>
                ))}
                <th scope="col" className="bg-[#120a46] px-1 py-1 text-center text-indigo-200">
                  Sum of Sale Qty
                </th>
                <th scope="col" className="bg-[#120a46] px-1 py-1 text-center text-indigo-200">
                  Sum of Box Sale
                </th>
              </tr>
            </thead>
            {brands.map((brand) => (
              <BrandGroup key={brand.name} brand={brand} months={months} />
            ))}
            {brands.length > 0 && (
              <tfoot>
                <tr className="sticky bottom-0 z-10 bg-slate-800 text-white font-bold">
                  <th scope="row" className="sticky left-0 border-r border-slate-700 bg-slate-800 py-2 pl-8 pr-2 text-left">
                    Grand Total
                  </th>
                  {months.map(({ key }) => {
                    const v = grandTotals.byMonth.get(key);
                    return (
                      <React.Fragment key={key}>
                        <td className="px-1.5 py-2 text-center">{fmtQty.format(v ? v.saleQty : 0)}</td>
                        <td className="border-r border-slate-700 px-1.5 py-2 text-center">
                          {fmtBox.format(v ? v.boxSale : 0)}
                        </td>
                      </React.Fragment>
                    );
                  })}
                  <td className="bg-indigo-950 px-1.5 py-2 text-center">{fmtQty.format(grandTotals.totalSaleQty)}</td>
                  <td className="bg-indigo-950 px-1.5 py-2 text-center">{fmtBox.format(grandTotals.totalBoxSale)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {!brands.length && (
          <div role="status" className="flex flex-col items-center gap-3 px-4 py-20 text-center text-sm text-slate-500">
            <PackageOpen size={32} strokeWidth={1.5} className="text-slate-400" aria-hidden="true" />
            {loading
              ? 'Loading monthly sales…'
              : rows.length
              ? 'No sales match these filters'
              : 'No sales data available for this date range'}
          </div>
        )}
      </div>
    </section>
  );
}
