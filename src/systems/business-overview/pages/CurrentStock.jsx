import { getShopPalette } from '../stock/shopPalette';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import React, { useMemo, useState } from 'react';
import { ChartColumn, ChevronRight, PackageOpen, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { findLatestSnapshotDate, invalidateStockCache, loadStockDay, stockQueryClient, todayISO } from '../stock/stockData';
import { groupBrandStock, stockFilters, stockOptions } from '../stock/brandStock';
import { supabase } from '../../../lib/supabase';

const qty = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const boxes = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const control = 'min-w-0 h-7 rounded-lg border border-[#badbf4] bg-white px-2 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500';

function StockRow({ row, shops, onToggle, expanded }) {
  const summary = Boolean(onToggle);
  const background = summary ? 'bg-white text-slate-900 font-bold' : 'bg-white text-slate-700';
  return (
    <tr className={summary ? background + ' group cursor-pointer hover:bg-indigo-50' : background + ' group'} onClick={onToggle}>
      <th scope="row" className={`sticky left-0 border-b border-r border-slate-200 py-1.5 pl-8 pr-2 text-left break-words ${background} ${summary ? '' : 'font-normal'}`}>
        {summary ? (
          <button type="button" aria-expanded={expanded} className="relative block w-full text-left">
            <ChevronRight aria-hidden="true" size={15} className={`absolute -left-6 top-1/2 -translate-y-1/2 ${expanded ? 'rotate-90' : ''}`} />
            {row.name}
          </button>
        ) : row.name}
      </th>
      {shops.map(({name, palette}) => {
        const stock = row.totals.get(name.toLowerCase());
        return (
          <React.Fragment key={name}>
            <td className={palette.cellBg + " border-b border-slate-100 px-1 text-center"}>{stock && qty.format(stock.bottles)}</td>
            <td className={[palette.cellBg, palette.borderR, "border-b border-b-slate-100 px-1 text-center"].join(" ")}>
              {stock && (stock.boxes === null ? <span title="Missing bottles per case">—</span> : boxes.format(stock.boxes))}
            </td>
          </React.Fragment>
        );
      })}
    </tr>
  );
}

function BrandGroup({ brand, shops }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <tbody>
      <StockRow row={brand} shops={shops} expanded={expanded} onToggle={() => setExpanded(open => !open)} />
      {expanded && brand.items.map(item => <StockRow key={item.name} row={item} shops={shops} />)}
    </tbody>
  );
}

function StockSummary({ brands, shopCount }) {
  let items = 0;
  let bottles = 0;
  let cases = 0;
  let incomplete = false;
  for (const brand of brands) {
    items += brand.items.length;
    for (const stock of brand.totals.values()) {
      bottles += stock.bottles;
      if (stock.boxes === null) incomplete = true;
      else cases += stock.boxes;
    }
  }
  const metrics = [
    ['Brands', qty.format(brands.length), 'text-indigo-900'],
    ['Items', qty.format(items), 'text-slate-800'],
    ['Bottles', qty.format(bottles), 'text-emerald-800'],
    ['Boxes', incomplete ? '—' : boxes.format(cases), 'text-sky-900'],
    ['Shops active', shopCount, 'text-purple-900'],
  ];
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
      {metrics.map(([label, value, color]) => (
        <div key={label} className="flex flex-wrap items-center justify-between gap-1 rounded-xl border-2 border-[#badbf4] bg-white px-3 py-1.5 shadow-2xs last:col-span-2 lg:last:col-span-1">
          <span className="text-[11px] font-bold text-slate-500">{label}</span>
          <span className={`text-sm font-black tabular-nums sm:text-base ${color}`}>{value}</span>
        </div>
      ))}
    </div>
  );
}

async function fetchReport() {
  const [date, shopsRes] = await Promise.all([
    findLatestSnapshotDate(null, todayISO()),
    supabase.from('shops').select('name').order('name'),
  ]);
  const rows = date ? await loadStockDay(date) : [];
  const options = stockOptions(rows);
  const dbShops = (shopsRes.data || []).map((s) => s.name?.trim()).filter(Boolean);
  if (dbShops.length) {
    options.store_name = [...new Set([...dbShops, ...(options.store_name || [])])].sort((a, b) => a.localeCompare(b));
  }
  return { date, rows, options, dbShops };
}

