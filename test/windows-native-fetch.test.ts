import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { spawn, type ChildProcessWithoutNullStreams, type SpawnOptionsWithoutStdio } from 'node:child_process';
import { createServer, type RequestListener } from 'node:http';
import { once } from 'node:events';
import { createServer as createTcpServer } from 'node:net';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { brotliCompressSync, deflateSync, gzipSync, zstdCompressSync } from 'node:zlib';
import { bypassesProxy, createWindowsNativeFetch, resolveNativeProxy, windowsNativeFetch } from '../src/host/windows-native-fetch.js';

const nativeOnly = { skip: process.platform !== 'win32', timeout: 20_000 };
const failed = { name: 'TypeError', message: 'Windows native HTTP request failed' };

async function localServer(t: TestContext, handler: RequestListener) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise<void>(resolve => { server.closeAllConnections(); server.close(() => resolve()); }));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return { server, url: `http://127.0.0.1:${address.port}` };
}

function protocolSender(t: TestContext, source: string) {
  const children: ChildProcessWithoutNullStreams[] = [];
  const launches: { command: string; args: readonly string[]; settings: SpawnOptionsWithoutStdio }[] = [];
  let nextCommands = 0;
  const spawnFixture = (command: string, args: readonly string[], settings: SpawnOptionsWithoutStdio) => {
    launches.push({ command, args, settings });
    const child = spawn(process.execPath, ['--input-type=module', '-e', source], settings);
    child.stderr.on('data', (data: Buffer) => { nextCommands += data.toString().split('NEXT').length - 1; });
    children.push(child);
    return child;
  };
  const sender = createWindowsNativeFetch({ platform: 'win32', spawn: spawnFixture });
  t.after(async () => {
    await Promise.all(children.map(async child => {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const closed = once(child, 'close').catch(() => {});
      child.kill();
      await closed;
    }));
  });
  return { sender, spawn: spawnFixture, launches, children, nextCommands: () => nextCommands };
}

const echoProtocol = [
  "import { createInterface } from 'node:readline';",
  'const send = value => process.stdout.write(JSON.stringify(value) + String.fromCharCode(10));',
  'let initial = true; let payload; let sent = false;',
  'for await (const line of createInterface({ input: process.stdin })) {',
  '  const value = JSON.parse(line);',
  '  if (initial) {',
  '    initial = false;',
  "    payload = Buffer.from(JSON.stringify({ ...value, body: value.body === null ? null : Buffer.from(value.body, 'base64').toString() }));",
  "    send({ kind: 'head', status: 200, statusText: 'OK', headers: [{ name: 'content-type', value: 'application/json' }] });",
  '  } else {',
  "    process.stderr.write('NEXT');",
  "    if (sent) { send({ kind: 'end' }); break; }",
  "    sent = true; send({ kind: 'chunk', data: payload.toString('base64') });",
  '  }',
  '}',
].join('\n');

