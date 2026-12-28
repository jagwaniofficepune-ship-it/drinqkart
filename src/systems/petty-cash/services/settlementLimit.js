export function settlementRange(mode, reported, otherDeposits = 0) {
  const total = Math.max(0, Math.round(reported * 100));
  const other = Math.round(otherDeposits * 100);
  // Round the allowed margin down to whole paise so it never exceeds 2.5%.
  const margin = mode === 'Cash' ? 0 : Math.floor(total / 40);
  return {
    min: Math.max(0, total - margin - other) / 100,
    max: Math.max(0, total - other) / 100,
  };
}

export function initialSettlement(mode, reported) {
  const { min } = settlementRange(mode, reported);
  return min > 0 ? String(min) : '';
}

export function settlementMatched(mode, reported, settled) {
  const { min, max } = settlementRange(mode, reported);
  return settled >= min && settled <= max;
}

export function verifiedAmount(mode, reported, settled) {
  return settlementMatched(mode, reported, settled) ? reported : settled;
}
