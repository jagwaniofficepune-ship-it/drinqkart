import test from 'node:test';
import assert from 'node:assert/strict';
import { checkChatSync, summarizeChatSync } from '../src/store/checkChatSync.js';

function mock(rows, error) {
  return { from(table) {
    assert.equal(table, 'whatsapp_messages');
    let filtered = rows;
    return {
      select(fields) { assert.equal(fields.includes('content'), false); return this; },
      eq(key, value) { filtered = filtered.filter(m => m[key] === value); return this; },
      order() { return this; },
      limit(n) { return { data: filtered.slice(0, n), count: filtered.length, error }; },
    };
  }};
}
test('distinguishes missing sidebar links from missing messages in a selected conversation', async () => {
  const rows = [
    { id: 1, conversation_id: 'x', from_me: false },
    { id: 2, conversation_id: 'y', from_me: true },
    { id: 3, conversation_id: 'y', from_me: false },
  ];
  const report = await checkChatSync(mock(rows), 'y');
  assert.equal(report.count, 2);
  assert.equal(report.selectedCount, 1);
  assert.deepEqual(summarizeChatSync(report, [{id:'y'}], 'y', rows), {linked:false,loaded:1,latestLoaded:true});
  assert.deepEqual(summarizeChatSync(report, [{id:'x'}], 'y', []), {linked:true,loaded:0,latestLoaded:false});
  assert.equal(summarizeChatSync(report, [], 'x', rows).loaded, null);
});
test('empty incoming results differ from an explicit permission error', async () => {
  assert.equal((await checkChatSync(mock([]), null)).latest, null);
  await assert.rejects(checkChatSync(mock([], new Error('denied')), null), /denied/);
});
