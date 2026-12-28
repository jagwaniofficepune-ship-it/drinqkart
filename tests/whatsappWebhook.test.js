import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { createRequire } from 'node:module';

const loadHandler = name => ts.transpileModule(readFileSync(`supabase/functions/${name}/index.ts`, 'utf8'), { compilerOptions: {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true,
} }).outputText;
const secret = 'a'.repeat(48);
const queue = 'b'.repeat(48);
const event = {
  type: 'message', product_id: 'test', phone_id: 123, timestamp: 1735000000,
  conversation: '919999999999@c.us', user: { name: 'Test' },
  message: { type: 'text', id: 'msg1', text: 'Hello', fromMe: false },
};

function setup(duplicate = false, sandbox = false) {
  const name = sandbox ? 'maytapi-incoming-test' : 'mayteapi-whatsapp-message-logs';
  const code = loadHandler(name);
  const env = { MAYTAPI_PRODUCT_ID: 'test', MAYTAPI_PHONE_ID: '123', MAYTAPI_WEBHOOK_SECRET: secret,
    WHATSAPP_QUEUE_SECRET: queue, SUPABASE_DB_URL: 'fake',
    WHATSAPP_API_URL: 'https://example.invalid/send', WHATSAPP_API_TOKEN: 'test' };
  const queries = [];
  if (sandbox) {
    delete env.WHATSAPP_API_TOKEN;
    delete env.MAYTAPI_WEBHOOK_SECRET;
  }
  const sends = [], updates = [];
  let run;
  const sql = async (strings, ...values) => {
    queries.push({ strings, values });
    return duplicate ? [] : [{ id: 'msg1' }];
  };
  const modules = name => {
    if (name.startsWith('npm:postgres')) return () => ({ begin: fn => fn(sql) });
    if (name.startsWith('https://esm.sh/')) return { createClient: () => ({
      from(table) {
        return {
          select() { return this; }, eq() { return this; },
          maybeSingle() { return { data: { HR_SYSTEM_employee_data: { phone: '9999999999' } } }; },
          update(values) { updates.push({ table, values }); return this; },
        };
      },
    }) };
    return createRequire(import.meta.url)(name);
  };
  const deno = { env: { get: key => env[key] }, serve: handler => { run = handler; } };
  new Function('exports', 'Deno', 'require', 'fetch', code)({}, deno, modules, async (_, options) => {
    sends.push(JSON.parse(options.body));
    return Response.json({ success: true });
  });
  const post = (body, path = sandbox ? '' : '/incoming/' + secret, headers = {}) =>
    run(new Request('https://example.invalid/' + name + path,
      { method: 'POST', headers, body: JSON.stringify(body) }));
  return { post, queries, sends, updates, env };
}

test('isolated receiver validates without writes by default and has no HR route', async () => {
  const { post, queries, sends, env } = setup(false, true);
  assert.equal((await post(event, '/')).status, 200);
  assert.deepEqual(await (await post(event)).json(), { success: true, dryRun: true, stored: false, type: 'text' });
  assert.equal(queries.length, 0);
  env.MAYTAPI_TEST_WRITE = 'true';
  assert.equal((await (await post(event)).json()).duplicate, false);
  assert.equal(queries.length, 4);
  assert.equal(sends.length, 0);
});

test('wrapped Maytapi setup probes pass validation but only live events write to chats', async () => {
  const { post, env, queries } = setup(false, true);
  env.MAYTAPI_TEST_WRITE = 'true';
  const result = await post({ body: event });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { success: true, probe: true, stored: false });
  assert.equal((await post({ body: { ...event, phone_id: 456 } })).status, 403);
  assert.equal((await post({ body: {} })).status, 400);
  const { phone_id, product_id, ...rest } = event;
  const alternative = { ...rest, phoneId: phone_id, productId: product_id };
  assert.equal((await post({ body: alternative })).status, 200);
  assert.equal(queries.length, 0);
  assert.equal((await post(alternative)).status, 200);
  assert.equal(queries.length, 4);
});

