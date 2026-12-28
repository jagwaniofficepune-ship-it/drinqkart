import test from 'node:test';
import assert from 'node:assert/strict';
import { readChatPages } from '../src/store/readChatPages.js';

function query(rows, calls) {
  return first => ({
    range(start, end) {
      calls.push(start);
      return { data: rows.slice(start, end + 1), count: first ? rows.length : null };
    },
  });
}

test('active chat picks up older incoming history with the same newest message', async () => {
  const rows = Array.from({ length: 1002 }, (_, i) => ({ id: 1002 - i, from_me: true }));
  const current = [...rows].reverse();
  rows.splice(980, 0, { id: 'import', from_me: false });
  const calls = [];
  const loaded = await readChatPages(query(rows, calls), current);
  assert.deepEqual(calls, [0, 500, 1000]);
  assert.equal(loaded.at(-1).id, 1002);
  assert.equal(loaded[22].id, 'import');
  const refresh = [];
  assert.equal(await readChatPages(query(rows, refresh), loaded), loaded);
  assert.deepEqual(refresh, [0]);
});

test('conversation pages retain newest-first order and include older chats', async () => {
  const rows = Array.from({ length: 1100 }, (_, i) => ({ id: 1100 - i }));
  assert.deepEqual(await readChatPages(query(rows, [])), rows);
});

test('a denied query is reported rather than treated as an empty chat', async () => {
  await assert.rejects(readChatPages(() => ({ range: () => ({ error: new Error('denied') }) }), []), /denied/);
});
