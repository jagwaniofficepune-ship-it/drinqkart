// A stored blank/zero Late field clears stale Late flags. Raw punch feeds
// without a Late column can still calculate minutes from the shift.
export function effectiveLate(record, calculated) {
  const stored = record?.late_minute !== undefined ? record.late_minute : record?.late_minutes;
  if (stored !== undefined && !(Number(stored) > 0)) return 0;
  const minutes = Number(calculated ?? stored);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
}

export function workedStatus(status, minutes) {
  if (status && !/^(present|late|p|l)$/i.test(status.trim())) return status;
  return minutes > 0 ? 'Late' : 'Present';
}

function clockMinutes(value) {
  const text = String(value || '').trim();
  if (/T.*(Z|[+-]\d\d:?\d\d)$/i.test(text)) {
    const date = new Date(Date.parse(text) + 330 * 60000);
    return date.getUTCHours() * 60 + date.getUTCMinutes();
  }
  const match = text.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
  if (!match) return null;
  const [, h, m, period] = match;
  const hour = period ? Number(h) % 12 + (period.toUpperCase() === 'PM' ? 12 : 0) : Number(h);
  return hour * 60 + Number(m);
}

// Only raw clock times get grace. Saved minutes are already net.
export function minutesAfterGrace(arrival, start) {
  const scheduled = clockMinutes(start) ?? 600;
  return Math.max(0, arrival - scheduled - 10);
}

export function shiftLate(record, punch, start) {
  const arrival = clockMinutes(punch);
  return effectiveLate(record, arrival === null ? null : minutesAfterGrace(arrival, start));
}
