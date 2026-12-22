import { getPunchHourIST } from './punchFilter.js';

export function dailyOutCutoff(date) {
  return Date.parse(`${date}T23:30:00+05:30`);
}

// Use the same clock times in Daily Attendance and the employee overview.
export function dailyClockTimes(record, date, now = Date.now()) {
  const { first, last, punches } = resolveDailyPunches(record);
  const clamp = time => time >= '23:30' ? '23:00' : time;
  const inTime = first ? clamp(first) : null;
  const needsCutoff = !last || last === inTime || punches.length % 2 === 1;
  const finalized = Boolean(first && needsCutoff && now >= dailyOutCutoff(date));
  const outTime = needsCutoff && !finalized ? null : clamp(last ?? inTime);
  return { punches, inTime, outTime, finalized };
}

function validTimes(values) {
  const times = [];
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const match = value.trim().match(/^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*(AM|PM)?$/i);
    if (!match || (match[3] && (+match[1] < 1 || +match[1] > 12))) continue;
    const hour = getPunchHourIST(value);
    if (hour === null || hour < 6 || hour >= 24) continue;
    times.push(String(hour).padStart(2, '0') + ':' + match[2]);
  }
  return times.sort();
}

function numberedTimes(fields) {
  return validTimes(Object.entries(fields ?? {})
    .filter(([key]) => /^\d+$/.test(key))
    .map(([, value]) => value));
}

export function resolveDailyPunches(record, draftManual) {
  const fields = record?.manual_punches ?? {};
  const manual = numberedTimes(draftManual ?? fields.manual ?? fields);
  const apiFields = numberedTimes(fields.api);
  const log = validTimes(typeof record?.punch_log === 'string' ? record.punch_log.split(/\||->/) : []);
  // The sync stores only the first five API entries in numbered fields.
  // Both representations describe the same device events.
  const api = log.length > apiFields.length ? log : apiFields;
  const first = manual[0] ?? api[0];
  // Only the first pair shares a slot. Matching later times still count twice.
  const laterManual = manual.slice(1);
  const laterApi = api.slice(1);
  const last = laterManual.pop() ?? laterApi.pop();
  const punches = first ? [first, ...[...laterManual, ...laterApi].sort()] : [];
  if (last) punches.push(last);
  return { manual, api, punches, first, last };
}
