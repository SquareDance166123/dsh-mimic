import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { createBrotliDecompress, createGunzip, createInflate, createZstdDecompress } from 'node:zlib';
const HOP_HEADERS = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'proxy-connection', 'te', 'trailer', 'transfer-encoding', 'upgrade'];
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const networkError = () => new TypeError('Direct HTTP request failed');
const abortError = () => new DOMException('Direct HTTP request aborted', 'AbortError');
function withoutHopHeaders(headers) {
    const result = new Headers(headers);
    const nominated = (headers.get('connection') ?? '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
    for (const name of [...HOP_HEADERS, ...nominated])
        result.delete(name);
    return result;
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
        throw new TypeError('Direct HTTP request body could not be read');
    }
    finally {
        request.signal.removeEventListener('abort', abort);
        reader.releaseLock();
    }
}
/**
 * Plugin-owned HTTP(S) egress. Never calls globalThis.fetch or host dispatchers.
 * Accepts Fetch inputs; uploads are buffered to calculate an exact byte length.
 * Responses (including SSE and gzip/deflate/br/zstd) remain pull-driven streams.
 * Redirects are NEVER followed, including redirect: 'follow' (the default):
 * manual/follow return the 3xx unchanged; redirect: 'error' rejects. This keeps
 * credentials at the explicitly selected origin. No cookie jar, proxy, cache,
 * retry, browser CORS or host-fetch fallback is used. Only http(s) URLs without
 * embedded credentials are accepted. Callers own timeout policy via signal.
 */
export const directFetch = async (input, init) => {
    let request;
    let url;
    try {
        url = new URL(input instanceof Request ? input.url : String(input));
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
            throw new TypeError('Invalid direct HTTP endpoint');
        }
        request = new Request(input, init);
    }
    catch {
        throw new TypeError('Invalid direct HTTP request');
    }
    const body = await uploadBytes(request);
    if (request.signal.aborted)
        throw abortError();
    const headers = withoutHopHeaders(request.headers);
    headers.delete('host');
    headers.delete('content-length');
    if (body !== null)
        headers.set('content-length', String(body.byteLength));
    if (!headers.has('accept-encoding'))
        headers.set('accept-encoding', 'identity');
    return new Promise((resolve, reject) => {
        let outgoing;
        let incoming;
        const streams = [];
        let controller;
        let headersDelivered = false;
        let terminal = false;
        const cleanup = () => request.signal.removeEventListener('abort', onAbort);
        const destroy = () => {
            for (const stream of streams)
                stream.destroy();
            incoming?.destroy();
            outgoing?.destroy();
        };
        const fail = (error) => {
            if (terminal)
                return;
            terminal = true;
            cleanup();
            destroy();
            if (headersDelivered)
                controller?.error(error);
            else
                reject(error);
        };
        const onAbort = () => fail(abortError());
        request.signal.addEventListener('abort', onAbort, { once: true });
        try {
            outgoing = (url.protocol === 'https:' ? httpsRequest : httpRequest)(url, {
                method: request.method, headers: Object.fromEntries(headers), agent: false,
            }, message => {
                incoming = message;
                message.on('error', () => fail(networkError()));
                message.on('aborted', () => fail(networkError()));
                if (terminal) {
                    message.destroy();
                    return;
                }
                try {
                    const status = message.statusCode ?? 0;
                    if (request.redirect === 'error' && REDIRECTS.has(status)) {
                        fail(new TypeError('Direct HTTP redirect refused'));
                        return;
                    }
                    const received = new Headers();
                    for (let i = 0; i < message.rawHeaders.length; i += 2)
                        received.append(message.rawHeaders[i], message.rawHeaders[i + 1]);
                    const responseHeaders = withoutHopHeaders(received);
                    const noBody = request.method === 'HEAD' || [204, 205, 304].includes(status);
                    let source = message;
                    if (!noBody) {
                        const encodings = (responseHeaders.get('content-encoding') ?? '').split(',').map(value => value.trim().toLowerCase()).filter(value => value && value !== 'identity');
                        for (const encoding of encodings.reverse()) {
                            const decoder = encoding === 'gzip' || encoding === 'x-gzip' ? createGunzip()
                                : encoding === 'deflate' ? createInflate()
                                    : encoding === 'br' ? createBrotliDecompress()
                                        : encoding === 'zstd' ? createZstdDecompress() : null;
                            if (!decoder)
                                throw new TypeError('Unsupported direct HTTP content encoding');
                            decoder.on('error', () => fail(networkError()));
                            streams.push(decoder);
                            source = source.pipe(decoder);
                        }
                        if (encodings.length) {
                            responseHeaders.delete('content-encoding');
                            responseHeaders.delete('content-length');
                        }
                    }
                    const iterator = noBody ? null : source[Symbol.asyncIterator]();
                    const stream = noBody ? null : new ReadableStream({
                        start(value) { controller = value; },
                        async pull(value) {
                            if (terminal)
                                return;
                            try {
                                const next = await iterator.next();
                                if (terminal)
                                    return;
                                if (next.done) {
                                    terminal = true;
                                    cleanup();
                                    value.close();
                                }
                                else
                                    value.enqueue(new Uint8Array(next.value));
                            }
                            catch {
                                fail(request.signal.aborted ? abortError() : networkError());
                            }
                        },
                        cancel() { if (!terminal) {
                            terminal = true;
                            cleanup();
                            destroy();
                        } },
                    }, { highWaterMark: 0 });
                    const response = new Response(stream, { status, statusText: message.statusMessage, headers: responseHeaders });
                    // Native Response construction does not populate the network URL.
                    Object.defineProperty(response, 'url', { value: url.href });
                    headersDelivered = true;
                    resolve(response);
                    if (noBody) {
                        terminal = true;
                        cleanup();
                        destroy();
                    }
                }
                catch {
                    fail(networkError());
                }
            });
            outgoing.on('error', () => fail(networkError()));
            outgoing.on('upgrade', (_message, socket) => { socket.destroy(); fail(networkError()); });
            if (request.signal.aborted)
                onAbort();
            else
                outgoing.end(body);
        }
        catch {
            fail(networkError());
        }
    });
};