export default function CurrentStock() {
  const [filters, setFilters] = useState({});
  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ['current-stock', todayISO()],
    queryFn: fetchReport,
    retry: 1,
  }, stockQueryClient);
  const { brands, shops: activeShops } = useMemo(() => groupBrandStock(data?.rows ?? [], filters), [data, filters]);
  const categorySummary = useMemo(() => {
    const map = new Map();
    const storeFilter = filters.store_name;
    const typeFilter = filters.liquor_type;
    for (const r of data?.rows ?? []) {
      if (storeFilter?.size && !storeFilter.has(r.store_name?.trim() || 'Unassigned shop')) continue;
      if (typeFilter?.size && !typeFilter.has(r.liquor_type?.trim() || 'Unspecified')) continue;
      const cat = r.subhead?.trim() || 'Unspecified';
      const closing = Number(r.closing_qty) || 0;
      const bpc = Number(r.bottles_per_case) || 0;
      const box = bpc > 0 ? closing / bpc : 0;
      const prev = map.get(cat) || { name: cat, qty: 0, box: 0 };
      prev.qty += closing;
      prev.box += box;
      map.set(cat, prev);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [data, filters.store_name, filters.liquor_type]);
  const names = data?.dbShops?.length ? data.dbShops : (data?.options.store_name ?? []);
  const shops = names
    .map((name, index) => ({ name, palette: getShopPalette(index) }))
    .filter(({ name }) => !filters.store_name?.size || filters.store_name.has(name));
  return (
    <section className="w-full min-w-0 space-y-2.5 p-2.5 text-slate-800 sm:p-3 md:p-4" aria-labelledby="current-stock-title">
      {categorySummary.length > 0 && (
        <div className="bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-2 overflow-x-auto min-w-0">
          {categorySummary.map((cat) => {
            const active = filters.subhead?.has(cat.name) ?? false;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() =>
                  setFilters((prev) => {
                    const current = prev.subhead;
                    const isOnly = current?.size === 1 && current.has(cat.name);
                    return { ...prev, subhead: isOnly ? new Set() : new Set([cat.name]) };
                  })
                }
                className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800 shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="text-xs font-extrabold whitespace-nowrap">{cat.name}</div>
                <div className="text-[11px] whitespace-nowrap mt-1">
                  <span className={`font-bold ${active ? 'text-indigo-700' : 'text-slate-700'}`}>Qty:</span>{' '}
                  <span className={`font-medium ${active ? 'text-indigo-600' : 'text-slate-500'}`}>{qty.format(Math.round(cat.qty))}</span>
                </div>
                <div className="text-[11px] whitespace-nowrap mt-0.5">
                  <span className={`font-bold ${active ? 'text-indigo-700' : 'text-slate-700'}`}>Box:</span>{' '}
                  <span className={`font-medium ${active ? 'text-indigo-600' : 'text-slate-500'}`}>{boxes.format(cat.box)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
      <header className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
        <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-1.5 text-indigo-700 shadow-2xs">
          <ChartColumn size={18} aria-hidden="true" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 id="current-stock-title" className="text-base font-extrabold tracking-tight">Current Stock</h1>
            {data?.date && <time className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">{data.date}</time>}
          </div>
          <p className="text-[11px] font-medium text-slate-500">Closing stock by shop · Select a brand to see its items</p>
        </div>
        <button type="button" aria-label="Refresh stock" disabled={isFetching}
          className="ml-auto flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          onClick={async () => {
            await invalidateStockCache();
            refetch();
          }}>
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} /> Refresh
        </button>
      </header>
      <div className="grid grid-cols-2 gap-2 rounded-xl border-2 border-[#badbf4] bg-[#edf6fe] p-2.5 shadow-2xs sm:p-3 lg:grid-cols-[repeat(4,minmax(0,1fr))_1.5fr_auto]">
        {Object.entries(stockFilters).map(([field, label], index) => (
          <MultiSelectDropdown key={field} compact alignEnd={index % 2 === 1}
            label={label} options={data?.options[field]} selected={filters[field]}
            onChange={selected => setFilters(prev => ({ ...prev, [field]: selected }))} />
        ))}
        <div className="relative">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" className={control + ' w-full pl-7'} placeholder="Brand, item or ID" aria-label="Search brand, item or ID"
            value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <button type="button" className={control + ' flex items-center justify-center gap-1 hover:bg-slate-50'}
          onClick={() => setFilters({})}><RotateCcw size={12} className="text-indigo-600" /> Reset</button>
      </div>
      {data && <StockSummary brands={brands} shopCount={activeShops.length} />}
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not refresh stock. {error.message}</p>}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="max-h-[72dvh] overflow-auto [scrollbar-gutter:stable]" role="region" aria-label="Shop stock columns" tabIndex={0}>
          <table style={{ minWidth: 208 + shops.length * 168 }} className="w-full table-fixed border-separate border-spacing-0 text-center text-xs tabular-nums">
            <caption className="sr-only">Brand and item stock by shop</caption>
            <colgroup><col className="w-36 sm:w-52" /></colgroup>
            {shops.map(({name}) => <colgroup key={name} span={2} />)}
            <thead className="sticky top-0 z-20 bg-[#180e5b] text-[11px] text-white">
              <tr>
                <th scope="col" rowSpan={2} className="sticky left-0 z-10 border-r border-indigo-900 bg-[#180e5b] pl-8 pr-2 text-left font-black tracking-wide">
                  Brand / Item
                </th>
                {shops.map(({name, palette}) => (
                  <th key={name} scope="colgroup" colSpan={2}
                    className={`border-r-2 border-slate-900/50 py-1.5 font-black tracking-wide ${palette.header}`}>
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`size-2 rounded-full ${palette.dot}`} />{name}
                    </span>
                  </th>
                ))}
              </tr>
              <tr className="text-[10px]">
                {shops.map(({name, palette}) => (
                  <React.Fragment key={name}>
                    <th scope="col" className={`px-1 py-1 text-center ${palette.subHeader} ${palette.accent}`}>Bottle Qty</th>
                    <th scope="col" className={`border-r-2 border-slate-900/50 px-1 py-1 text-center ${palette.subHeader} ${palette.accent}`}>Box Qty</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            {brands.map(brand => <BrandGroup key={brand.name} brand={brand} shops={shops} />)}
          </table>
        </div>
        {!brands.length && !error && <div role="status" className="flex flex-col items-center gap-3 px-4 py-20 text-center text-sm text-slate-500">
          <PackageOpen size={32} strokeWidth={1.5} className="text-slate-400" aria-hidden="true" />
          {isPending ? 'Loading stock…' : data?.rows.length ? 'No stock matches these filters' : 'No brand or item data available'}
        </div>}
      </div>
    </section>
  );
}