test('native bridge keeps URL, auth and body on stdin, never argv or inherited secrets', { timeout: 5000 }, async t => {
  const trap = t.mock.method(globalThis, 'fetch', () => { throw new Error('host fetch must not run'); });
  const { sender, launches } = protocolSender(t, echoProtocol);
  const body = 'local-only 中文 🌍';
  const response = await sender('https://local.invalid/private?credential=local-marker', { method: 'POST', body, headers: { authorization: '<KEY_4>', host: 'wrong.invalid', 'content-length': '999', connection: 'keep-alive, x-private', 'x-private': 'drop', 'proxy-authorization': 'drop' } });
  const received = await response.json();
  assert.equal(received.body, body);
  assert.equal(received.method, 'POST');
  assert.equal(received.url, 'https://local.invalid/private?credential=local-marker');
  const headers = Object.fromEntries(received.headers.map((value: { name: string; value: string }) => [value.name, value.value]));
  assert.equal(headers.authorization, '<KEY_4>');
  assert.equal(headers['accept-encoding'], 'identity');
  for (const name of ['host', 'content-length', 'connection', 'x-private', 'proxy-authorization']) assert.equal(headers[name], undefined);
  assert.equal(launches.length, 1);
  assert.equal(launches[0].command, 'pwsh.exe');
  assert.deepEqual(launches[0].args.slice(0, 4), ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand']);
  assert.doesNotMatch(launches[0].args.join(' '), /local-marker|local.invalid|private|authorization/);
  assert.equal(launches[0].settings.windowsHide, true);
  for (const name of Object.keys(launches[0].settings.env ?? {})) assert.ok(new Set(['systemroot', 'windir', 'path', 'pathext', 'temp', 'tmp', 'programfiles', 'programfiles(x86)', 'programw6432']).has(name.toLowerCase()));
  assert.equal(trap.mock.callCount(), 0);
});

test('native bridge sends no next command until consumed and cancellation kills only its child', { timeout: 5000 }, async t => {
  const fixture = protocolSender(t, echoProtocol);
  const response = await fixture.sender('http://local.invalid/');
  await delay(100);
  assert.equal(fixture.nextCommands(), 0);
  const closed = once(fixture.children[0], 'close');
  await response.body!.cancel();
  await closed;
  assert.equal(fixture.nextCommands(), 0);
});

test('native bridge handles Request/init overrides without changing upload bytes', { timeout: 5000 }, async t => {
  const { sender } = protocolSender(t, echoProtocol);
  const input = new Request('http://local.invalid/at@path', { method: 'POST', body: 'original', headers: { 'x-test': 'old' } });
  const response = await sender(input, { body: 'override', headers: { 'x-test': 'new' } });
  const received = await response.json();
  assert.equal(received.body, 'override');
  assert.equal(received.headers.find((value: { name: string; value: string }) => value.name === 'x-test').value, 'new');
});

test('native bridge fails closed for unavailable runtime, unsupported platform and unsafe URLs', { timeout: 5000 }, async () => {
  await assert.rejects(createWindowsNativeFetch({ platform: 'linux' })('http://127.0.0.1/'), { message: 'Windows native HTTP transport is unavailable' });
  await assert.rejects(createWindowsNativeFetch({ platform: 'win32', executable: 'dsh-mimic-nonexistent-native-runtime.exe' })('http://127.0.0.1/'), failed);
  for (const value of ['file:///private', 'ftp://127.0.0.1/', 'http://local-user:local-secret@127.0.0.1/', 'http://:local-secret@127.0.0.1/', 'not-a-url']) {
    await assert.rejects(windowsNativeFetch(value), { message: 'Invalid Windows native HTTP request' });
  }
});

test('native proxy resolution prefers the explicit option, then DSH_NATIVE_PROXY, and never reads HTTP(S)_PROXY', () => {
  const names = ['DSH_NATIVE_PROXY', 'HTTPS_PROXY', 'HTTP_PROXY', 'ALL_PROXY', 'https_proxy', 'http_proxy', 'all_proxy'];
  const saved = Object.fromEntries(names.map(name => [name, process.env[name]]));
  try {
    for (const name of names) delete process.env[name];
    assert.equal(resolveNativeProxy({ proxy: () => 'http://proxy.invalid:8080' }), 'http://proxy.invalid:8080');
    // An invalid explicit address is never used; on a machine with a system proxy the fallback is that proxy.
    assert.notEqual(resolveNativeProxy({ proxy: () => 'not-a-proxy' }), 'not-a-proxy');
    process.env.DSH_NATIVE_PROXY = 'http://override.invalid:3128';
    assert.equal(resolveNativeProxy({ proxy: () => 'not-a-proxy' }), 'http://override.invalid:3128');
    assert.equal(resolveNativeProxy({ proxy: () => 'http://explicit.invalid:1' }), 'http://explicit.invalid:1');
    delete process.env.DSH_NATIVE_PROXY;
    process.env.HTTPS_PROXY = 'http://env-proxy.invalid:3128';
    process.env.https_proxy = 'http://env-proxy.invalid:3128';
    // The host's Node fetch route is not a proxy choice for this sender: HTTP(S)_PROXY must never leak into the result.
    assert.equal(resolveNativeProxy({ proxy: () => undefined }, 'api.example.com')?.includes('env-proxy.invalid') ?? false, false, 'HTTPS_PROXY alone must not route the native sender');
    assert.notEqual(resolveNativeProxy({ proxy: () => 'ftp://proxy.invalid:21' }), 'ftp://proxy.invalid:21', 'unsupported proxy schemes are rejected');
  } finally {
    for (const [name, value] of Object.entries(saved)) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
});

test('native proxy bypass keeps loopback and private destinations direct even when a proxy is configured', () => {
  const loopback = ['127.0.0.1', '127.8.4.2', '::1', 'localhost', 'api.localhost'];
  const privated = ['10.0.0.8', '192.168.1.20', '172.16.5.5', '172.31.255.254', '169.254.1.1', '0.0.0.0'];
  const publicHosts = ['api.example.com', '8.8.8.8', '9.9.9.9', '203.0.113.10', '198.51.100.20', '192.0.2.30'];
  for (const host of [...loopback, ...privated]) assert.equal(bypassesProxy(host), true, host);
  for (const host of publicHosts) assert.equal(bypassesProxy(host), false, host);
  // A loopback destination must never be routed through a proxy, whatever the source of the proxy setting.
  assert.equal(resolveNativeProxy({ proxy: () => 'http://proxy.invalid:8080' }, '127.0.0.1'), undefined);
  assert.equal(resolveNativeProxy({ proxy: () => 'http://proxy.invalid:8080' }, 'api.example.com'), 'http://proxy.invalid:8080');
});

test('native bridge sends the resolved proxy on stdin and keeps it out of argv and the child environment', { timeout: 5000 }, async t => {
  const fixture = protocolSender(t, echoProtocol);
  const sender = createWindowsNativeFetch({ platform: 'win32', spawn: fixture.spawn, proxy: () => 'http://proxy.invalid:8080' });
  const response = await sender('http://upstream.example.com/', {});
  const received = await response.json();
  assert.equal(received.proxy, 'http://proxy.invalid:8080');
  assert.doesNotMatch(fixture.launches.at(-1)!.args.join(' '), /proxy\.invalid/);
  for (const value of Object.values(fixture.launches.at(-1)!.settings.env ?? {})) assert.equal(value?.includes('proxy.invalid') ?? false, false);
});

test('native bridge rejects aborted input before spawning and aborts an owned header wait', { timeout: 5000 }, async t => {
  const fixture = protocolSender(t, echoProtocol);
  const aborted = new AbortController(); aborted.abort();
  await assert.rejects(fixture.sender('http://local.invalid/', { signal: aborted.signal }), { name: 'AbortError' });
  assert.equal(fixture.launches.length, 0);
  const waiting = protocolSender(t, 'process.stdin.resume(); setInterval(() => {}, 1000);');
  const controller = new AbortController();
  const pending = waiting.sender('http://local.invalid/private', { signal: controller.signal });
  const rejected = assert.rejects(pending, { name: 'AbortError', message: 'Windows native HTTP request aborted' });
  await delay(100); controller.abort(); await rejected;
});

test('native bridge sanitizes helper, protocol and stderr errors without a host fallback', { timeout: 5000 }, async t => {
  for (const output of ['not-json', JSON.stringify({ kind: 'error', message: 'private-url-and-credential' }), JSON.stringify({ kind: 'head', status: 700, statusText: 'private-url-and-credential', headers: [] })]) {
    const source = 'process.stderr.write("private-url-and-credential"); process.stdout.write(' + JSON.stringify(output + '\n') + ');';
    await assert.rejects(protocolSender(t, source).sender('http://local.invalid/', { headers: { authorization: '<KEY_3>' } }), failed);
  }
});

test('native HTTP uses HTTP/1.1, preserves auth/path/body and recalculates framing', nativeOnly, async t => {
  const trap = t.mock.method(globalThis, 'fetch', () => { throw new Error('host fetch must not run'); });
  const body = JSON.stringify({ message: 'local-only 中文 🌍' });
  const { url } = await localServer(t, async (req, res) => {
    const parts: Buffer[] = []; for await (const part of req) parts.push(Buffer.from(part));
    assert.equal(req.httpVersion, '1.1');
    assert.equal(req.url, '/v1/responses?local=1');
    assert.equal(Buffer.concat(parts).toString(), body);
    assert.equal(req.headers.authorization, '<KEY_3>');
    assert.equal(req.headers['content-length'], String(Buffer.byteLength(body)));
    assert.equal(req.headers['accept-encoding'], 'zstd, gzip');
    assert.notEqual(req.headers.host, 'wrong.invalid');
    assert.equal(req.headers['x-private'], undefined);
    assert.equal(req.headers['proxy-authorization'], undefined);
    res.writeHead(201, { 'content-type': 'application/json', connection: 'close, x-private', 'x-private': 'drop', 'x-keep': 'yes' });
    res.end('{"ok":true}');
  });
  const response = await windowsNativeFetch(url + '/v1/responses?local=1', { method: 'POST', body, headers: { authorization: '<KEY_3>', 'content-type': 'application/json', 'accept-encoding': 'zstd, gzip', host: 'wrong.invalid', 'content-length': '999', connection: 'keep-alive, x-private', 'x-private': 'drop', 'proxy-authorization': 'drop' } });
  assert.equal(response.status, 201);
  assert.equal(response.url, url + '/v1/responses?local=1');
  assert.equal(response.headers.get('x-private'), null);
  assert.equal(response.headers.get('x-keep'), 'yes');
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(trap.mock.callCount(), 0);
});

test('native SSE exposes headers and first data before producer completion', nativeOnly, async t => {
  let finish!: () => void; let ended = false;
  const { url } = await localServer(t, (_req, res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write('data: first\n\n');
    finish = () => { ended = true; res.end('data: last\n\n'); };
  });
  const response = await windowsNativeFetch(url);
  assert.equal(response.headers.get('content-type'), 'text/event-stream');
  const reader = response.body!.getReader();
  assert.equal(new TextDecoder().decode((await reader.read()).value), 'data: first\n\n');
  assert.equal(ended, false); finish();
  let rest = ''; while (true) { const part = await reader.read(); if (part.done) break; rest += new TextDecoder().decode(part.value); }
  assert.equal(rest, 'data: last\n\n');
});

for (const [encoding, compress] of [['gzip', gzipSync], ['deflate', deflateSync], ['br', brotliCompressSync], ['zstd', zstdCompressSync]] as const) {
  test(`native HTTP streams ${encoding} decompression`, nativeOnly, async t => {
    const text = 'data: compressed 中文\n\n'; const payload = compress(Buffer.from(text));
    const { url } = await localServer(t, (_req, res) => { res.writeHead(200, { 'content-encoding': encoding, 'content-length': String(payload.length) }); res.end(payload); });
    const response = await windowsNativeFetch(url);
    assert.equal(response.headers.get('content-encoding'), null);
    assert.equal(response.headers.get('content-length'), null);
    assert.equal(await response.text(), text);
  });
}

test('native HTTP decodes stacked encodings and sanitizes corrupt zstd', nativeOnly, async t => {
  const text = 'local stacked 中文'; const payload = zstdCompressSync(gzipSync(Buffer.from(text)));
  const first = await localServer(t, (_req, res) => { res.writeHead(200, { 'content-encoding': 'gzip, zstd' }); res.end(payload); });
  assert.equal(await (await windowsNativeFetch(first.url)).text(), text);
  const corrupt = await localServer(t, (_req, res) => { res.writeHead(200, { 'content-encoding': 'zstd' }); res.end('private-payload-marker'); });
  await assert.rejects((await windowsNativeFetch(corrupt.url)).text(), failed);
});

test('native HTTP never follows redirects or forwards credentials to a second target', nativeOnly, async t => {
  let leaked = false;
  const target = await localServer(t, (_req, res) => { leaked = true; res.end('leak'); });
  const first = await localServer(t, (_req, res) => { res.writeHead(302, { location: target.url + '/' }); res.end('redirect'); });
  for (const redirect of [undefined, 'manual', 'follow'] as const) {
    const response = await windowsNativeFetch(first.url, { redirect, headers: { authorization: '<KEY_3>' } });
    assert.equal(response.status, 302);
    assert.equal(await response.text(), 'redirect');
  }
  await assert.rejects(windowsNativeFetch(first.url, { redirect: 'error', headers: { authorization: '<KEY_3>' } }), { message: 'Windows native HTTP redirect refused' });
  assert.equal(leaked, false);
});

test('native abort before and after headers closes the network connection', nativeOnly, async t => {
  for (const headers of [false, true]) {
    let receive!: () => void; const received = new Promise<void>(resolve => { receive = resolve; });
    let close!: () => void; const closed = new Promise<void>(resolve => { close = resolve; });
    const { url } = await localServer(t, (_req, res) => {
      res.on('close', close); if (headers) { res.writeHead(200); res.flushHeaders(); } receive();
    });
    const controller = new AbortController();
    const pending = windowsNativeFetch(url, { signal: controller.signal });
    if (headers) {
      const response = await pending;
      const rejected = assert.rejects(response.text(), { name: 'AbortError', message: 'Windows native HTTP request aborted' });
      controller.abort(); await rejected;
    } else {
      const rejected = assert.rejects(pending, { name: 'AbortError' });
      await received; controller.abort(); await rejected;
    }
    await closed;
  }
});

test('native unconsumed response applies bounded network backpressure and cancellation', nativeOnly, async t => {
  const chunk = Buffer.alloc(64 * 1024, 120); const total = 32 * 1024 * 1024; let sent = 0;
  let close!: () => void; const closed = new Promise<void>(resolve => { close = resolve; });
  const { url } = await localServer(t, (_req, res) => {
    res.on('close', close); res.writeHead(200);
    const pump = () => {
      while (!res.destroyed && sent < total) { sent += chunk.length; if (!res.write(chunk)) { res.once('drain', pump); return; } }
      if (!res.destroyed) res.end();
    }; pump();
  });
  const response = await windowsNativeFetch(url); await delay(100);
  assert.ok(sent < total, `unconsumed response buffered ${sent} bytes`);
  await response.body!.cancel(); await closed;
});

test('native HTTP bodyless statuses and HEAD yield valid null bodies', nativeOnly, async t => {
  const { url } = await localServer(t, (_req, res) => { res.writeHead(204); res.end(); });
  const response = await windowsNativeFetch(url);
  assert.equal(response.status, 204);
  assert.equal(response.body, null);
});

test('native sender emits the observed TLS 1.2/no-ALPN ClientHello on a real socket', nativeOnly, async t => {
  let captured!: (bytes: Buffer) => void;
  const hello = new Promise<Buffer>(resolve => { captured = resolve; });
  const server = createTcpServer(socket => {
    let received = Buffer.alloc(0);
    socket.on('data', (chunk: Buffer) => {
      received = Buffer.concat([received, chunk]);
      if (received.length >= 5 && received.length >= 5 + received.readUInt16BE(3)) { captured(received); socket.destroy(); }
    });
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const controller = new AbortController(); t.after(() => controller.abort());
  const rejected = assert.rejects(windowsNativeFetch(`https://127.0.0.1:${address.port}/`, { signal: controller.signal }), failed);
  const bytes = await hello; await rejected;
  assert.equal(bytes[0], 22); assert.equal(bytes[5], 1);
  let offset = 9; const version = bytes.readUInt16BE(offset); offset += 34;
  offset += 1 + bytes[offset];
  const cipherLength = bytes.readUInt16BE(offset); offset += 2;
  const ciphers: number[] = []; const cipherEnd = offset + cipherLength;
  while (offset < cipherEnd) { ciphers.push(bytes.readUInt16BE(offset)); offset += 2; }
  offset += 1 + bytes[offset];
  const extensionLength = bytes.readUInt16BE(offset); offset += 2;
  const extensionEnd = offset + extensionLength;
  const extensions: number[] = []; const groups: number[] = []; const formats: number[] = [];
  while (offset < extensionEnd) {
    const type = bytes.readUInt16BE(offset); const size = bytes.readUInt16BE(offset + 2); offset += 4;
    extensions.push(type);
    if (type === 10) { const size = bytes.readUInt16BE(offset); for (let p = offset + 2; p < offset + 2 + size; p += 2) groups.push(bytes.readUInt16BE(p)); }
    if (type === 11) { for (let p = offset + 1; p < offset + 1 + bytes[offset]; p++) formats.push(bytes[p]); }
    offset += size;
  }
  const noGrease = (value: number) => (value & 0x0f0f) !== 0x0a0a;
  const ja3 = [version, ciphers.filter(noGrease).join('-'), extensions.filter(noGrease).join('-'), groups.filter(noGrease).join('-'), formats.join('-')].join(',');
  t.diagnostic('Native loopback ClientHello JA3=' + createHash('md5').update(ja3).digest('hex')); t.diagnostic('Native loopback JA3 fields=' + ja3);
  // Opt in only on the audited Windows/SChannel snapshot; other OS policies can differ.
  if (process.env.DSH_ASSERT_CODEX_TLS_FIXTURE === '1') {
    assert.equal(createHash('md5').update(ja3).digest('hex'), '6a5d235ee78c6aede6a61448b4e9ff1e');
  }
  assert.equal(version, 0x0303);
  assert.equal(extensions.includes(16), false, "HTTP/1.1 exact must not advertise ALPN");
  assert.equal(ciphers.some(value => [0x1301, 0x1302, 0x1303].includes(value)), false, "TLS 1.3 suites must not be advertised");
});

test('native truncated responses expose only a sanitized body error', nativeOnly, async t => {
  let breakSocket!: () => void;
  const { url } = await localServer(t, (_req, res) => { res.writeHead(200, { 'content-length': '100' }); res.write('private-payload'); breakSocket = () => res.socket!.destroy(); });
  const response = await windowsNativeFetch(url);
  const rejected = assert.rejects(response.text(), failed);
  breakSocket(); await rejected;
});
