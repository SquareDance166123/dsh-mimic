import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createServer, type RequestListener } from 'node:http';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { brotliCompressSync, deflateSync, gzipSync, zstdCompressSync } from 'node:zlib';
import { directFetch } from '../src/host/direct-fetch.js';

async function localServer(t: TestContext, handler: RequestListener) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise<void>(resolve => { server.closeAllConnections(); server.close(() => resolve()); }));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return { server, url: `http://127.0.0.1:${address.port}` };
}

test('direct HTTP bypasses global fetch and preserves JSON/auth while fixing framing', { timeout: 5000 }, async t => {
  const trap = t.mock.method(globalThis, 'fetch', () => { throw new Error('HOST FETCH MUST NOT RUN'); });
  const body = JSON.stringify({ message: 'local-only 中文 🌍' });
  let seen = false;
  const { url } = await localServer(t, async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    assert.equal(Buffer.concat(chunks).toString(), body);
    assert.equal(req.method, 'POST');
    assert.equal(req.headers.authorization, 'Bearer local-auth-sentinel');
    assert.equal(req.headers['x-api-key'], 'local-api-sentinel');
    assert.equal(req.headers['content-length'], String(Buffer.byteLength(body)));
    assert.notEqual(req.headers.host, 'wrong.invalid');
    assert.equal(req.headers['x-hop-secret'], undefined);
    assert.equal(req.headers['proxy-authorization'], undefined);
    assert.equal(req.headers['transfer-encoding'], undefined);
    assert.equal(req.headers['accept-encoding'], 'identity');
    seen = true;
    res.writeHead(201, { 'content-type': 'application/json', connection: 'close, x-private', 'x-private': 'drop', 'x-preserved': 'yes' });
    res.end('{"ok":true}');
  });
  const response = await directFetch(url + '/v1/messages', { method: 'POST', body, headers: new Headers({
    authorization: 'Bearer local-auth-sentinel', 'x-api-key': 'local-api-sentinel', 'content-type': 'application/json',
    host: 'wrong.invalid', 'content-length': '999', connection: 'keep-alive, x-hop-secret',
    'x-hop-secret': 'drop', 'proxy-authorization': 'drop', 'transfer-encoding': 'chunked',
  }) });
  assert.equal(seen, true);
  assert.equal(response.status, 201);
  assert.equal(response.url, url + '/v1/messages');
  assert.equal(response.headers.get('x-preserved'), 'yes');
  assert.equal(response.headers.get('connection'), null);
  assert.equal(response.headers.get('x-private'), null);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(trap.mock.callCount(), 0);
});

test('direct HTTP accepts URL and Request inputs with fetch init overrides', { timeout: 5000 }, async t => {
  const seen: string[] = [];
  const { url } = await localServer(t, async (req, res) => {
    const parts: Buffer[] = []; for await (const chunk of req) parts.push(Buffer.from(chunk));
    seen.push(req.method + ':' + Buffer.concat(parts).toString() + ':' + req.headers['x-test']);
    res.end('ok');
  });
  assert.equal(await (await directFetch(new URL(url))).text(), 'ok');
  const input = new Request(url, { method: 'POST', body: 'request-body', headers: { 'x-test': 'original' } });
  assert.equal(await (await directFetch(input, { headers: { 'x-test': 'override' } })).text(), 'ok');
  assert.deepEqual(seen, ['GET::undefined', 'POST:request-body:override']);
});

test('SSE headers and first frame arrive before the producer ends', { timeout: 5000 }, async t => {
  let finish: (() => void) | undefined;
  let ended = false;
  const { url } = await localServer(t, (_req, res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write('data: first\n\n');
    finish = () => { ended = true; res.end('data: last\n\n'); };
  });
  const response = await directFetch(url);
  assert.equal(response.headers.get('content-type'), 'text/event-stream');
  const reader = response.body!.getReader();
  const first = await reader.read();
  assert.equal(new TextDecoder().decode(first.value), 'data: first\n\n');
  assert.equal(ended, false);
  finish!();
  let rest = ''; while (true) { const part = await reader.read(); if (part.done) break; rest += new TextDecoder().decode(part.value); }
  assert.equal(rest, 'data: last\n\n');
});

