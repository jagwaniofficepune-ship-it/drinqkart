import { useState, useEffect, useCallback, useMemo } from "react";
import { Fragment } from "react";
import { useAuth } from "../contexts/AuthContext";
import { bankAuditTabs as tabs, bankAuditPage } from "../../../utils/bankAuditAccess";
import { supabase } from "../supabase";

interface BankAuditRecord {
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
type Mode = (typeof modes)[number][0];
type Deposit = { mode: Mode; bank: string; date: string; amount: string };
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
function reconcile(g: GroupedTally, entries = deposits(g)) {
  return modes.map(([mode, total, amount, date, diff]) => {
    const payments = entries.filter((e) => e.mode === mode);
    const verified = round(
      payments.reduce((sum, e) => sum + Number(e.amount), 0),
    );
    const reported = round(g[total]),
      balance = round(reported - verified);
    const status = !balance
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
      verified,
      balance,
      status,
      payments,
    };
  });
}
function buildDepositsFromAudit(
  item: any,
  bankList: { id: string | number; bank_name: string }[],
): Deposit[] {
  const bankNameById = new Map(bankList.map((b) => [Number(b.id), b.bank_name]));
  const entries: Deposit[] = [];
  for (const [mode, , amountCol, dateCol] of modes) {
    const bankId = item[`${mode.toLowerCase()}_bank`];
    const bank = bankId != null ? bankNameById.get(Number(bankId)) || "" : "";
    const date = item[dateCol] || "";
    const amountNum = mode === "Card" ? 0 : Number(item[amountCol]) || 0;
    const amount = amountNum > 0 ? String(amountNum) : "";
    if (bank || date || amount) {
      entries.push({ mode, bank, date, amount });
    }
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
function payload(
  g: GroupedTally,
  draft: Draft,
  banks: { id: string | number; bank_name: string }[],
) {
  const lines = reconcile(g, draft.entries);
  const fields: Record<string, number | string | null> = {};
  for (const l of lines) {
    const bankName = l.payments.map((e) => e.bank).find(Boolean) || "";
    const bankId = bankName
      ? banks.find((b) => b.bank_name === bankName)?.id ?? null
      : null;
    fields[`${l.mode.toLowerCase()}_bank`] = bankId;
    if (l.mode === "Card") continue;
    fields[l.amount] = l.verified;
    fields[l.date] =
      l.payments
        .map((e) => e.date)
        .sort()
        .pop() || null;
    fields[l.diff] = l.balance;
  }
  return {
    ...fields,
    tally_id: g.tally_id,
    narration: draft.narration || null,
    total_diff: round(
      lines
        .filter((l) => l.mode !== "Card")
        .reduce((sum, l) => sum + l.balance, 0),
    ),
    updated_at: new Date().toISOString(),
  };
}
const blank = (mode: Mode): Deposit => ({
  mode,
  bank: "",
  date: "",
  amount: "",
});
function startDraft(g: GroupedTally) {
  const entries = deposits(g);
  return {
    entries: [
      ...entries,
      ...modes
        .filter(([m]) => !entries.some((e) => e.mode === m))
        .map(([m]) => blank(m)),
    ],
    narration: g.audit.narration || "",
  };
}
function Balance({ value }: { value: number }) {
  if (value > 0)
    return (
      <span
        className="block font-semibold text-red-600"
        aria-label={"Unverified " + fmt(value)}
      >
        {fmt(value)}
      </span>
    );
  if (value < 0)
    return <span className="block text-amber-700">Excess {fmt(-value)}</span>;
  return <span className="block text-emerald-700">Matched</span>;
}
function Check({
  g,
  banks,
  onSave,
  editable,
}: {
  g: GroupedTally;
  banks: string[];
  onSave: (d: Draft) => void;
  editable: boolean;
}) {
  const [draft, setDraft] = useState(() => startDraft(g));
  const { entries, narration } = draft;
  function update(i: number, patch: Partial<Deposit>) {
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
        onSave({
          narration: narration.trim(),
          entries: entries.filter((e) => e.amount),
        });
      }}
    >
      <div className="audit-cards grid gap-1.5">
        {reconcile(g, entries).map((l) => (
          <section key={l.mode} className={panel}>
            <div className="flex justify-between font-bold gap-1">
              <span>{l.mode}</span>
              <span>{fmt(l.reported)}</span>
            </div>
            <div className="flex justify-between text-[11px] mb-1 gap-1">
              <span className="text-gray-600">Verified {fmt(l.verified)}</span>
              <Balance value={l.balance} />
            </div>
            {entries.map((e, i) => {
              if (e.mode !== l.mode) return null;
              const required = !!(e.bank || e.date || e.amount);
              return (
                <fieldset
                  key={i}
                  disabled={!editable}
                  className="min-w-0 grid gap-1 mb-1 text-[11px] [&_label]:min-w-0 [&_input]:block [&_select]:block"
                >
                  <label>
                    Bank
                    <select
                      className={input + " w-full"}
                      required={required && banks.length > 0}
                      value={e.bank}
                      onChange={(ev) => update(i, { bank: ev.target.value })}
                    >
                      <option value="">Select bank</option>
                      {Array.from(
                        new Set([...banks, ...(e.bank ? [e.bank] : [])]),
                      ).map((b) => (
                        <option key={b}>{b}</option>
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
                    Amount
                    <input
                      className={input + " w-full"}
                      type="number"
                      min="0.01"
                      step="0.01"
                      required={required}
                      value={e.amount}
                      onChange={(ev) => update(i, { amount: ev.target.value })}
                    />
                  </label>
                  {editable && (
                    <div className="flex flex-wrap gap-1 items-end [&_button]:text-[11px] [&_button]:px-1.5">
                      {l.balance > 0 && (
                        <button
                          type="button"
                          className={secondary}
                          onClick={() =>
                            update(i, {
                              amount: String(
                                round(Number(e.amount) + l.balance),
                              ),
                            })
                          }
                        >
                          Use balance
                        </button>
                      )}
                      <button
                        type="button"
                        className={secondary}
                        onClick={() =>
                          l.payments.length === 1
                            ? update(i, blank(e.mode))
                            : setDraft({
                                ...draft,
                                entries: entries.filter((_, j) => j !== i),
                              })
                        }
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </fieldset>
              );
            })}
          </section>
        ))}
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

// Fetch every page so an audit outside the first API page never appears unsigned.
async function readAll(table: string, order: string) {
  const rows = [];
  for (;;) {
    const query = supabase
      .from(table)
      .select("*")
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
      const [talliesData, auditData, master] = await Promise.all([
        readAll("petty_cash_tallies", "date"),
        readAll("petty_cash_bank_audit", "tally_id"),
        supabase
          .from("petty_cash_bank_master")
          .select("id,bank_name")
          .order("bank_name"),
      ]);
      const bankList = (master.data || []).filter((b) => b.bank_name?.trim());
      setBanks(bankList);
      if (master.error) showToast(master.error.message, "error");
      const auditMap: Record<string, BankAuditRecord> = {};
      if (auditData) {
        auditData.forEach((item: any) => {
          const tIdStr = (item.tally_id || "").toString();
          auditMap[tIdStr] = {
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
            count: 0,
          };
        }

        const group = tallyGroupsMap[key];
        if (t.counter) group.counters.add(t.counter);
        if (t.shop_name) group.shops.add(t.shop_name);
        if (t.name) group.users.add(t.name);

        group.totalCash += getRowTotalCash(t);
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
      setGroupedTallies([]);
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
  const [status, setStatus] = useState("Open");
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState(false);
  const [bank, setBank] = useState("");
  const [editingBankId, setEditingBankId] = useState<string | number | null>(null);
  const [editingBankName, setEditingBankName] = useState("");
  const [remarks, setRemarks] = useState("");
  const [period, setPeriod] = useState("Date range");
  const [store, audit, result, master] = tabs;
  const canEdit = isModifyAllowed && !loading && !busy;
  const rows = filtered.map((g) => ({ g, lines: reconcile(g) }));
  const lines = rows
    .flatMap((r) => r.lines)
    .filter((l) => l.reported || l.verified);
  const sum = (field: "reported" | "verified" | "balance") =>
    lines.reduce((s, l) => s + l[field], 0);
  const pending = lines.reduce((s, l) => s + Math.max(l.balance, 0), 0);
  const matched = lines.filter((l) => !l.balance).length;
  const visible = rows.filter(
    ({ g, lines }) =>
      tab !== audit ||
      g.tally_id === open ||
      status === "All" ||
      lines.some(
        (l) =>
          (l.reported || l.verified) &&
          (status === "Open" ? l.balance : l.status === status),
      ),
  );
  const unsigned = rows.filter((r) => !r.g.audit.signoff);
  const signed = rows.filter((r) => r.g.audit.signoff);
  const unresolved = unsigned.some((r) => r.lines.some((l) => l.balance));
  const totals = new Map<string, number>();
  for (const l of lines)
    for (const e of l.payments) {
      const key = (e.bank || "Unassigned") + " · " + l.mode;
      totals.set(key, (totals.get(key) || 0) + Number(e.amount));
    }
  async function commit(
    work: () => PromiseLike<{ error: any }>,
    message: string,
  ) {
    if (!canEdit) return;
    setBusy(true);
    try {
      const { error } = await work();
      if (error) throw error;
      setOpen("");
      setRemarks("");
      setBank("");
      showToast(message);
      await fetchRows();
    } catch (err: any) {
      showToast(err.message || "Unable to save", "error");
    } finally {
      setBusy(false);
    }
  }
  function save(g: GroupedTally, draft: Draft) {
    return commit(async () => {
      const record = payload(g, draft, banks);
      const { error } = await supabase
        .from("petty_cash_bank_audit")
        .upsert(record, { onConflict: "tally_id" });
      return { error };
    }, "Audit saved");
  }
  function sign(reopen: boolean) {
    const targets = reopen ? signed : unsigned;
    if (!targets.length || !user || (!reopen && unresolved && !remarks.trim()))
      return;
    if (
      !window.confirm(
        (reopen ? "Reopen " : "Sign off ") +
          targets.length +
          " filtered tallies?",
      )
    )
      return;
    const on = new Date().toISOString();
    commit(
      async () => {
        for (const { g, lines } of targets) {
          const signoff = reopen
            ? null
            : {
                name: user.name || user.username,
                on,
                remarks: remarks.trim(),
                reported: lines.map((l) => l.reported),
              };
          localStorage.setItem(
            detailKey(g.tally_id),
            JSON.stringify({
              updated_at: g.audit.updated_at,
              deposits: deposits(g),
              signoff,
            }),
          );
        }
        return { error: null };
      },
      reopen ? "Tallies reopened" : "Sign-off saved in this browser",
    );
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
              <div className={panel + " max-w-2xl"}>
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
                {banks.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 border-t border-gray-100 py-3"
                  >
                    {editingBankId === b.id ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          className={input + " flex-1"}
                          value={editingBankName}
                          onChange={(ev) => setEditingBankName(ev.target.value)}
                          aria-label="Edit bank name"
                        />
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
                      <>
                        <span className="font-medium text-gray-800">{b.bank_name}</span>
                        {canEdit && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="rounded-lg border border-gray-200 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                              onClick={() => {
                                setEditingBankId(b.id);
                                setEditingBankName(b.bank_name);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                              onClick={() => {
                                if (!window.confirm(`Delete bank "${b.bank_name}"?`)) return;
                                commit(
                                  () =>
                                    supabase
                                      .from("petty_cash_bank_master")
                                      .delete()
                                      .eq("id", b.id),
                                  "Bank deleted",
                                );
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div
                  className={panel + " flex flex-wrap items-end gap-2"}
                  onChange={() => {
                    setOpen("");
                    setRemarks("");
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
                    ["Excess", fmt(pending - sum("balance")), "text-rose-700"],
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
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-bold">
                      {tab} · {visible.length} tallies
                    </h3>
                    {tab === audit && (
                      <select
                        className={input}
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
                  </div>
                  <div className="audit-grid" data-store={tab === store}>
                    <table className="w-full table-fixed text-right tabular-nums [&_td]:p-1 [&_th]:p-1">
                      <thead className="bg-gray-100 text-gray-600">
                        <tr>
                          <th className="text-left">Date / Tally</th>
                          <th className="text-left">Shop / Counter</th>
                          {modes.map(([m]) => (
                            <th key={m}>{m}</th>
                          ))}
                          <th>Reported</th>
                          {tab !== store && (
                            <>
                              <th>Verified</th>
                              <th>Balance</th>
                              <th>{tab === audit ? "Action" : "Sign-off"}</th>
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
                                  <td key={l.mode} data-label={l.mode}>
                                    {fmt(l.reported)}
                                    {tab !== store &&
                                      !!(l.reported || l.verified) && (
                                        <Balance value={l.balance} />
                                      )}
                                    {tab === result &&
                                      l.payments.map((e, i) => (
                                        <div key={i} className="text-gray-500">
                                          {e.bank || "Unassigned"} · {e.date} ·{" "}
                                          {fmt(+e.amount)}
                                        </div>
                                      ))}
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
                                        round(total - verified) > 0
                                          ? "text-red-600"
                                          : ""
                                      }
                                    >
                                      {fmt(round(total - verified))}
                                    </td>
                                    <td
                                      data-label={
                                        tab === audit ? "Action" : "Sign-off"
                                      }
                                    >
                                      {tab === audit ? (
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
                                      ) : sg ? (
                                        <div className="text-emerald-700 whitespace-normal">
                                          {sg.name} ·{" "}
                                          {new Date(sg.on).toLocaleDateString(
                                            "en-IN",
                                          )}
                                          <div>{sg.remarks}</div>
                                          {lines.some(
                                            (l, i) =>
                                              l.reported !== sg.reported[i],
                                          ) && (
                                            <strong className="text-rose-700">
                                              Store totals changed since
                                              sign-off
                                            </strong>
                                          )}
                                        </div>
                                      ) : (
                                        "Unsigned"
                                      )}
                                    </td>
                                  </>
                                )}
                              </tr>
                              {tab === audit && open === id && (
                                <tr>
                                  <td colSpan={11} className="text-left">
                                    {sg && (
                                      <p>
                                        Signed by {sg.name}. Reopen in Result
                                        and Sign-off to edit.
                                      </p>
                                    )}
                                    <Check
                                      g={g}
                                      editable={canEdit && !sg}
                                      banks={banks.map((b) => b.bank_name)}
                                      onSave={(draft) => save(g, draft)}
                                    />
                                  </td>
                                </tr>
                              )}
                              {tab === result && g.audit.narration && (
                                <tr>
                                  <td
                                    colSpan={11}
                                    className="text-left whitespace-normal bg-gray-50"
                                  >
                                    Narration · {g.audit.narration}
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                    {!visible.length && (
                      <p className="text-center text-gray-500 py-8">
                        No tallies match your filters.
                      </p>
                    )}
                  </div>
                </div>
                {tab === result && (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className={panel}>
                      <h3 className="text-base font-bold mb-2">
                        Deposits by bank and mode
                      </h3>
                      {!totals.size && "No deposits recorded."}
                      {Array.from(totals).map(([key, value]) => (
                        <div
                          className="flex justify-between py-2 border-t border-gray-100"
                          key={key}
                        >
                          {key}
                          <b>{fmt(value)}</b>
                        </div>
                      ))}
                    </div>
                    <div className={panel + " space-y-3"}>
                      <h3 className="text-base font-bold">
                        Sign-off · {signed.length} of {rows.length} tallies
                        signed
                      </h3>
                      {isModifyAllowed && (
                        <>
                          <p>Auditor · {user?.name || user?.username}</p>
                          {!!unsigned.length && (
                            <textarea
                              className={input + " w-full"}
                              placeholder={
                                unresolved
                                  ? "Remarks required for open items"
                                  : "Remarks"
                              }
                              value={remarks}
                              onChange={(ev) => setRemarks(ev.target.value)}
                            />
                          )}
                          <div className="flex flex-wrap gap-2">
                            {!!unsigned.length && (
                              <button
                                className={primary}
                                disabled={
                                  !canEdit || (unresolved && !remarks.trim())
                                }
                                onClick={() => sign(false)}
                              >
                                Sign off {unsigned.length} filtered tallies
                              </button>
                            )}
                            {!!signed.length && (
                              <button
                                className={secondary}
                                disabled={!canEdit}
                                onClick={() => sign(true)}
                              >
                                Reopen {signed.length} filtered tallies
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </fieldset>
    </div>
  );
}
