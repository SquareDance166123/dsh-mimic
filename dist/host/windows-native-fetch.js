import { spawn, spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { StringDecoder } from 'node:string_decoder';
import { createBrotliDecompress, createGunzip, createInflate, createZstdDecompress } from 'node:zlib';
import { windowsNativeHelper } from './windows-native-helper.js';
const HOP_HEADERS = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'proxy-connection', 'te', 'trailer', 'transfer-encoding', 'upgrade'];
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const MAX_FRAME_BYTES = 512 * 1024;
const MAX_CHUNK_BYTES = 64 * 1024;
const networkError = () => new TypeError('Windows native HTTP request failed');
const abortError = () => new DOMException('Windows native HTTP request aborted', 'AbortError');
/** Explicit per-process override, checked before the Windows system proxy. */
const PROXY_ENV = 'DSH_NATIVE_PROXY';
const PROXY_PROTOCOLS = ['http:', 'https:', 'socks5:', 'socks5h:'];
const INTERNET_SETTINGS = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings';
function validProxy(value) {
    if (!value)
        return undefined;
    try {
        const url = new URL(value);
        return PROXY_PROTOCOLS.includes(url.protocol) && !!url.hostname ? url.href.replace(/\/$/, '') : undefined;
    }
    catch {
        return undefined;
    }
}
/**
 * Loopback, link-local and private hosts never use a proxy. This matches the
 * official client, whose own loopback captures go direct, and keeps the offline
 * loopback suite meaningful. Only globally routable destinations consult the proxy.
 */
export function bypassesProxy(host) {
    const name = host.trim().toLowerCase().replace(/^\[|\]$/g, '');
    if (name === 'localhost' || name.endsWith('.localhost') || name === '::1' || name === '0.0.0.0')
        return true;
    const octets = name.split('.').map(Number);
    if (octets.length === 4 && octets.every(octet => Number.isInteger(octet) && octet >= 0 && octet <= 255)) {
        const [a, b] = octets;
        return a === 127 || a === 10 || a === 0 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254);
    }
    return false;
}
/** Reads the WinINET proxy for the current user; returns undefined unless it is a fixed server. */
function systemProxy() {
    if (process.platform !== 'win32')
        return undefined;
    try {
        const query = (value) => spawnSync('reg', ['query', INTERNET_SETTINGS, '/v', value], { encoding: 'utf8', windowsHide: true }).stdout ?? '';
        // `reg query` prints "<name>    REG_DWORD    0x1"; the type token sits between name and value.
        if (!/ProxyEnable\s+REG_DWORD\s+0x1\b/.test(query('ProxyEnable')))
            return undefined;
        const server = query('ProxyServer').match(/ProxyServer\s+REG_SZ\s+(.+)/)?.[1]?.trim();
        // WinINET also accepts "http=host:port;https=host:port" per-protocol maps; only a single fixed server is honored.
        if (!server || /[*=;<>\s]/.test(server))
            return undefined;
        return validProxy(server.includes('://') ? server : 'http://' + server);
    }
    catch {
        return undefined;
    }
}
/**
 * Proxy decision for the native sender. Precedence: explicit option, DSH_NATIVE_PROXY,
 * then the Windows system proxy when it is a fixed server. HTTP(S)_PROXY environment
 * variables are ignored on purpose: they route the host's Node fetch, not this sender.
 */