test('unconsumed response applies network backpressure rather than buffering all bytes', { timeout: 5000 }, async t => {
  const chunk = Buffer.alloc(64 * 1024, 120);
  const total = 32 * 1024 * 1024;
  let sent = 0;
  const { url } = await localServer(t, (_req, res) => {
    res.writeHead(200);
    const pump = () => {
      while (!res.destroyed && sent < total) { sent += chunk.byteLength; if (!res.write(chunk)) { res.once('drain', pump); return; } }
      if (!res.destroyed) res.end();
    };
    pump();
  });
  const response = await directFetch(url);
  await delay(50);
  assert.ok(sent < total, `unconsumed response buffered ${sent} bytes`);
  await response.body!.cancel();
});

test('abort before dispatch never reaches the local receiver', { timeout: 5000 }, async t => {
  let hits = 0;
  const { url } = await localServer(t, (_req, res) => { hits++; res.end(); });
  const controller = new AbortController(); controller.abort('private-reason-sentinel');
  await assert.rejects(directFetch(url, { signal: controller.signal }), { name: 'AbortError', message: 'Direct HTTP request aborted' });
  assert.equal(hits, 0);
});

test('abort while waiting for headers terminates the socket', { timeout: 5000 }, async t => {
  let receive!: () => void; const received = new Promise<void>(resolve => { receive = resolve; });
  let close!: () => void; const closed = new Promise<void>(resolve => { close = resolve; });
  const { url } = await localServer(t, (_req, res) => { res.on('close', close); receive(); });
  const controller = new AbortController();
  const pending = directFetch(url, { signal: controller.signal });
  const rejected = assert.rejects(pending, { name: 'AbortError' });
  await received; controller.abort(); await rejected; await closed;
});

test('abort after headers rejects pending body reads with sanitized AbortError', { timeout: 5000 }, async t => {
  let close!: () => void; const closed = new Promise<void>(resolve => { close = resolve; });
  const { url } = await localServer(t, (_req, res) => { res.on('close', close); res.writeHead(200); res.flushHeaders(); });
  const controller = new AbortController();
  const response = await directFetch(url, { signal: controller.signal });
  const rejected = assert.rejects(response.text(), { name: 'AbortError', message: 'Direct HTTP request aborted' });
  controller.abort('private-reason-sentinel'); await rejected; await closed;
});

test('response reader cancellation closes the upstream socket', { timeout: 5000 }, async t => {
  let close!: () => void; const closed = new Promise<void>(resolve => { close = resolve; });
  const { url } = await localServer(t, (_req, res) => { res.on('close', close); res.write('first'); });
  const response = await directFetch(url);
  const reader = response.body!.getReader();
  assert.equal(new TextDecoder().decode((await reader.read()).value), 'first');
  await reader.cancel('private-cancel-sentinel'); await closed;
});

test('connection failure is sanitized and cannot fall back to host fetch', { timeout: 5000 }, async t => {
  const trap = t.mock.method(globalThis, 'fetch', () => { throw new Error('HOST FETCH MUST NOT RUN'); });
  const { server, url } = await localServer(t, (_req, res) => { res.end(); });
  await new Promise<void>(resolve => server.close(() => resolve()));
  await assert.rejects(directFetch(url + '/private-path?key=local-sentinel'), { name: 'TypeError', message: 'Direct HTTP request failed' });
  assert.equal(trap.mock.callCount(), 0);
});

test('upstream socket truncation produces a sanitized response-body error', { timeout: 5000 }, async t => {
  let breakSocket: (() => void) | undefined;
  const { url } = await localServer(t, (_req, res) => { res.writeHead(200, { 'content-length': '100' }); res.write('first'); breakSocket = () => res.socket!.destroy(); });
  const response = await directFetch(url);
  const rejected = assert.rejects(response.text(), { name: 'TypeError', message: 'Direct HTTP request failed' });
  breakSocket!(); await rejected;
});

