import { useState, useEffect, useCallback, useMemo } from "react";
import { Fragment } from "react";
import { useAuth } from "../contexts/AuthContext";
import { bankAuditTabs as tabs, bankAuditPage } from "../../../utils/bankAuditAccess";
import { supabase } from "../supabase";
import TallyOptionMaster from "../components/TallyOptionMaster";
import { addDigital, paymentTotal, sourceVisible, sourceLabel, type Option } from "../services/tallyOptions";
import { initialSettlement, settlementRange, verifiedAmount } from "../services/settlementLimit";

interface BankAuditRecord {
  checkedByName?: string;
  deposits?: Deposit[] | null;
  signoff?: Signature | null;
  updated_at?: string;
  tally_id: string;
  audit_cash: number;
  cash_diff_audit: number;
  bank_cash_date: string | null;
  audit_gpay: number;
  gpay_diff: number;
  bank_gpay_date: string | null;
  audit_paytm: number;
  paytm_diff: number;
  bank_paytm_date: string | null;
  audit_phonepe: number;
  phonepay_diff: number;
  bank_phone_pay_date: string | null;
  audit_card: number;
  card_diff: number;
  bank_card_date: string | null;
  total_diff: number;
  narration: string | null;
}

interface GroupedTally {
  tally_id: string; // distinct tally_id string key
  date: string;
  counters: string[];
  shopNames: string[];
  userNames: string[];
  totalCash: number;
  totalGpay: number;
  totalPaytm: number;
  totalPhonePe: number;
  totalCard: number;
  digital: Map<string, number>;
  recordCount: number;
  audit: BankAuditRecord;
}

const fmt = (n: number) =>
  `₹${(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0 })}`;

const getRowTotalCash = (rec: any) => {
  if (!rec) return 0;
  const rCash =
    (Number(rec.retail_500) || 0) * 500 +
    (Number(rec.retail_200) || 0) * 200 +
    (Number(rec.retail_100) || 0) * 100 +
    (Number(rec.retail_50) || 0) * 50 +
    (Number(rec.retail_20) || 0) * 20 +
    (Number(rec.retail_10) || 0) * 10 +
    (Number(rec.retail_1) || 0) * 1;
  const wsCash =
    (Number(rec.ws_500) || 0) * 500 +
    (Number(rec.ws_200) || 0) * 200 +
    (Number(rec.ws_100) || 0) * 100 +
    (Number(rec.ws_50) || 0) * 50 +
    (Number(rec.ws_20) || 0) * 20 +
    (Number(rec.ws_10) || 0) * 10 +
    (Number(rec.ws_1) || 0) * 1;
  const hdCash =
    (Number(rec.retail_1500) || 0) * 500 +
    (Number(rec.retail_2200) || 0) * 200 +
    (Number(rec.retail_3100) || 0) * 100 +
    (Number(rec.retail_450) || 0) * 50 +
    (Number(rec.retail_520) || 0) * 20 +
    (Number(rec.retail_610) || 0) * 10 +
    (Number(rec.retail_71) || 0) * 1;
  return rCash + wsCash + hdCash;
};

const getRowTotalGpay = (rec: any) => {
  if (!rec) return 0;
  return (
    (Number(rec.retail_gpay) || 0) +
    (Number(rec.ws_gpay_card) || Number(rec.ws_gpay) || 0) +
    (Number(rec.hd_gpay) || Number(rec.expense_gpay_card) || 0)
  );
};

const getRowTotalPhonePe = (rec: any) => {
  if (!rec) return 0;
  return (
    (Number(rec.retail_phonepe) || 0) +
    (Number(rec.ws_phonepe) || 0) +
    (Number(rec.hd_phonepe) || Number(rec.bd_phonepe) || 0)
  );
};

const getRowTotalPaytm = (rec: any) => {
  if (!rec) return 0;
  return (
    (Number(rec.retail_paytm) || 0) +
    (Number(rec.ws_paytm) || Number(rec.ws_patym) || 0) +
    (Number(rec.hd_paytm) || 0)
  );
};

const getRowTotalCard = (rec: any) => {
  if (!rec) return 0;
  return (
    (Number(rec.retail_card) || 0) +
    (Number(rec.ws_card) || 0) +
    (Number(rec.hd_card) || 0)
  );
};

const modes = [
  ["Cash", "totalCash", "audit_cash", "bank_cash_date", "cash_diff_audit"],
  ["Card", "totalCard", "audit_card", "bank_card_date", "card_diff"],
  ["GPay", "totalGpay", "audit_gpay", "bank_gpay_date", "gpay_diff"],
  ["Paytm", "totalPaytm", "audit_paytm", "bank_paytm_date", "paytm_diff"],
  [
    "PhonePe",
    "totalPhonePe",
    "audit_phonepe",
    "bank_phone_pay_date",
    "phonepay_diff",
  ],
] as const;
type Mode = string;
const isCustom = (name: string) => !modes.some(([mode]) => mode === name);

function paymentNames(catalog: Option[] | null) {
  return (catalog || []).filter(o => !o.is_deleted && o.denom == null && !o.source_key).map(o => o.name).filter(isCustom);
}

function columnNames(groups: GroupedTally[], catalog: string[] = []) {
  const names = new Set(catalog);
  for (const g of groups) {
    for (const name of g.digital.keys()) names.add(name);
    for (const e of g.audit.deposits || []) if (isCustom(e.mode)) names.add(e.mode);
  }
  return [...modes.map(([mode]) => mode), ...[...names].sort()];
}
type Bank = { id: string | number; bank_name: string };
type Deposit = { mode: Mode; bankId?: Bank["id"]; bank: string; date: string; amount: string };
type Signature = {
  name: string;
  on: string;
  remarks: string;
  reported: number[];
};
type Draft = { entries: Deposit[]; narration: string };
const panel = "bg-white border border-gray-200 rounded-xl shadow-xs p-2";
const input =
  "rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs min-w-0 focus:ring-2 focus:ring-[#2a5298]";
const button =
  "rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ";