export function resolveNativeProxy(options = {}, host = '') {
    const explicit = validProxy(options.proxy?.());
    if (explicit)
        return bypassesProxy(host) ? undefined : explicit;
    const override = validProxy(process.env[PROXY_ENV]);
    if (override)
        return bypassesProxy(host) ? undefined : override;
    if (bypassesProxy(host))
        return undefined;
    return systemProxy();
}
function withoutHopHeaders(headers) {
    const result = new Headers(headers);
    const nominated = (headers.get('connection') ?? '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
    for (const name of [...HOP_HEADERS, ...nominated])
        result.delete(name);
    return result;
}
function childEnvironment() {
    // Do not inherit API keys, proxy credentials, PowerShell profiles or .NET knobs.
    const allowed = new Set(['systemroot', 'windir', 'path', 'pathext', 'temp', 'tmp', 'programfiles', 'programfiles(x86)', 'programw6432']);
    return Object.fromEntries(Object.entries(process.env).filter(([name]) => allowed.has(name.toLowerCase())));
}
async function uploadBytes(request) {
    if (request.signal.aborted)
        throw abortError();
    if (!request.body)
        return null;
    const reader = request.body.getReader();
    const chunks = [];
    const abort = () => { void reader.cancel().catch(() => { }); };
    request.signal.addEventListener('abort', abort, { once: true });
    try {
        while (true) {
            if (request.signal.aborted)
                throw abortError();
            const { done, value } = await reader.read();
            if (request.signal.aborted)
                throw abortError();
            if (done)
                return Buffer.concat(chunks);
            chunks.push(Buffer.from(value));
        }
    }
    catch {
        if (request.signal.aborted)
            throw abortError();
        throw new TypeError('Windows native HTTP request body could not be read');
    }
    finally {
        request.signal.removeEventListener('abort', abort);
        reader.releaseLock();
    }
}
/** One header frame and at most one demanded chunk may be queued. */
class NativeFrames {
    fail;
    buffer = '';
    decoder = new StringDecoder('utf8');
    queue = [];
    waiting;
    ended = false;
    error;
    constructor(child, fail) {
        this.fail = fail;
        child.stdout.on('data', (value) => {
            if (this.error)
                return;
            this.buffer += this.decoder.write(value);
            if (Buffer.byteLength(this.buffer) > MAX_FRAME_BYTES) {
                this.fail(networkError());
                return;
            }
            let newline = this.buffer.indexOf('\n');
            while (newline !== -1) {
                const line = this.buffer.slice(0, newline).replace(/\r$/, '');
                this.buffer = this.buffer.slice(newline + 1);
                if (this.waiting) {
                    const waiting = this.waiting;
                    this.waiting = undefined;
                    waiting.resolve(line);
                }
                else
                    this.queue.push(line);
                if (this.queue.length > 2) {
                    this.fail(networkError());
                    return;
                }
                newline = this.buffer.indexOf('\n');
            }
        });
        child.stdout.on('end', () => {
            this.buffer += this.decoder.end();
            this.ended = true;
            if (this.waiting) {
                const waiting = this.waiting;
                this.waiting = undefined;
                waiting.reject(networkError());
            }
        });
    }
    abort(error) {
        this.error = error;
        this.queue.length = 0;
        if (this.waiting) {
            const waiting = this.waiting;
            this.waiting = undefined;
            waiting.reject(error);
        }
    }
    async read() {
        if (this.error)
            throw this.error;
        let line;
        if (this.queue.length)
            line = this.queue.shift();
        else if (this.ended)
            throw networkError();
        else
            line = await new Promise((resolve, reject) => { this.waiting = { resolve, reject }; });
        try {
            const frame = JSON.parse(line);
            if (!frame || typeof frame !== 'object' || Array.isArray(frame))
                throw networkError();
            return frame;
        }
        catch {
            throw networkError();
        }
    }
}
/**
 * Opt-in Windows/SChannel egress. This is deliberately not a fallback to fetch.
 * URL/auth/body are sent only through stdin, never argv, stderr or error text.
 * One owned PowerShell 7 process sends one application request with TLS 1.2,
 * HTTP/1.1 exact, no cookies/redirects, and no application retry loop. The proxy
 * address is resolved by the caller and arrives on stdin too; without one, egress is direct.
 * Its ClientHello matched official Windows Codex 0.178.0 in a local capture;
 * other OS policies, destinations, SNI and connection reuse are not guaranteed.
 * Responses are pull-driven and gzip/deflate/br/zstd are decoded in Node.
 * Uploads are buffered; callers must provide their timeout through signal.
 */
export function createWindowsNativeFetch(options = {}) {
    const spawnChild = options.spawn ?? ((command, args, settings) => spawn(command, args, settings));
    const executable = options.executable ?? 'pwsh.exe';
    const encodedHelper = Buffer.from(windowsNativeHelper, 'utf16le').toString('base64');
    return async (input, init) => {
        let request;
        let url;
        try {
            url = new URL(input instanceof Request ? input.url : String(input));
            if (!['http:', 'https:'].includes(url.protocol) || url.href.slice(url.protocol.length + 2).split('/')[0].includes('@'))
                throw networkError();
            request = new Request(input, init);
        }
        catch {
            throw new TypeError('Invalid Windows native HTTP request');
        }
        if (request.signal.aborted)
            throw abortError();
        if ((options.platform ?? process.platform) !== 'win32')
            throw new TypeError('Windows native HTTP transport is unavailable');
        const body = await uploadBytes(request);
        if (request.signal.aborted)
            throw abortError();
        const headers = withoutHopHeaders(request.headers);
        headers.delete('host');
        headers.delete('content-length');
        if (!headers.has('accept-encoding'))
            headers.set('accept-encoding', 'identity');
        return new Promise((resolve, reject) => {
            let child;
            let frames;
            const streams = [];
            let controller;
            let headersDelivered = false;
            let terminal = false;
            const cleanup = () => request.signal.removeEventListener('abort', onAbort);
            const destroy = () => {
                for (const stream of streams)
                    stream.destroy();
                child?.stdin.destroy();
                child?.stdout.destroy();
                child?.stderr.destroy();
                child?.kill();
            };
            const fail = (error) => {
                if (terminal)
                    return;
                terminal = true;
                cleanup();
                frames?.abort(error);
                destroy();
                if (headersDelivered)
                    controller?.error(error);
                else
                    reject(error);
            };
            const finish = () => {
                if (terminal)
                    return;
                terminal = true;
                cleanup();
                frames?.abort(networkError());
                destroy();
            };
            const onAbort = () => fail(abortError());
            request.signal.addEventListener('abort', onAbort, { once: true });
            const write = (line) => {
                child.stdin.write(line + '\n', error => { if (error)
                    fail(networkError()); });
            };
            try {
                child = spawnChild(executable, ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', encodedHelper], { stdio: 'pipe', windowsHide: true, env: childEnvironment() });
                frames = new NativeFrames(child, fail);
                child.on('error', () => fail(networkError()));
                child.stdin.on('error', () => fail(networkError()));
                child.stdout.on('error', () => fail(networkError()));
                child.stderr.on('error', () => fail(networkError()));
                // The helper catches request errors; engine diagnostics are drained, not exposed.
                child.stderr.resume();
                if (request.signal.aborted) {
                    onAbort();
                    return;
                }
                write(JSON.stringify({
                    url: url.href, method: request.method,
                    headers: Array.from(headers, ([name, value]) => ({ name, value })),
                    body: body === null ? null : body.toString('base64'),
                    proxy: resolveNativeProxy(options, url.hostname) ?? null,
                }));
                void (async () => {
                    try {
                        const head = await frames.read();
                        if (terminal)
                            return;
                        if (head.kind !== 'head' || !Number.isInteger(head.status) || Number(head.status) < 200 || Number(head.status) > 599 || typeof head.statusText !== 'string' || !Array.isArray(head.headers))
                            throw networkError();
                        const status = Number(head.status);
                        if (request.redirect === 'error' && REDIRECTS.has(status)) {
                            fail(new TypeError('Windows native HTTP redirect refused'));
                            return;
                        }
                        const received = new Headers();
                        for (const value of head.headers) {
                            if (!value || typeof value !== 'object' || typeof value.name !== 'string' || typeof value.value !== 'string')
                                throw networkError();
                            received.append(value.name, value.value);
                        }
                        const responseHeaders = withoutHopHeaders(received);
                        const noBody = request.method === 'HEAD' || [204, 205, 304].includes(status);
                        const encodings = noBody ? [] : (responseHeaders.get('content-encoding') ?? '').split(',').map(value => value.trim().toLowerCase()).filter(value => value && value !== 'identity');
                        for (const encoding of encodings)
                            if (!['gzip', 'x-gzip', 'deflate', 'br', 'zstd'].includes(encoding))
                                throw networkError();
                        if (encodings.length) {
                            responseHeaders.delete('content-encoding');
                            responseHeaders.delete('content-length');
                        }
                        async function* readRaw() {
                            while (!terminal) {
                                write('{"kind":"next"}');
                                const frame = await frames.read();
                                if (terminal)
                                    return;
                                if (frame.kind === 'end')
                                    return;
                                if (frame.kind !== 'chunk' || typeof frame.data !== 'string' || !frame.data.length || frame.data.length > Math.ceil(MAX_CHUNK_BYTES / 3) * 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(frame.data))
                                    throw networkError();
                                const bytes = Buffer.from(frame.data, 'base64');
                                if (!bytes.length || bytes.length > MAX_CHUNK_BYTES)
                                    throw networkError();
                                yield bytes;
                            }
                        }
                        let iterator;
                        const nextChunk = () => {
                            if (!iterator) {
                                // Do not send even the first next command until the web consumer pulls.
                                let source = Readable.from(readRaw(), { objectMode: false, highWaterMark: MAX_CHUNK_BYTES });
                                source.on('error', () => fail(networkError()));
                                streams.push(source);
                                for (const encoding of [...encodings].reverse()) {
                                    const decoder = encoding === 'gzip' || encoding === 'x-gzip' ? createGunzip() : encoding === 'deflate' ? createInflate() : encoding === 'br' ? createBrotliDecompress() : createZstdDecompress();
                                    decoder.on('error', () => fail(networkError()));
                                    streams.push(decoder);
                                    source = source.pipe(decoder);
                                }
                                iterator = source[Symbol.asyncIterator]();
                            }
                            return iterator.next();
                        };
                        const stream = noBody ? null : new ReadableStream({
                            start(value) { controller = value; },
                            async pull(value) {
                                if (terminal)
                                    return;
                                try {
                                    const next = await nextChunk();
                                    if (terminal)
                                        return;
                                    if (next.done) {
                                        finish();
                                        value.close();
                                    }
                                    else
                                        value.enqueue(new Uint8Array(next.value));
                                }
                                catch {
                                    fail(request.signal.aborted ? abortError() : networkError());
                                }
                            },
                            cancel() { finish(); },
                        }, { highWaterMark: 0 });
                        const response = new Response(stream, { status, statusText: head.statusText, headers: responseHeaders });
                        Object.defineProperty(response, 'url', { value: url.href });
                        headersDelivered = true;
                        resolve(response);
                        if (noBody)
                            finish();
                    }
                    catch {
                        fail(request.signal.aborted ? abortError() : networkError());
                    }
                })();
            }
            catch {
                fail(networkError());
            }
        });
    };
}
export const windowsNativeFetch = createWindowsNativeFetch();
