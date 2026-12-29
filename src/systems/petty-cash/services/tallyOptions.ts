export type Option = { name: string; denom: number | null };
export const sections = ["retail", "ws", "hd"] as const;
type Section = typeof sections[number];
export type Payment = Option & { section: Section; value: number };

export function makeOption(input: string, cash: boolean): Option {
  const name = input.trim().replace(/\s+/g, " ");
  if (cash) {
    const denom = Number(name);
    if (!Number.isInteger(denom) || denom < 1 || denom > 100000)
      throw Error("Enter a whole rupee denomination from 1 to 100000.");
    if ([1,10,20,50,100,200,500].includes(denom)) throw Error("That denomination already exists.");
    return { name: "₹" + denom, denom };
  }
  if (!/\p{L}/u.test(name) || name.length > 40) throw Error("Use a payment name with letters, up to 40 characters.");
  if (/^(cash|gpay|upi|card|phonepe|paytm|expense|general expense|card payments|gpay\/upi|gpay\/card)$/i.test(name))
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
  const options = new Map(catalog.map(o => [o.name, o]));
  const totals = new Map<string, number>();
  const amounts = records.map(payments => {
    const row = new Map<string, number>();
    for (const p of payments || []) {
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
