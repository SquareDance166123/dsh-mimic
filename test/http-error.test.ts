import assert from 'node:assert/strict';
import test from 'node:test';
import type { JsonObject } from '../src/types.js';
import { observeHttpError, type HttpErrorSummary } from '../src/host/http-error.js';

const enc = new TextEncoder();
const request = (body: JsonObject = {}, headers: Record<string, string> = {}) => ({ body, headers: new Headers(headers) });
function memory(parts: (string | Uint8Array | Error)[], contentType = 'application/json', status = 403) {
  let pulls = 0, cancellations = 0, reason: unknown;
  const pending = [...parts];
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulls++;
      const value = pending.shift();
      if (value === undefined) controller.close();
      else if (value instanceof Error) controller.error(value);
      else controller.enqueue(typeof value === 'string' ? enc.encode(value) : value);
    },
    cancel(value) { cancellations++; reason = value; },
  }, { highWaterMark: 0 });
  const response = new Response(stream, { status, statusText: 'Fixture status', headers: { 'content-type': contentType, 'x-fixture': 'kept' } });
  return { response, pulls: () => pulls, cancellations: () => cancellations, reason: () => reason };
}
async function summary(value: unknown, req = request()): Promise<HttpErrorSummary> {
  const found: HttpErrorSummary[] = [];
  const original = JSON.stringify(value);
  const observed = observeHttpError(memory([original]).response, req, item => found.push(item));
  assert.equal(await observed.text(), original);
  assert.equal(found.length, 1);
  return found[0];
}

test('extracts only nested error code/type/message and caps message at 300', async () => {
  const message = 'Please verify the configured access policy. '.repeat(12);
  assert.deepEqual(await summary({ error: { code: 'permission_denied', type: 'access_error', message, other: 'not retained' }, secret: 'not retained' }),
    { format: 'json', code: 'permission_denied', type: 'access_error', message: message.slice(0, 300) });
});

test('supports root error strings and root fields without serializing objects', async () => {
  assert.deepEqual(await summary({ error: 'Request rejected', code: 'forbidden', type: 'policy' }), { format: 'json', code: 'forbidden', type: 'policy', message: 'Request rejected' });
  assert.deepEqual(await summary({ code: 403, type: { raw: 'private' }, message: ['private'], error: { message: { content: 'private' } } }), { format: 'json' });
  assert.deepEqual(await summary({ error: { code: 'nested' }, type: 'root_kind', message: 'Root message' }), { format: 'json', code: 'nested', type: 'root_kind', message: 'Root message' });
  assert.deepEqual(await summary(['private']), { format: 'json' });
});

test('redacts full request header values in every selected field', async () => {
  const req = request({}, { 'x-fixture': 'short-header-value', 'authorization': 'Bearer FixtureAuthToken' });
  assert.deepEqual(await summary({ code: 'short-header-value', type: 'FIXTUREAUTHTOKEN', message: 'The credential fixtureauthtoken was rejected' }, req),
    { format: 'json', code: '[redacted]', type: '[redacted]', message: '[redacted]' });
});

test('redacts short prompts, nested content and identity values rather than partial replacements', async () => {
  const req = request({ messages: [{ role: 'user', content: 'hi' }], metadata: { device_id: 'd1', account_id: 'a2', session: { name: 'Sam' } } });
  for (const value of ['Echo: hi', 'device d1', 'account a2', 'session Sam']) {
    assert.equal((await summary({ error: { message: value, code: value, type: value } }, req)).message, '[redacted]');
    assert.deepEqual(await summary({ error: { code: value, type: value } }, req), { format: 'json', code: '[redacted]', type: '[redacted]' });
  }
});

test('redacts tool inputs, arrays, numeric identities and nested body credentials', async () => {
  const req = request({ input: [{ arguments: { note: 'tiny-note', values: ['hello-mini'] } }], user_id: 17, metadata: { api_key: 'CaseMini' } });
  for (const value of ['tiny-note', 'hello-mini', 'user 17', 'casemini']) assert.equal((await summary({ message: value }, req)).message, '[redacted]');
});

test('technical request enums remain usable while identity-context names are private', async () => {
  const req = request({ type: 'message', role: 'user', model: 'fixture-model', name: 'tool', effort: 'high', format: 'json', ttl: '5m', user: { name: 'private-name' } });
  assert.equal((await summary({ message: 'model fixture-model role user type message effort high format json tool' }, req)).message, 'model fixture-model role user type message effort high format json tool');
  assert.equal((await summary({ message: 'private-name' }, req)).message, '[redacted]');
});

test('redacts bare cookie values and body secrets case insensitively', async () => {
  const req = request({ secret: 'MiniSecret' }, { cookie: 'session=MiniCookie; pref=OtherValue' });
  for (const value of ['minicookie', 'OTHERvalue', 'MINISECRET']) assert.equal((await summary({ message: value }, req)).message, '[redacted]');
});