const primary = button + "bg-[#2a5298] text-white hover:bg-[#1e3c72]";
const secondary = button + "bg-gray-100 text-gray-700 hover:bg-gray-200";
const round = (v: number) => Math.round(v * 100) / 100;
function deposits(g: GroupedTally): Deposit[] {
  return (
    g.audit.deposits ??
    modes.flatMap(([mode, , amount, date]) =>
      g.audit[amount]
        ? [
            {
              mode,
              amount: String(g.audit[amount]),
              date: g.audit[date] || "",
              bank: "",
            },
          ]
        : [],
    )
  );
}
function reconcile(g: GroupedTally, entries = deposits(g), columns = columnNames([g])) {
  return columns.map(mode => {
    const builtin = modes.find(([name]) => name === mode);
    const [, , amount, date, diff] = builtin || [];
    const payments = entries.filter((e) => e.mode === mode);
    const settled = round(
      payments.reduce((sum, e) => sum + Number(e.amount), 0),
    );
    const reported = round(builtin ? g[builtin[1]] : g.digital.get(mode) || 0),
      balance = round(reported - settled);
    const verified = verifiedAmount(mode, reported, settled);
    const status = verified === reported
      ? "Matched"
      : !verified
        ? "Unverified"
        : balance > 0
          ? "Pending"
          : "Excess";
    return {
      mode,
      amount,
      date,
      diff,
      reported,
      settled,
      verified,
      balance,
      status,
      payments,
    };
  });
}
function buildDepositsFromAudit(item: any, bankList: Bank[]): Deposit[] {
  const bankNameById = new Map(bankList.map((b) => [String(b.id), b.bank_name]));
  const entries: Deposit[] = [];
  for (const [mode, , amountCol, dateCol] of modes) {
    if (mode === "Cash" && Array.isArray(item.cash_entries) && item.cash_entries.length) {
      for (const cash of item.cash_entries) {
        entries.push({
          mode,
          bankId: cash.bank_id,
          bank: bankNameById.get(String(cash.bank_id)) || "",
          date: cash.date || "",
          amount: String(cash.amount ?? ""),
        });
      }
      continue; // audit_cash is the sum of these entries.
    }
    const bankId = item[`${mode.toLowerCase()}_bank`];
    const bank = bankId != null ? bankNameById.get(String(bankId)) || "" : "";
    const date = item[dateCol] || "";
    const amountNum = Number(item[amountCol]) || 0;
    const amount = amountNum > 0 ? String(amountNum) : "";
    if (bank || date || amount) {
      entries.push({ mode, bankId, bank, date, amount });
    }
  }
  for (const entry of item.custom_settlements || []) {
    if (!isCustom(entry.mode)) continue;
    entries.push({
      mode: entry.mode, bankId: entry.bank_id,
      bank: bankNameById.get(String(entry.bank_id)) || "",
      date: entry.date || "", amount: String(entry.amount),
    });
  }
  return entries;
}
const detailKey = (id: string) => "petty-cash:bank-audit:" + id;
function readDetails(id: string, updatedAt: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(detailKey(id)) || "null");
    if (
      saved &&
      (saved.updated_at === updatedAt ||
        Date.parse(saved.updated_at) === Date.parse(updatedAt))
    )
      return { signoff: saved.signoff };
  } catch {}
  return {};
}
function payload(g: GroupedTally, draft: Draft, banks: Bank[], employeeId: string | number | undefined, enabled = columnNames([g])) {
  const checkedBy = String(employeeId ?? "").trim();
  if (!checkedBy) throw new Error("Cannot save this audit. Your account needs a linked employee ID.");
  const lines = reconcile(g, draft.entries);
  for (const line of lines) {
    if (!enabled.includes(line.mode)) continue;
    const { min, max } = settlementRange(line.mode, line.reported);
    if (!Number.isFinite(line.settled) || line.settled > max ||
        (line.mode !== "Cash" && line.payments.length > 0 && line.settled < min))
      throw new Error(limitWarning(line.mode, min, max));
  }
  const fields: Record<string, number | string | null> = {};
  for (const l of lines) {
    if (isCustom(l.mode)) continue;
    const ids = new Set(l.payments.map(e => e.bankId));
    fields[`${l.mode.toLowerCase()}_bank`] = ids.size === 1 ? l.payments[0].bankId ?? null : null;
    fields[l.amount] = l.settled;
    fields[l.date] =
      l.payments
        .map((e) => e.date)
        .sort()
        .pop() || null;
    fields[l.diff] = l.balance;
  }
  return {
    ...fields,
    ...(lines.some(l => isCustom(l.mode) && l.payments.length) || g.audit.deposits?.some(e => isCustom(e.mode)) ? {
      custom_settlements: draft.entries.filter(e => isCustom(e.mode) && e.amount).map(e => ({
        mode: e.mode, bank_id: e.bankId ?? null, date: e.date, amount: Number(e.amount),
      })),
    } : {}),
    cash_entries: draft.entries.filter(e => e.mode === "Cash").map(e => {
      const bank = banks.find(b => String(b.id) === String(e.bankId));
      if (!bank || !e.date || !Number.isFinite(Number(e.amount)) || Number(e.amount) <= 0)
        throw new Error("Select a bank, deposit date and positive amount for each cash entry.");
      return { bank_id: bank.id, date: e.date, amount: Number(e.amount) };
    }),
    tally_id: g.tally_id,
    checked_by: checkedBy,
    narration: draft.narration || null,
    total_diff: round(
      lines.reduce((sum, l) => sum + l.balance, 0),
    ),
    updated_at: new Date().toISOString(),
  };
}
const blank = (mode: Mode): Deposit => ({
  bankId: undefined,
  mode,
  bank: "",
  date: "",
  amount: "",
});
function limitWarning(mode: Mode, minimum: number, maximum: number) {
  return mode === "Cash"
    ? `Enter ${fmt(maximum)} or less. Cash deposits cannot exceed the reported total.`
    : `Enter between ${fmt(minimum)} and ${fmt(maximum)}. The remaining ${mode} amount cannot exceed 2.5%.`;
}
function startDraft(g: GroupedTally, editable: boolean, enabled = columnNames([g])) {
  const entries = deposits(g);
  return {
    entries: [
      ...entries,
      ...reconcile(g, entries, enabled)
        .filter(line => !line.payments.length)
        .map(({ mode, reported }) => ({
          ...blank(mode),
          amount: editable ? initialSettlement(mode, reported) : "",
        })),
    ],
    narration: g.audit.narration || "",
  };
}
function Balance({ line }: { line: ReturnType<typeof reconcile>[number] }) {
  const { balance: value, reported, mode, status } = line;
  const matched = status === "Matched";
  const showMargin = mode !== "Cash" && reported > 0;
  if (matched)
    return <span className="block font-semibold text-emerald-700">
      {showMargin && `${fmt(value)} (${((value / reported) * 100).toFixed(2)}%) - `}Matched
    </span>;
  if (value > 0)
    return (
      <span
        className="block font-semibold text-red-600"
        aria-label={"Unverified " + fmt(value)}
      >
        {fmt(value)}
      </span>
    );
  return <span className="block text-amber-700">Excess {fmt(-value)}</span>;
}
function Check({
  columns,
  label,
  g,
  banks,
  onSave,
  editable,
}: {
  g: GroupedTally;
  banks: Bank[];
  columns: string[];
  label: (mode: string) => string;
  onSave: (d: Draft) => void;
  editable: boolean;
}) {
  const [draft, setDraft] = useState(() => startDraft(g, editable, columns));
  const [warningIndex, setWarningIndex] = useState<number | null>(null);
  const { entries, narration } = draft;
  function update(i: number, patch: Partial<Deposit>) {
    if (patch.amount !== undefined) setWarningIndex(null);
    setDraft({
      ...draft,
      entries: entries.map((e, j) => (i === j ? { ...e, ...patch } : e)),
    });
  }
  return (
    <form
      className="space-y-1.5 p-1 bg-slate-50 whitespace-normal"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (!editable) return;
        onSave({
          narration: narration.trim(),
          entries: entries.filter((e) => e.amount),
        });
      }}
    >
      <div className="audit-cards grid gap-1.5">
        {reconcile(g, entries, columns).flatMap((l) =>
          l.payments.map((e, position) => {
            const i = entries.indexOf(e);
            const required = !!(e.bank || e.date || e.amount);
            // Allow the current entry to be edited up to the balance left by its siblings.
            const { min, max: maxAmount } = settlementRange(l.mode, l.reported, l.settled - Number(e.amount));
            const minAmount = l.mode === "Cash" ? 0.01 : min;
            const outsideRange = !!e.amount && (Number(e.amount) < minAmount || Number(e.amount) > maxAmount);
            return (
              <section key={l.mode + position} className={panel + " min-w-0 text-left"}>
                <div className="flex justify-between font-bold gap-1">
                  <span>{label(l.mode)}{l.payments.length > 1 ? ` ${position + 1}` : ""}</span>
                  <span>{fmt(l.reported)}</span>
                </div>
                <div className="flex justify-between text-[11px] mb-1 gap-1">
                  <span className="text-gray-600">Verified {fmt(l.verified)}</span>
                  <Balance line={l} />
                </div>
                <fieldset
                  disabled={!editable}
                  className="min-w-0 grid gap-1 mb-1 text-[11px] [&_label]:min-w-0 [&_input]:block [&_select]:block"
                >
                  <label>
                    Bank
                    <select
                      className={input + " w-full"}
                      required={required && (e.mode === "Cash" || banks.length > 0)}
                      value={e.bankId ?? ""}
                      onChange={(ev) => {
                        const selected = banks.find(b => String(b.id) === ev.target.value);
                        update(i, { bankId: selected?.id, bank: selected?.bank_name || "" });
                      }}
                    >
                      <option value="">Select bank</option>
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>{b.bank_name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {e.mode === "Cash" ? "Deposit" : "Settlement"} date
                    <input
                      type="date"
                      className={input + " w-full"}
                      min={g.date}
                      required={required}
                      value={e.date}
                      onChange={(ev) => update(i, { date: ev.target.value })}
                    />
                  </label>
                  <label>
                    Amount ({l.mode === "Cash" ? "max " : fmt(minAmount) + " to "}{fmt(maxAmount)})
                    <input
                      className={input + " w-full"}
                      type="number"
                      min={minAmount}
                      max={maxAmount}
                      aria-invalid={outsideRange}
                      step="0.01"
                      required={required}
                      value={e.amount}
                      onChange={(ev) => {
                        const amount = ev.target.value;
                        if (amount === "" || (Number(amount) >= 0 && Number(amount) <= maxAmount)) {
                          update(i, { amount });
                        } else {
                          setWarningIndex(i);
                        }
                      }}
                    />
                  </label>
                  {editable && (warningIndex === i || outsideRange) && (
                    <p role="alert" className="text-xs font-semibold text-rose-700">
                      {limitWarning(l.mode, minAmount, maxAmount)}
                    </p>
                  )}
                  {editable && (
                    <div className="flex flex-wrap gap-1 items-end [&_button]:text-[11px] [&_button]:px-1.5">
                      {l.mode !== "Cash" && minAmount > 0 && (
                        <button
                          type="button"
                          className={secondary}
                          disabled={Number(e.amount) === minAmount}
                          onClick={() => update(i, { amount: String(minAmount) })}
                        >
                          Use minimum
                        </button>
                      )}
                      {l.mode === "Cash" && maxAmount > 0 && Number(e.amount) !== maxAmount && (
                        <button
                          type="button"
                          className={secondary}
                          onClick={() =>
                            update(i, { amount: String(maxAmount) })
                          }
                        >
                          Use balance
                        </button>
                      )}
                      <button
                        type="button"
                        className={secondary}
                        onClick={() => {
                          setWarningIndex(null);
                          if (l.payments.length === 1) update(i, blank(e.mode));
                          else setDraft({ ...draft, entries: entries.filter((_, j) => j !== i) });
                        }}
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </fieldset>
                {editable && l.mode === "Cash" && position === l.payments.length - 1 && (
                  <button
                    type="button"
                    disabled={l.balance <= 0}
                    className={secondary + " w-full"}
                    onClick={() => setDraft({ ...draft, entries: [...entries, blank("Cash")] })}
                  >
                    + Add cash entry
                  </button>
                )}
              </section>
            );
          })
        )}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 font-semibold flex-1 min-w-0">
          Narration
          <textarea
            rows={1}
            className={input + " flex-1"}
            readOnly={!editable}
            value={narration}
            onChange={(ev) =>
              setDraft({ ...draft, narration: ev.target.value })
            }
          />
        </label>
        {editable && <button className={primary}>Save all</button>}
      </div>
    </form>
  );
}

const auditDate = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric",
});

