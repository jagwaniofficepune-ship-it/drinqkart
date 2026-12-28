import test from 'node:test';
import assert from 'node:assert/strict';
import { incomingHistory } from '../src/store/incomingHistory.js';

test('history counts only incoming replies, includes empty dates and groups by India time', async () => {
  const rows = [
    { id: 1, timestamp: '2026-12-27T18:30:00Z', from_me: false },
    { id: 2, timestamp: '2026-12-27T18:29:59Z', from_me: false },
    { id: 3, timestamp: '2026-12-26T10:00:00Z', from_me: true },
    { id: 4, timestamp: '2026-12-13T18:30:00Z', from_me: false },
    { id: 5, timestamp: '2026-12-13T18:29:59Z', from_me: false },
  ];
  const db = { from() {
    let data = rows;
    return {
      select(cols) { assert.equal(cols.includes('content'), false); return this; },
      eq(k,v) { data = data.filter(m => m[k] === v); return this; },
      gte(k,v) { data = data.filter(m => Date.parse(m[k]) >= Date.parse(v)); return this; },
      lte(k,v) { data = data.filter(m => Date.parse(m[k]) <= Date.parse(v)); return this; },
      order() { return this; },
      range() { return {data, count:data.length}; },
    };
  }};
  const days = await incomingHistory(db, Date.parse('2026-12-28T12:00:00Z'));
  assert.equal(days.length, 15);
  assert.equal(days[0].date, '2026-12-28');
  assert.equal(days[0].replies[0].id, 1);
  assert.equal(days[1].replies[0].id, 2);
  assert.equal(days[2].replies.length, 0);
  assert.equal(days[14].date, '2026-12-14');
  assert.deepEqual(days[14].replies.map(r=>r.id), [4]);
});