test('generic credential and identity patterns never leave fragments in summaries', async () => {
  const cases = [
    'Bearer fixture-token', 'Basic Zml4dHVyZQ==', 'sk-fixture-short',
    'eyJhbGciOiJub25lIn0.eyJzdWIiOiJmaXh0dXJlIn0.c2lnbmF0dXJl',
    'fixture@example.invalid', '12345678-1234-1234-1234-123456789abc',
    'https://fixture.invalid/private?token=mini', 'www.fixture.invalid/hidden',
    'C:\\Users\\fixture\\secret.txt', '\\\\fixture\\share\\secret.txt',
    'cookie: mini', 'authorization=mini', 'api_key: mini', 'token=mini', 'secret: mini', 'access_token=mini', 'client_secret: mini',
    'pass' + 'word=mini', 'aB3dE6gH9jK2mN5pQ8sT1vW4xY7z',
  ];
  for (const value of cases) {
    const result = await summary({ code: value, type: value, message: 'Rejected ' + value });
    assert.deepEqual(result, { format: 'json', code: '[redacted]', type: '[redacted]', message: '[redacted]' });
  }
});

test('checks private material beyond display cap before truncating a field', async () => {
  const req = request({ prompt: 'tiny-private' });
  assert.equal((await summary({ message: 'safe '.repeat(70) + 'tiny-private' }, req)).message, '[redacted]');
});

test('HTML and ordinary text contribute only a format, not title or body', async () => {
  for (const [text, contentType, format] of [
    ['<!doctype html><html><title>private title</title><body>private body</body></html>', 'text/html', 'html'],
    ['<html><body>private</body></html>', 'text/plain', 'html'],
    ['private ordinary text', 'text/plain', 'text'],
    ['{malformed private JSON', 'application/json', 'json'],
  ]) {
    const found: HttpErrorSummary[] = [];
    const response = observeHttpError(memory([text], contentType).response, request(), item => found.push(item));
    assert.equal(await response.text(), text);
    assert.deepEqual(found, [{ format }]);
  }
});

test('empty bodies and whitespace produce empty format once', async () => {
  for (const original of [new Response(null, { status: 403 }), memory([]).response, memory([' \n\t']).response]) {
    const found: HttpErrorSummary[] = [];
    await observeHttpError(original, request(), item => found.push(item)).text();
    assert.deepEqual(found, [{ format: 'empty' }]);
  }
});

test('the byte budget is bounded and emits only truncated while forwarding all bytes', async () => {
  for (const parts of [['x'.repeat(8192)], ['{"message":"', 'private '.repeat(1100), '"}'], ['界'.repeat(3000)]]) {
    const original = parts.join('');
    const found: HttpErrorSummary[] = [];
    const observed = observeHttpError(memory(parts).response, request(), item => found.push(item));
    assert.equal(await observed.text(), original);
    assert.deepEqual(found, [{ format: 'truncated' }]);
  }
});

test('sub-limit JSON is decoded across multibyte chunk boundaries without changing bytes', async () => {
  const bytes = enc.encode(JSON.stringify({ message: '权限不足 🌏' }));
  const fixture = memory(Array.from(bytes, value => Uint8Array.of(value)));
  const found: HttpErrorSummary[] = [];
  const observed = observeHttpError(fixture.response, request(), item => found.push(item));
  assert.deepEqual(new Uint8Array(await observed.arrayBuffer()), bytes);
  assert.deepEqual(found, [{ format: 'json', message: '权限不足 🌏' }]);
});

test('no reader, clone, tee or extra pull occurs before consumption or between demanded reads', async () => {
  const fixture = memory(['{"message":', '"denied"}']);
  const source = fixture.response.body!;
  let readers = 0;
  const originalReader = source.getReader.bind(source);
  Object.defineProperty(source, 'getReader', { value: () => { readers++; return originalReader(); } });
  Object.defineProperty(source, 'tee', { value: () => { throw new Error('tee forbidden'); } });
  Object.defineProperty(fixture.response, 'clone', { value: () => { throw new Error('clone forbidden'); } });
  const found: HttpErrorSummary[] = [];
  const observed = observeHttpError(fixture.response, request(), item => found.push(item));
  await Promise.resolve(); await Promise.resolve();
  assert.equal(readers, 0); assert.equal(fixture.pulls(), 0); assert.equal(source.locked, false);
  const reader = observed.body!.getReader();
  await Promise.resolve(); assert.equal(fixture.pulls(), 0);
  await reader.read();
  await Promise.resolve(); await Promise.resolve();
  assert.equal(readers, 1); assert.equal(fixture.pulls(), 1); assert.deepEqual(found, []);
  await reader.read();
  assert.equal(fixture.pulls(), 2); assert.deepEqual(found, []);
  await reader.read();
  assert.equal(fixture.pulls(), 3); assert.deepEqual(found, [{ format: 'json', message: 'denied' }]);
  assert.equal(source.locked, false);
});