test('redirects never send authorization to a second target, even under follow', { timeout: 5000 }, async t => {
  let secondHits = 0;
  const second = await localServer(t, (_req, res) => { secondHits++; res.end('not reached'); });
  let firstHits = 0;
  const first = await localServer(t, (req, res) => {
    firstHits++; assert.equal(req.headers.authorization, 'Bearer redirect-sentinel');
    res.writeHead(302, { location: second.url }); res.end('redirect');
  });
  for (const redirect of [undefined, 'manual', 'follow'] as const) {
    const response = await directFetch(first.url, { headers: { authorization: 'Bearer redirect-sentinel' }, redirect });
    assert.equal(response.status, 302); assert.equal(await response.text(), 'redirect');
  }
  await assert.rejects(directFetch(first.url, { headers: { authorization: 'Bearer redirect-sentinel' }, redirect: 'error' }), { message: 'Direct HTTP redirect refused' });
  assert.equal(firstHits, 4); assert.equal(secondHits, 0);
});

for (const [encoding, compress] of [['gzip', gzipSync], ['deflate', deflateSync], ['br', brotliCompressSync], ['zstd', zstdCompressSync]] as const) {
  test(`direct HTTP streams ${encoding} decompression and removes stale encoding/length`, { timeout: 5000 }, async t => {
    const text = 'data: compressed 中文\n\n';
    const payload = compress(Buffer.from(text));
    const { url } = await localServer(t, (_req, res) => {
      res.writeHead(200, { 'content-encoding': encoding, 'content-length': String(payload.length), 'content-type': 'text/event-stream' });
      const split = Math.max(1, Math.floor(payload.length / 2));
      res.write(payload.subarray(0, split));
      res.end(payload.subarray(split));
    });
    const response = await directFetch(url);
    assert.equal(response.headers.get('content-encoding'), null);
    assert.equal(response.headers.get('content-length'), null);
    assert.equal(await response.text(), text);
  });
}

test('direct HTTP decodes stacked content encodings in reverse order', { timeout: 5000 }, async t => {
  const text = 'data: zstd chain 中文\n\n';
  const payload = zstdCompressSync(gzipSync(Buffer.from(text)));
  const { url } = await localServer(t, (_req, res) => {
    res.writeHead(200, { 'content-encoding': 'gzip, zstd', 'content-length': String(payload.length), 'content-type': 'text/event-stream' });
    const split = Math.max(1, Math.floor(payload.length / 3));
    res.write(payload.subarray(0, split));
    res.write(payload.subarray(split, split * 2));
    res.end(payload.subarray(split * 2));
  });
  const response = await directFetch(url);
  assert.equal(response.headers.get('content-encoding'), null);
  assert.equal(response.headers.get('content-length'), null);
  assert.equal(await response.text(), text);
});

test('corrupt zstd response exposes only a sanitized error', { timeout: 5000 }, async t => {
  const marker = 'zstd-private-body-marker';
  const { url } = await localServer(t, (_req, res) => {
    const payload = Buffer.from(marker);
    res.writeHead(200, { 'content-encoding': 'zstd', 'content-length': String(payload.length) });
    res.end(payload);
  });
  const response = await directFetch(url);
  await assert.rejects(response.text(), error => {
    assert.equal((error as Error).name, 'TypeError');
    assert.equal((error as Error).message, 'Direct HTTP request failed');
    assert.doesNotMatch(String(error), /zstd-private-body-marker/);
    return true;
  });
});

test('bodyless statuses and HEAD return valid empty web responses', { timeout: 5000 }, async t => {
  const { url } = await localServer(t, (req, res) => { res.writeHead(req.method === 'HEAD' ? 200 : Number(req.url!.slice(1))); res.end(); });
  for (const status of [204, 205, 304]) { const response = await directFetch(url + '/' + status); assert.equal(response.status, status); assert.equal(response.body, null); }
  assert.equal((await directFetch(url, { method: 'HEAD' })).body, null);
});

test('non-HTTP and credential-bearing URLs fail closed with redacted errors', async () => {
  for (const url of ['file:///local-only', 'ftp://127.0.0.1/local-only', 'http://local-user:local-secret@127.0.0.1/', 'not-a-url']) {
    await assert.rejects(directFetch(url), { name: 'TypeError', message: 'Invalid direct HTTP request' });
  }
});
