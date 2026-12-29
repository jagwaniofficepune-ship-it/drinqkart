export type Option = { name: string; denom: number | null; source_key?: string | null; is_deleted?: boolean; prior_names?: string[] };
export const sections = ["retail", "ws", "hd"] as const;
type Section = typeof sections[number];
export type Payment = Option & { section: Section; value: number };

// These are storage mappings for existing records. A changed cash value must
// never be multiplied by the face value of the old database column.
const cashFields = [500, 200, 100, 50, 20, 10, 1];
const paymentFields = new Map([["GPay", "Gpay"], ["Card", "Card"], ["PhonePe", "PhonePe"], ["Paytm", "Paytm"], ["Expense", "expense"]]);
const original: Option[] = [
  ...cashFields.map(denom => ({ name: "₹" + denom, denom, source_key: "cash:" + denom })),
  ...Array.from(paymentFields.keys(), source_key => ({
    name: source_key === "Expense" ? "General Expense" : source_key, source_key, denom: null,
  })),
];

export function sourceLabel(catalog: Option[] | null, mode: string) {
  return catalog?.find(o => o.source_key === mode)?.name ?? mode;
}

export function sourceVisible(catalog: Option[] | null, mode: string) {
  if (mode === "Cash" || !catalog) return true;
  const option = catalog.find(o => (o.source_key ?? o.name) === mode);
  if (option) return !option.is_deleted;
  return !catalog.some(o => o.is_deleted !== undefined);
}

export function usesFixedField(option: Option) {
  return option.denom != null ? cashFields.includes(option.denom) : !!option.source_key;
}

export function entryKey(section: Section, option: Option) {
  if (!usesFixedField(option)) return field(section, option);
  if (option.denom) return section + option.denom;
  if (option.source_key === "Expense") return "expense";
  if (option.source_key === "GPay" && section === "ws") return "wsGpayCard";
  return section + paymentFields.get(option.source_key!);
}

export function entryOptions(section: Section, catalog: Option[], saved: Payment[]) {
  const active = catalog.some(o => o.source_key) ? catalog : [...original, ...catalog];
  const choices = new Map<string, {key: string; label: string; isCash: boolean; denom: number | null; active: boolean}>();
  function add(o: Option, current: boolean) {
    if (o.source_key === "Expense" && section !== "retail") return;
    const key = entryKey(section, o);
    if (!choices.has(key)) choices.set(key, {
      key, label: o.name, isCash: !!o.denom, denom: o.denom, active: current,
    });
  }
  active.filter(o => !o.is_deleted).sort((a,b) => (b.denom || 0) - (a.denom || 0)).forEach(o => add(o, true));
  // Keep old amounts editable without offering retired options for new entries.
  original.forEach(o => add(o, false));
  saved.forEach(o => add(o, false));
  return [...choices.values()];
}

export function makeOption(input: string, cash: boolean, current?: Option): Option {
  const name = input.trim().replace(/\s+/g, " ");
  if (cash) {
    const denom = Number(name);
    if (!Number.isInteger(denom) || denom < 1 || denom > 100000)
      throw Error("Enter a whole rupee denomination from 1 to 100000.");
    return { name: "₹" + denom, denom };
  }
  if (!/\p{L}/u.test(name) || name.length > 40) throw Error("Use a payment name with letters, up to 40 characters.");
  if (/^(cash|gpay|card|phonepe|paytm|expense|general expense)$/i.test(name) &&
      current?.source_key?.toLowerCase() !== name.toLowerCase() &&
      !(current?.source_key === "Expense" && name.toLowerCase() === "general expense"))
    throw Error("That payment method already exists.");
  return { name, denom: null };
}

export const field = (section: Section, option: Option) => section + ":" + option.name;

export function collectPayments(options: Option[], form: Record<string, unknown>): Payment[] {
  return sections.flatMap(section => options.flatMap(({ name, denom }) => {
    const raw = form[field(section, { name, denom })];
    if (!raw) return [];
    return [{ section, name, denom, value: Number(raw) }];
  }));
}

export function validatePayments(payments: Payment[]) {
  for (const { name, denom, value } of payments) {
    if (!Number.isFinite(value) || value <= 0 || (denom ? !Number.isSafeInteger(value * denom) || !Number.isInteger(value)
      : Math.abs(value * 100 - Math.round(value * 100)) > 1e-6))
      throw Error(name + (denom ? " needs a positive whole count." : " needs a positive amount with up to two decimals."));
  }
}

export function paymentTotal(payments: Payment[] = [], section?: Section) {
  return payments.reduce((sum, p) => {
    if (section ? p.section !== section : !p.denom) return sum;
    return sum + Math.round(p.value * (p.denom || 1) * 100);
  }, 0) / 100;
}

export function addDigital(totals: Map<string, number>, payments: Payment[] = []) {
  for (const p of payments) {
    if (!p.denom) totals.set(p.name, Math.round(((totals.get(p.name) || 0) + p.value) * 100) / 100);
  }
}

// Retain historical payment names even after a master option changes.
export function counterSources(catalog: Option[], records: Payment[][]) {
  const options = new Map(catalog.filter(o => !o.is_deleted && !usesFixedField(o)).map(o => [o.name, o]));
  const managed = catalog.some(o => o.is_deleted !== undefined);
  const totals = new Map<string, number>();
  const amounts = records.map(payments => {
    const row = new Map<string, number>();
    for (const p of payments || []) {
      if (managed && !options.has(p.name)) continue;
      options.set(p.name, p);
      const paise = Math.round(p.value * (p.denom ?? 1) * 100);
      row.set(p.name, (row.get(p.name) || 0) + paise);
      totals.set(p.name, (totals.get(p.name) || 0) + paise);
    }
    return row;
  });
  return Array.from(options.values(), ({ name, denom }) => ({
    name, denom,
    total: (totals.get(name) || 0) / 100,
    amount: (index: number) => (amounts[index].get(name) || 0) / 100,
  }));
}