test('test receiver uses existing Maytapi settings and accepts the HR configuration as fallback', async () => {
  const { post, env, queries } = setup(false, true);
  assert.equal((await (await post(event)).json()).dryRun, true);
  delete env.MAYTAPI_PRODUCT_ID;
  delete env.MAYTAPI_PHONE_ID;
  env.WHATSAPP_API_URL = 'https://api.maytapi.com/api/test/123/sendMessage';
  assert.equal((await (await post(event)).json()).dryRun, true);
  assert.equal((await post({ ...event, phone_id: 456 })).status, 403);
  delete env.WHATSAPP_API_URL;
  assert.equal((await post(event)).status, 503);
  assert.equal(queries.length, 0);
});

test('direct receiver rejects unrelated accounts and malformed events before writing', async () => {
  const { post, env, queries } = setup(false, true);
  env.MAYTAPI_TEST_WRITE = 'true';
  assert.equal((await post({ ...event, product_id: 'other' })).status, 403);
  assert.equal((await post({ ...event, phone_id: [123] })).status, 403);
  assert.equal((await post({ ...event, message: {} })).status, 400);
  assert.equal((await post({ record: { employee_id: 'EMP' } })).status, 400);
  assert.equal((await (await post({ ...event, type: 'ack' })).json()).skipped, true);
  assert.equal(queries.length, 0);
});

test('Maytapi text creates parents and stores the incoming message and timestamp', async () => {
  const { post, queries } = setup();
  assert.deepEqual(await (await post(event)).json(), { success: true, duplicate: false });
  assert.equal(queries.length, 4);
  assert.deepEqual(queries[2].values, ['msg1', event.conversation, event.conversation,
    'text', 'Hello', null, new Date(event.timestamp * 1000).toISOString()]);
  assert.match(queries[2].strings.join('?'), /false/);
});

test('duplicate media skips the unread update', async () => {
  const { post, queries } = setup(true);
  const message = { ...event.message, type: 'image', url: 'https://example.invalid/item.jpg', caption: 'Photo' };
  assert.equal((await (await post({ ...event, message })).json()).duplicate, true);
  assert.equal(queries.length, 3);
  assert.deepEqual(queries[2].values.slice(3, 6), ['media', 'Photo', message.url]);
});

test('reject invalid credentials, wrong accounts and malformed messages without writing', async () => {
  const { post, queries } = setup();
  assert.equal((await post(event, '/incoming/no')).status, 401);
  assert.equal((await post({ ...event, product_id: 'other' })).status, 403);
  assert.equal((await post({ ...event, phone_id: 321 })).status, 403);
  assert.equal((await post({ ...event, message: {} })).status, 400);
  for (const body of [{ ...event, type: 'ack' }, { ...event, conversation: '123@g.us' },
    { ...event, message: { ...event.message, fromMe: true } }]) {
    assert.equal((await (await post(body)).json()).skipped, true);
  }
  assert.equal(queries.length, 0);
});

test('HR records remain on a separate authenticated path', async () => {
  const { post, queries, sends, updates } = setup();
  const record = { id: 'job', employee_id: 'EMP', status: 'sent' };
  assert.equal((await post(record, '')).status, 401);
  assert.equal((await post(record, '', { 'x-queue-secret': secret })).status, 401);
  assert.equal((await post({ type: 'INSERT', record })).status, 403);
  const result = await post({ record }, '', { 'x-queue-secret': queue });
  assert.equal((await result.json()).skipped, 'Already sent');
  assert.equal(sends.length, 0);
  const pending = { ...record, status: 'pending', punch_type: 'PRESENT', punch_time: '09:00' };
  const response = await post(pending, '', { 'x-queue-secret': queue });
  assert.equal(response.status, 200);
  assert.equal(sends.length, 1);
  assert.equal(sends[0].to_number, event.conversation);
  assert.match(sends[0].message, /PRESENT at 09:00/);
  assert.equal(updates[0].table, 'whatsapp_queue');
  assert.equal(updates[0].values.status, 'sent');
  assert.equal(queries.length, 0);
});
