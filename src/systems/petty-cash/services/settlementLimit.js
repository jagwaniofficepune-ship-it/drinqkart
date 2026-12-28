// Work in paise. Reserving 1/40 rounded up leaves at least 2.5% untouched.
export function settlementLimit(mode, reported, otherDeposits = 0) {
  const total = Math.max(0, Math.round(reported * 100));
  const reserve = mode === 'Cash' ? 0 : Math.ceil(total / 40);
  return Math.max(0, total - reserve - Math.round(otherDeposits * 100)) / 100;
}

export function initialSettlement(mode, reported) {
  const limit = settlementLimit(mode, reported);
  return limit > 0 ? String(limit) : '';
}

// A fully settled historical payment stays matched. A blank entry never
// qualifies just because its maximum rounded down to zero.
export function settlementMatched(mode, reported, settled) {
  return settled === reported ||
    (settled > 0 && settled === settlementLimit(mode, reported));
}

export function verifiedAmount(mode, reported, settled) {
  return settlementMatched(mode, reported, settled) ? reported : settled;
}