test('forwards status, statusText, headers, URL, type and redirect metadata', async () => {
  const fixture = memory(['exact bytes\r\n'], 'text/plain', 429);
  Object.defineProperties(fixture.response, { url: { value: 'https://fixture.invalid/error' }, redirected: { value: true }, type: { value: 'cors' } });
  const observed = observeHttpError(fixture.response, request(), () => {});
  assert.equal(observed.status, fixture.response.status); assert.equal(observed.statusText, fixture.response.statusText);
  assert.deepEqual([...observed.headers], [...fixture.response.headers]);
  assert.equal(observed.url, fixture.response.url); assert.equal(observed.redirected, true); assert.equal(observed.type, 'cors');
  assert.equal(await observed.text(), 'exact bytes\r\n');
});

test('successful responses are returned unchanged with no observation', async () => {
  const fixture = memory(['ok'], 'text/plain', 200);
  let called = 0;
  assert.equal(observeHttpError(fixture.response, request(), () => { called++; }), fixture.response);
  assert.equal(fixture.pulls(), 0); assert.equal(await fixture.response.text(), 'ok'); assert.equal(called, 0);
});

test('stream errors retain their original identity and only unavailable category', async () => {
  const error = new Error('private upstream stream error');
  const fixture = memory(['{"message":"partial private', error]);
  const found: HttpErrorSummary[] = [];
  const observed = observeHttpError(fixture.response, request(), item => found.push(item));
  await assert.rejects(observed.text(), value => value === error);
  assert.deepEqual(found, [{ format: 'unavailable' }]); assert.equal(fixture.response.body!.locked, false);
});

test('cancellation propagates once with identical reason, before or after a read', async () => {
  for (const consume of [false, true]) {
    const fixture = memory(['partial private body', 'never consumed']);
    const found: HttpErrorSummary[] = [];
    const observed = observeHttpError(fixture.response, request(), item => found.push(item));
    const reader = observed.body!.getReader();
    if (consume) await reader.read();
    const reason = { private: 'cancel fixture' };
    await reader.cancel(reason);
    assert.equal(fixture.cancellations(), 1); assert.equal(fixture.reason(), reason);
    assert.equal(fixture.pulls(), consume ? 1 : 0); assert.equal(fixture.response.body!.locked, false);
    assert.deepEqual(found, [{ format: 'unavailable' }]);
  }
});

test('cancellation errors preserve identity and late stream failures never emit twice', async () => {
  const error = new Error('fixture cancel failure');
  const raw = new Response(new ReadableStream<Uint8Array>({ cancel() { throw error; } }, { highWaterMark: 0 }), { status: 403 });
  const found: HttpErrorSummary[] = [];
  const observed = observeHttpError(raw, request(), item => found.push(item));
  await assert.rejects(observed.body!.cancel('fixture'), value => value === error);
  assert.deepEqual(found, [{ format: 'unavailable' }]);
  const limited: HttpErrorSummary[] = [];
  const next = observeHttpError(memory(['x'.repeat(9000), error]).response, request(), item => limited.push(item));
  await assert.rejects(next.text(), value => value === error);
  assert.deepEqual(limited, [{ format: 'truncated' }]);
});

test('callback exceptions and async rejections do not affect the consumer', async () => {
  for (const callback of [() => { throw new Error('fixture callback'); }, async () => { throw new Error('fixture async callback'); }]) {
    const fixture = memory(['{"message":"safe"}']);
    assert.equal(await observeHttpError(fixture.response, request(), callback).text(), '{"message":"safe"}');
  }
  await new Promise<void>(resolve => setImmediate(resolve));
});

test('locked and already-consumed responses stay unchanged and only report unavailable', async () => {
  for (const consumed of [false, true]) {
    const response = memory(['private']).response;
    const found: HttpErrorSummary[] = [];
    const reader = consumed ? undefined : response.body!.getReader();
    if (consumed) await response.text();
    assert.equal(observeHttpError(response, request(), item => found.push(item)), response);
    assert.deepEqual(found, [{ format: 'unavailable' }]);
    if (reader) await reader.cancel();
  }
});
test('zero-byte chunks do not consume the byte budget or produce early summaries', async () => {
  const parts = Array.from({ length: 1000 }, () => new Uint8Array());
  parts.push(enc.encode('{"message":"safe"}'));
  const found: HttpErrorSummary[] = [];
  assert.equal(await observeHttpError(memory(parts).response, request(), item => found.push(item)).text(), '{"message":"safe"}');
  assert.deepEqual(found, [{ format: 'json', message: 'safe' }]);
});

test('cancelling an in-flight read propagates the exact reason and settles the read', async () => {
  let cancelled: unknown;
  let started!: () => void;
  const pulling = new Promise<void>(resolve => { started = resolve; });
  const source = new ReadableStream<Uint8Array>({ pull() { started(); }, cancel(reason) { cancelled = reason; } }, { highWaterMark: 0 });
  const found: HttpErrorSummary[] = [];
  const observed = observeHttpError(new Response(source, { status: 403 }), request(), item => found.push(item));
  const reader = observed.body!.getReader();
  const reading = reader.read();
  await pulling;
  const reason = { fixture: 'pending cancel' };
  await reader.cancel(reason);
  assert.deepEqual(await reading, { done: true, value: undefined });
  assert.equal(cancelled, reason); assert.equal(source.locked, false);
  assert.deepEqual(found, [{ format: 'unavailable' }]);
});
