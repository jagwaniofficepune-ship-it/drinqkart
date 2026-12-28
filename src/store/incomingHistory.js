import { readChatPages } from './readChatPages.js';

const dayMs = 86400000;
const istOffset = 330 * 60000;
export const chatDay = timestamp => {
  const time = Date.parse(timestamp);
  return Number.isFinite(time) ? new Date(time + istOffset).toISOString().slice(0, 10) : '';
};

export async function incomingHistory(db, now = Date.now()) {
  const firstDay = chatDay(new Date(now - 14 * dayMs).toISOString());
  const since = new Date(firstDay + 'T00:00:00+05:30').toISOString();
  const rows = await readChatPages(first => db.from('whatsapp_messages')
    .select('id,conversation_id,timestamp', first ? { count: 'exact' } : {})
    .eq('from_me', false).gte('timestamp', since).lte('timestamp', new Date(now).toISOString())
    .order('timestamp', { ascending: false }).order('id', { ascending: false }));
  const days = new Map();
  for (let i = 0; i < 15; i++) {
    const date = chatDay(new Date(now - i * dayMs).toISOString());
    days.set(date, { date, replies: [] });
  }
  for (const row of rows) days.get(chatDay(row.timestamp))?.replies.push(row);
  return [...days.values()];
}