function AuditResults({ rows, names, label, onReopen }: {
  label: (mode: string) => string;
  names: string[];
  onReopen?: (id: string) => void;
  rows: { g: GroupedTally; lines: ReturnType<typeof reconcile> }[];
}) {
  // Reserve space for the largest split in the filtered results only.
  const slots = rows.reduce((max, row) => Math.max(max, row.lines[0].payments.length), 1);
  const cashColumns = 2 + slots * 3;
  const otherModes = names.slice(1);
  const columns = 3 + cashColumns + otherModes.length * 4 + 2;
  return (
    <div className="max-w-full overflow-x-auto rounded-t-2xl" role="region" aria-label="Audit results" tabIndex={0}>
      <table className="w-full text-center tabular-nums text-xs border-collapse [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_td]:whitespace-nowrap">
        <thead className="bg-slate-800 text-slate-200 uppercase font-bold text-[10px] tracking-wider [&_th]:whitespace-nowrap [&_th]:px-3 [&_th]:py-2 [&_th]:text-center [&_th]:border-slate-600">
          <tr>
            <th rowSpan={2} scope="col" className="min-w-28">Date / Tally</th>
            <th rowSpan={2} scope="col" className="min-w-32">Shop / Counter</th>
            <th rowSpan={2} scope="col" className="min-w-24">Audit Date</th>
            <th colSpan={cashColumns} scope="colgroup" className="border-l">Cash</th>
            {otherModes.map((mode) => <th key={mode} colSpan={4} scope="colgroup" className="border-l">{label(mode)}</th>)}
            <th rowSpan={2} scope="col" className="border-l">Reported</th>
            <th rowSpan={2} scope="col" className="min-w-32">Auditor Name</th>
          </tr>
          <tr className="[&_th]:min-w-24">
            <th scope="col" className="border-l">Cash Amount</th>
            {Array.from({ length: slots }, (_, i) => (
              <Fragment key={i}>
                <th scope="col">Settled Bank {i + 1}</th>
                <th scope="col">Deposit Date {i + 1}</th>
                <th scope="col">Settled Amount {i + 1}</th>
              </Fragment>
            ))}
            <th scope="col">Total Settled Amount</th>
            {otherModes.map((mode) => (
              <Fragment key={mode}>
                <th scope="col" className="border-l">{label(mode)} Amount</th>
                <th scope="col">Settled Bank</th>
                <th scope="col">Settlement Date</th>
                <th scope="col">Settled Amount</th>
              </Fragment>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ g, lines }) => {
            const [cash, ...others] = lines;
            const unused = slots - cash.payments.length;
            const { updated_at, checkedByName, signoff, narration } = g.audit;
            const changed = signoff && modes.some(([mode], i) => lines.some(line => line.mode === mode && line.reported !== (signoff.reported[i] ?? 0)));
            return (
              <Fragment key={g.tally_id}>
                <tr className="hover:bg-blue-50">
                  <td className="text-left">{g.date}<div className="text-slate-500">{g.tally_id}</div></td>
                  <td className="text-left">{g.shopNames.join(", ")}<div className="text-slate-500">{g.counters.join(", ")}</div></td>
                  <td>{updated_at ? auditDate.format(new Date(updated_at)) : "—"}</td>
                  <td>{fmt(cash.reported)}</td>
                  {cash.payments.map((entry, i) => (
                    <Fragment key={i}>
                      <td>{entry.bank || "Unassigned"}</td>
                      <td>{entry.date || "—"}</td>
                      <td>{entry.amount ? fmt(Number(entry.amount)) : "—"}</td>
                    </Fragment>
                  ))}
                  {unused > 0 && <td colSpan={unused * 3} className="bg-slate-50" />}
                  <td className={cash.status === "Matched" && cash.settled > 0 ? "font-semibold text-emerald-700 bg-emerald-50" : "font-semibold bg-blue-50"}>{fmt(cash.settled)}</td>
                  {others.map(line => {
                    const entry = line.payments[0];
                    return (
                      <Fragment key={line.mode}>
                        <td>{fmt(line.reported)}</td>
                        <td>{entry?.bank || "—"}</td>
                        <td>{entry?.date || "—"}</td>
                        <td className={line.status === "Matched" && line.settled > 0 ? "font-semibold text-emerald-700 bg-emerald-50" : ""}>
                          {entry?.amount ? fmt(line.settled) : "—"}
                        </td>
                      </Fragment>
                    );
                  })}
                  <td className="font-bold">{fmt(lines.reduce((sum, line) => sum + line.reported, 0))}</td>
                  <td>
                    {checkedByName || "—"}
                    {signoff && onReopen && (
                      <button type="button" className={secondary + " block mx-auto mt-1"}
                        onClick={() => onReopen(g.tally_id)}>
                        Reopen tally
                      </button>
                    )}
                  </td>
                </tr>
                {(narration || changed) && (
                  <tr>
                    <td colSpan={columns} className="text-left bg-slate-50">
                      {narration && <span>Narration · {narration}</span>}
                      {changed && <strong className="block text-rose-700">Store totals changed since sign-off</strong>}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Fetch every page so an audit outside the first API page never appears unsigned.
async function readAll(table: string, order: string, columns = "*") {
  const rows = [];
  for (;;) {
    const query = supabase
      .from(table)
      .select(columns)
      .order(order, { ascending: false });
    if (order === "date") query.order("id");
    const { data, error } = await query.range(rows.length, rows.length + 499);
    if (error) throw error;
    if (!data.length) return rows;
    rows.push(...data);
  }
}

export default function BankAudit() {
  const {
    user,
    isAdmin,
    getAllowedCounters,
    hasShopAccess,
    hasPageAccess,
    hasPageModifyAccess,
  } = useAuth();
  const visibleTabs = tabs.filter(t => hasPageAccess(bankAuditPage(t)));
  const [catalog, setCatalog] = useState<Option[] | null>(null);
  const [groupedTallies, setGroupedTallies] = useState<GroupedTally[]>([]);
  const [shops, setShops] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [shopFilter, setShopFilter] = useState("");
  const [counterFilter, setCounterFilter] = useState("");

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg(null), 4000);
  };
  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const [options, talliesData, auditData, master] = await Promise.all([
        supabase.from("petty_cash_tally_options").select("*").order("name"),
        readAll("petty_cash_tallies", "date"),
        readAll(
          "petty_cash_bank_audit",
          "tally_id",
          "*,checker:users!petty_cash_bank_audit_checked_by_fkey(user_name)",
        ),
        supabase
          .from("petty_cash_bank_master")
          .select("id,bank_name")
          .order("bank_name"),
      ]);
      const names = paymentNames(options.data);
      if (options.error) showToast("Could not load payment names. Showing saved payments only.", "error");
      setCatalog(options.error ? null : options.data);
      const bankList = (master.data || []).filter((b) => b.bank_name?.trim());
      setBanks(bankList);
      if (master.error) showToast(master.error.message, "error");
      const auditMap: Record<string, BankAuditRecord> = {};
      if (auditData) {
        auditData.forEach((item: any) => {
          const tIdStr = (item.tally_id || "").toString();
          auditMap[tIdStr] = {
            checkedByName: item.checker?.user_name?.trim() || item.checked_by,
            updated_at: item.updated_at,
            ...readDetails(tIdStr, item.updated_at),
            deposits: buildDepositsFromAudit(item, bankList),
            tally_id: tIdStr,
            audit_cash: Number(item.audit_cash) || 0,
            cash_diff_audit: Number(item.cash_diff_audit) || 0,
            bank_cash_date: item.bank_cash_date || null,
            audit_gpay: Number(item.audit_gpay) || 0,
            gpay_diff: Number(item.gpay_diff) || 0,
            bank_gpay_date: item.bank_gpay_date || null,
            audit_paytm: Number(item.audit_paytm) || 0,
            paytm_diff: Number(item.paytm_diff) || 0,
            bank_paytm_date: item.bank_paytm_date || null,
            audit_phonepe: Number(item.audit_phonepe) || 0,
            phonepay_diff: Number(item.phonepay_diff) || 0,
            bank_phone_pay_date: item.bank_phone_pay_date || null,
            audit_card: Number(item.audit_card) || 0,
            card_diff: Number(item.card_diff ?? item.card_diff_audit) || 0,
            bank_card_date: item.bank_card_date || item.card_date || null,
            total_diff: Number(item.total_diff) || 0,
            narration: item.narration || "",
          };
        });
      }

      // 3. Group petty_cash_tallies by distinct tally_id string
      const tallyGroupsMap: Record<
        string,
        {
          date: string;
          counters: Set<string>;
          shops: Set<string>;
          users: Set<string>;
          totalCash: number;
          totalGpay: number;
          totalPaytm: number;
          totalPhonePe: number;
          totalCard: number;
          digital: Map<string, number>;
          count: number;
        }
      > = {};

      (talliesData || []).forEach((t: any) => {
        const key = (t.tally_id || `ID-${t.id}`).toString().trim();
        if (!tallyGroupsMap[key]) {
          tallyGroupsMap[key] = {
            date: t.date || "",
            counters: new Set(),
            shops: new Set(),
            users: new Set(),
            totalCash: 0,
            totalGpay: 0,
            totalPaytm: 0,
            totalPhonePe: 0,
            totalCard: 0,
            digital: new Map(names.map(name => [name, 0] as const)),
            count: 0,
          };
        }

        const group = tallyGroupsMap[key];
        if (t.counter) group.counters.add(t.counter);
        if (t.shop_name) group.shops.add(t.shop_name);
        if (t.name) group.users.add(t.name);

        group.totalCash += getRowTotalCash(t) + paymentTotal(t.custom_payments);
        addDigital(group.digital, t.custom_payments);
        group.totalGpay += getRowTotalGpay(t);
        group.totalPaytm += getRowTotalPaytm(t);
        group.totalPhonePe += getRowTotalPhonePe(t);
        group.totalCard += getRowTotalCard(t);
        group.count += 1;
      });

      // 4. Construct GroupedTally objects
      const groupedList: GroupedTally[] = Object.entries(tallyGroupsMap).map(
        ([tId, grp]) => {
          const existingAudit = auditMap[tId] || {
            tally_id: tId,
            audit_cash: 0,
            cash_diff_audit: 0,
            bank_cash_date: null,
            audit_gpay: 0,
            gpay_diff: 0,
            bank_gpay_date: null,
            audit_paytm: 0,
            paytm_diff: 0,
            bank_paytm_date: null,
            audit_phonepe: 0,
            phonepay_diff: 0,
            bank_phone_pay_date: null,
            audit_card: 0,
            card_diff: 0,
            bank_card_date: null,
            total_diff: 0,
            narration: "",
          };

          return {
            tally_id: tId,
            date: grp.date,
            counters: Array.from(grp.counters),
            shopNames: Array.from(grp.shops),
            userNames: Array.from(grp.users),
            totalCash: grp.totalCash,
            totalGpay: grp.totalGpay,
            totalPaytm: grp.totalPaytm,
            totalPhonePe: grp.totalPhonePe,
            totalCard: grp.totalCard,
            digital: grp.digital,
            recordCount: grp.count,
            audit: existingAudit,
          };
        },
      );

      setGroupedTallies(groupedList);
    } catch (err: any) {
      setGroupedTallies([]);
      console.error("[BankAudit] Error fetching data:", err);
      showToast(err.message || "Failed to load audit data", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchShops = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("shop")
        .select("id, shop_name")
        .order("shop_name");
      if (!error && data) {
        setShops(
          data.map((r: any) => ({
            id: r.id.toString(),
            name: r.shop_name || "",
          })),
        );
      }
    } catch (err) {
      console.error("[BankAudit] Error fetching shops:", err);
    }
  }, []);

  useEffect(() => {
    fetchRows();
    fetchShops();
  }, [fetchRows, fetchShops]);

  // Allowed counters permission check
  const allowedCounters = useMemo(() => {
    if (!user) return [];
    if (isAdmin() || user.role === "admin" || user.role === "office_admin") {
      return ["Counter 1", "Counter 2", "Counter 3", "Counter 4"];
    }
    const ac = getAllowedCounters();
    if (ac && ac.length > 0) {
      return ac;
    }
    return ["Counter 1", "Counter 2", "Counter 3", "Counter 4"];
  }, [user, isAdmin, getAllowedCounters]);

  const counterOptions = useMemo(() => {
    const defaultCounters = [
      "Counter 1",
      "Counter 2",
      "Counter 3",
      "Counter 4",
    ];
    return defaultCounters.filter((c) =>
      allowedCounters.some(
        (ac) =>
          ac
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]/g, "") ===
          c
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]/g, ""),
      ),
    );
  }, [allowedCounters]);

  // Filtered list based on search/date/shop/counter
  const filtered = useMemo(() => {
    return groupedTallies.filter((g) => {
      const hasAllowedCounter =
        g.counters.length === 0 ||
        g.counters.every((cVal) =>
          allowedCounters.some(
            (ac) =>
              ac
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]/g, "") ===
              cVal
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]/g, ""),
          ),
        );
      if (!hasAllowedCounter) return false;

      const hasAllowedShop =
        g.shopNames.length === 0 ||
        g.shopNames.every((sName) => hasShopAccess(sName));
      if (!hasAllowedShop) return false;

      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        g.tally_id.toLowerCase().includes(q) ||
        g.userNames.some((u) => u.toLowerCase().includes(q)) ||
        g.shopNames.some((s) => s.toLowerCase().includes(q)) ||
        g.counters.some((c) => c.toLowerCase().includes(q));

      const matchesFromDate = !fromDate || g.date >= fromDate;
      const matchesToDate = !toDate || g.date <= toDate;
      const matchesShop =
        !shopFilter ||
        g.shopNames.some((s) => s.toLowerCase() === shopFilter.toLowerCase());
      const matchesCounter =
        !counterFilter ||
        g.counters.some(
          (c) => c.toLowerCase().trim() === counterFilter.toLowerCase().trim(),
        );

      return (
        matchesSearch &&
        matchesFromDate &&
        matchesToDate &&
        matchesShop &&
        matchesCounter
      );
    });
  }, [
    groupedTallies,
    allowedCounters,
    hasShopAccess,
    search,
    fromDate,
    toDate,
    shopFilter,
    counterFilter,
  ]);

  const [banks, setBanks] = useState<
    { id: string | number; bank_name: string }[]
  >([]);

  const [selectedTab, setTab] = useState(visibleTabs[0]);
  const tab = visibleTabs.includes(selectedTab) ? selectedTab : visibleTabs[0];
  const isModifyAllowed = !!tab && hasPageModifyAccess(bankAuditPage(tab));
  const [status, setStatus] = useState("All");
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState(false);
  const [bank, setBank] = useState("");
  const [editingBankId, setEditingBankId] = useState<string | number | null>(null);
  const [editingBankName, setEditingBankName] = useState("");
  const [period, setPeriod] = useState("Date range");
  const [store, audit, result, master] = tabs;
  const canEdit = isModifyAllowed && !loading && !busy;
  const label = (mode: string) => sourceLabel(catalog, mode);
  const columns = columnNames(filtered, paymentNames(catalog)).filter(mode => sourceVisible(catalog, mode));
  const rows = filtered.map((g) => ({ g, lines: reconcile(g, deposits(g), columns) }));
  const visible = rows.filter(
    ({ g, lines }) =>
      tab !== audit ||
      g.tally_id === open ||
      status === "All" ||
      lines.some(
        (l) =>
          (l.reported || l.verified) &&
          (status === "Open" ? l.status !== "Matched" : l.status === status),
      ),
  );
  const sourceTotals = columns.map((mode, i) => ({
    mode,
    reported: round(visible.reduce((sum, row) => sum + row.lines[i].reported, 0)),
    settled: round(visible.reduce((sum, row) => sum + row.lines[i].settled, 0)),
  }));
  const lines = visible
    .flatMap((r) => r.lines)
    .filter((l) => l.reported || l.verified);
  const sum = (field: "reported" | "verified") =>
    lines.reduce((s, l) => s + l[field], 0);
  const pending = lines.reduce((s, l) => l.status === "Matched" ? s : s + Math.max(l.balance, 0), 0);
  const excess = lines.reduce((s, l) => s + Math.max(-l.balance, 0), 0);
  const matched = lines.filter((l) => l.status === "Matched").length;
  async function commit(
    work: () => PromiseLike<{ error: any }>,
    message: string,
    onError?: (message: string) => void,
  ) {
    if (!canEdit) return;
    setBusy(true);
    try {
      const { error } = await work();
      if (error) throw error;
      setOpen("");
      setBank("");
      showToast(message);
      await fetchRows();
    } catch (err: any) {
      if (onError) onError(err.message || "Unable to save");
      else showToast(err.message || "Unable to save", "error");
    } finally {
      setBusy(false);
    }
  }
  function save(g: GroupedTally, draft: Draft) {
    return commit(async () => {
      const record = payload(g, draft, banks, user?.employee_id, columns);
      const { error } = await supabase
        .from("petty_cash_bank_audit")
        .upsert(record, { onConflict: "tally_id" });
      return { error };
    }, "Audit saved");
  }
  // Keep previously signed tallies locked until a results editor reopens them.
  function reopenTally(id: string) {
    if (tab !== result || !canEdit || !window.confirm("Reopen tally " + id + "?")) return;
    return commit(async () => {
      localStorage.removeItem(detailKey(id));
      return { error: null };
    }, "Tally reopened");
  }
  function choosePeriod(type: string, date: string) {
    setPeriod(type);
    if (type === "Date range" || !date) return;
    const start = new Date(date.slice(0, 10) + "T00:00:00Z");
    if (type === "Weekly")
      start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    else start.setUTCDate(1);
    setFromDate(start.toISOString().slice(0, 10));
    if (type === "Weekly") start.setUTCDate(start.getUTCDate() + 6);
    else start.setUTCMonth(start.getUTCMonth() + 1, 0);
    setToDate(start.toISOString().slice(0, 10));
  }
  if (!tab) return null;
  return (
    <div className="space-y-4 text-xs text-gray-800">
      {toastMsg && (
        <div
          role="status"
          className={
            "fixed right-4 top-4 z-50 rounded-lg p-4 text-white shadow-lg " +
            (toastMsg.type === "error" ? "bg-rose-600" : "bg-emerald-600")
          }
        >
          {toastMsg.text}
        </div>
      )}
      <fieldset disabled={busy || loading} className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl shadow-xs px-3 py-2 [&_button]:px-3 [&_button]:py-1.5">
          <div className="order-last ml-auto">
            <button
              className={secondary}
              onClick={() => {
                fetchRows();
                fetchShops();
              }}
            >
              Refresh
            </button>
          </div>
          <nav className="flex flex-wrap gap-2">
            {visibleTabs.map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  setTab(t);
                  setOpen("");
                }}
                className={tab === t ? primary : secondary}
              >
                {t}
              </button>
            ))}
          </nav>
        </div>
        {loading ? (
          <div
            role="status"
            className={
              panel +
              " flex min-h-60 flex-col items-center justify-center gap-3 text-sm font-semibold text-[#2a5298]"
            }
          >
            <span
              aria-hidden="true"
              className="size-8 rounded-full border-4 border-blue-100 border-t-[#2a5298] motion-safe:animate-spin"
            />
            Loading tallies…
          </div>
        ) : (
          <>
            {tab === master ? (
              <div className="grid gap-3 items-start xl:grid-cols-2">
              <div className={panel}>
                <h3 className="text-base font-bold">Bank Master</h3>
                {isModifyAllowed && (
                  <form
                    className="flex gap-2 my-4"
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      const name = bank.trim();
                      if (
                        !name ||
                        banks.some(
                          (b) =>
                            b.bank_name.trim().toLowerCase() ===
                            name.toLowerCase(),
                        )
                      )
                        return showToast("Enter a unique bank name", "error");
                      commit(
                        () =>
                          supabase
                            .from("petty_cash_bank_master")
                            .insert({ bank_name: name }),
                        "Bank added",
                      );
                    }}
                  >
                    <input
                      className={input + " flex-1"}
                      aria-label="Bank name"
                      placeholder="New bank name"
                      value={bank}
                      onChange={(ev) => setBank(ev.target.value)}
                    />
                    <button className={primary} disabled={!canEdit}>
                      Add bank
                    </button>
                  </form>
                )}
                {!banks.length && <p>No banks configured.</p>}
                {!!banks.length && (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-800 text-white">
                      <tr>
                        <th scope="col" className="w-16 px-2 py-2 text-center">Sr. No.</th>
                        <th scope="col" className="px-3 py-2 text-left">Bank Name</th>
                        {isModifyAllowed && <th scope="col" className="w-32 px-2 py-2 text-center">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {banks.map((b, index) => (
                        <tr key={b.id} className="border-b border-gray-100 hover:bg-slate-50">
                          <td className="p-2 text-center tabular-nums">{index + 1}</td>
                          <td className="px-3 py-2 font-medium text-gray-800">
                            {isModifyAllowed && editingBankId === b.id ? (
                              <input
                                autoFocus
                                className={input + " w-full"}
                                value={editingBankName}
                                onChange={(ev) => setEditingBankName(ev.target.value)}
                                aria-label="Edit bank name"
                              />
                            ) : b.bank_name}
                          </td>
                          {isModifyAllowed && (
                            <td className="p-2 text-center">
                              {editingBankId === b.id ? (
                                <div className="flex justify-center gap-1">
                                  <button
                                    type="button"
                                    className={primary}
                                    disabled={!canEdit}
                                    onClick={() => {
                                      const name = editingBankName.trim();
                                      if (
                                        !name ||
                                        banks.some(
                                          (other) =>
                                            other.id !== b.id &&
                                            other.bank_name.trim().toLowerCase() ===
                                              name.toLowerCase(),
                                        )
                                      ) {
                                        return showToast("Enter a unique bank name", "error");
                                      }
                                      commit(
                                        () =>
                                          supabase
                                            .from("petty_cash_bank_master")
                                            .update({ bank_name: name })
                                            .eq("id", b.id),
                                        "Bank updated",
                                      );
                                      setEditingBankId(null);
                                      setEditingBankName("");
                                    }}
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                                    onClick={() => {
                                      setEditingBankId(null);
                                      setEditingBankName("");
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className={secondary}
                                  disabled={!canEdit}
                                  aria-label={"Edit " + b.bank_name}
                                  onClick={() => {
                                    setEditingBankId(b.id);
                                    setEditingBankName(b.bank_name);
                                  }}
                                >
                                  Edit
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <TallyOptionMaster options={catalog} editable={isAdmin() && isModifyAllowed} commit={commit} />
              </div>
            ) : (
              <>
                <div
                  className={panel + " flex flex-wrap items-end gap-2"}
                  onChange={() => {
                    setOpen("");
                  }}
                >
                  <select
                    className={input}
                    aria-label="Period"
                    value={period}
                    onChange={(ev) =>
                      choosePeriod(
                        ev.target.value,
                        fromDate ||
                          filtered[0]?.date ||
                          new Date().toISOString(),
                      )
                    }
                  >
                    {["Date range", "Weekly", "Monthly"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <label>
                    From{" "}
                    <input
                      className={input}
                      type="date"
                      value={fromDate}
                      onChange={(ev) => {
                        setFromDate(ev.target.value);
                        if (ev.target.value)
                          choosePeriod(period, ev.target.value);
                        else setPeriod("Date range");
                      }}
                    />
                  </label>
                  <label>
                    To{" "}
                    <input
                      className={input}
                      type="date"
                      value={toDate}
                      min={fromDate}
                      onChange={(ev) => {
                        setPeriod("Date range");
                        setToDate(ev.target.value);
                      }}
                    />
                  </label>
                  <select
                    className={input}
                    aria-label="Shop"
                    value={shopFilter}
                    onChange={(ev) => setShopFilter(ev.target.value)}
                  >
                    <option value="">All shops</option>
                    {shops
                      .filter((s) => hasShopAccess(s.name))
                      .map((s) => (
                        <option key={s.id}>{s.name}</option>
                      ))}
                  </select>
                  <select
                    className={input}
                    aria-label="Counter"
                    value={counterFilter}
                    onChange={(ev) => setCounterFilter(ev.target.value)}
                  >
                    <option value="">All counters</option>
                    {counterOptions.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    className={input + " flex-auto"}
                    placeholder="Search tally, shop or user"
                    value={search}
                    onChange={(ev) => setSearch(ev.target.value)}
                  />
                </div>
                <section aria-label="Received amounts by source"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(145px,1fr))]">
                  {sourceTotals.map(({ mode, reported, settled }) => (
                    <div key={mode} className={panel + " min-w-0 tabular-nums"}>
                      <h3 className="text-[11px] font-semibold text-gray-600 break-words">{label(mode)}</h3>
                      <strong className="block text-base text-[#2a5298] break-words">{fmt(reported)}</strong>
                      {tab !== store && (
                        <div className="text-[11px] text-gray-500">
                          Settled <span className="font-semibold text-emerald-700">{fmt(settled)}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </section>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    [
                      "Matched",
                      matched + " / " + lines.length,
                      "text-[#2a5298]",
                    ],
                    ["Store reported", fmt(sum("reported")), ""],
                    ["Verified", fmt(sum("verified")), "text-emerald-700"],
                    ["Pending", fmt(pending), "text-red-600"],
                    ["Excess", fmt(excess), "text-rose-700"],
                  ].map(([title, value, color]) => (
                    <div className={panel} key={title}>
                      {title}
                      <strong className={"block text-sm " + color}>
                        {value}
                      </strong>
                    </div>
                  ))}
                </div>
                <div className={panel}>
                  {tab === audit && (
                    <select
                      className={input + " mb-1"}
                      aria-label="Status"
                      value={status}
                      onChange={(ev) => {
                        setStatus(ev.target.value);
                        setOpen("");
                      }}
                    >
                      {[
                        "Open",
                        "Unverified",
                        "Pending",
                        "Excess",
                        "Matched",
                        "All",
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  )}
                  {tab === result ? <AuditResults label={label} names={columns} rows={visible} onReopen={canEdit ? reopenTally : undefined} /> : (
                  <div className="audit-grid overflow-x-auto" data-store={tab === store}>
                    <table style={{ "--audit-width": (columns.length + (tab === store ? 3 : 6)) * 94 + "px" } as React.CSSProperties} className="w-full table-fixed text-center tabular-nums [&_td]:p-1 [&_th]:p-1">
                      <thead className="bg-gray-100 text-gray-600">
                        <tr>
                          <th className="text-left">Date / Tally</th>
                          <th className="text-left">Shop / Counter</th>
                          {columns.map(m => (
                            <th key={m}>{label(m)}</th>
                          ))}
                          <th>Reported</th>
                          {tab !== store && (
                            <>
                              <th>Verified</th>
                              <th>Balance</th>
                              <th>Action</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {visible.map(({ g, lines }) => {
                          const id = g.tally_id;
                          const sg = g.audit.signoff;
                          const total = lines.reduce(
                            (s, l) => s + l.reported,
                            0,
                          );
                          const verified = lines.reduce(
                            (s, l) => s + l.verified,
                            0,
                          );
                          return (
                            <Fragment key={id}>
                              <tr className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="text-left">
                                  {g.date}
                                  <div className="text-gray-500 text-[11px]">
                                    {id}
                                  </div>
                                </td>
                                <td className="text-left">
                                  {g.shopNames.join(", ")}
                                  <div className="text-gray-500">
                                    {g.counters.join(", ")}
                                  </div>
                                </td>
                                {lines.map((l) => (
                                  <td key={l.mode} data-label={label(l.mode)}>
                                    {fmt(l.reported)}
                                    {tab !== store &&
                                      !!(l.reported || l.verified) && (
                                        <Balance line={l} />
                                      )}
                                  </td>
                                ))}
                                <td data-label="Reported" className="font-bold">
                                  {fmt(total)}
                                </td>
                                {tab !== store && (
                                  <>
                                    <td data-label="Verified">
                                      {fmt(verified)}
                                    </td>
                                    <td
                                      data-label="Balance"
                                      className={
                                        lines.every(l => l.status === "Matched")
                                          ? "text-emerald-700 font-semibold"
                                          : round(total - verified) > 0
                                          ? "text-red-600"
                                          : ""
                                      }
                                    >
                                      {fmt(round(total - verified))}
                                    </td>
                                    <td data-label="Action">
                                      <button
                                        className={primary}
                                        onClick={() =>
                                          setOpen(open === id ? "" : id)
                                        }
                                      >
                                        {open === id
                                          ? "Close"
                                          : sg || !canEdit
                                            ? "View"
                                            : "Check"}
                                      </button>
                                    </td>
                                  </>
                                )}
                              </tr>
                              {tab === audit && open === id && (
                                <tr>
                                  <td colSpan={6 + columns.length} className="text-left">
                                    {sg && (
                                      <p>
                                        Signed by {sg.name}. Reopen in Result
                                        and Sign-off to edit.
                                      </p>
                                    )}
                                    <Check
                                      columns={columns}
                                      label={label}
                                      g={g}
                                      editable={canEdit && !sg}
                                      banks={banks}
                                      onSave={(draft) => save(g, draft)}
                                    />
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  )}
                    {!visible.length && (
                      <p className="text-center text-gray-500 py-8">
                        No tallies match your filters.
                      </p>
                    )}
                </div>

              </>
            )}
          </>
        )}
      </fieldset>
    </div>
  );
}
