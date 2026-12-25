import { AsyncLocalStorage } from 'node:async_hooks';
import { transformRequest } from '../core/transform.js';
import { bridgeResponse } from './response.js';
import { directFetch } from './direct-fetch.js';
import { windowsNativeFetch } from './windows-native-fetch.js';
import { observeHttpError } from './http-error.js';
import type { CacheOutcome, JsonObject, ListenerEntry, ProviderRule, RequestIdentity, TransformContext, TransformResult, WireProtocol } from '../types.js';
import { UsageCollector, type UsageObservation } from './usage.js';

export interface TransportAttempt { complete(observation: UsageObservation, outcome?: CacheOutcome): void }

export interface TransportScope {
  identity: Omit<RequestIdentity, 'url' | 'protocol'>;
  rule: ProviderRule;
  deviceId: string;
  accountId: string;
  baseUrl?: string;
  record: (result: TransformResult, context: TransformContext) => ListenerEntry | undefined;
  /** Passive accounting observes the transformed wire request and never changes it. */
  observe?: (result: TransformResult, context: TransformContext) => TransportAttempt;
  onError: (code: string) => void;
}
interface Registry {
  storage: AsyncLocalStorage<TransportScope>;
  original: typeof fetch;
  direct: typeof fetch;
  native: typeof fetch;
  wrapped: typeof fetch;
  leases: number;
}
const key = Symbol.for('dsh-mimic.transport.v1');
const shared = globalThis as typeof globalThis & { [key: symbol]: unknown };
const maxBodyBytes = 16 * 1024 * 1024;
const bodyTooLarge = () => Object.assign(new Error('Generation body exceeds 16 MiB.'), { code: 'BODY_TOO_LARGE' });
const bodyAborted = () => new DOMException('Generation body read aborted', 'AbortError');
async function readGenerationStream(stream: ReadableStream<Uint8Array> | null, signal?: AbortSignal | null): Promise<string> {
  if (signal?.aborted) throw bodyAborted();
  if (!stream) return '';
  const reader = stream.getReader(), chunks: Uint8Array[] = [];
  let size = 0, rejectAbort!: (error: Error) => void;
  const interrupted = new Promise<never>((_resolve, reject) => { rejectAbort = reject; });
  const cancel = () => { void reader.cancel().catch(() => {}); };
  const abort = () => { cancel(); rejectAbort(bodyAborted()); };
  signal?.addEventListener('abort', abort, { once: true });
  try {
    while (true) {
      const { done, value } = await Promise.race([reader.read(), interrupted]);
      if (signal?.aborted) throw bodyAborted();
      if (done) return new TextDecoder().decode(Buffer.concat(chunks, size));
      size += value.byteLength;
      if (size > maxBodyBytes) { cancel(); throw bodyTooLarge(); }
      chunks.push(value);
    }
  } finally {
    signal?.removeEventListener('abort', abort);
    // Cancelling one Request.clone() tee branch can wait for the original; never await it.
    try { reader.releaseLock(); } catch { /* a pending cancellation owns the final read */ }
  }
}
export function detectProtocol(url: string): WireProtocol | undefined {
  const path = new URL(url).pathname.replace(/\/+$/, '');
  if (/\/v1internal:streamGenerateContent$/.test(path)) return 'gemini-generate-content';
  if (/\/models\/[^/]+:(?:streamG|g)enerateContent$/.test(path)) return 'gemini-generate-content';
  if (/\/chat\/completions$/.test(path)) return 'openai-chat-completions';
  if (/\/responses$/.test(path)) return 'openai-responses';
  if (/\/messages$/.test(path)) return 'anthropic-messages';
  return undefined;
}
function matchesBase(url: string, base?: string): boolean {
  if (!base) return true;
  try {
    const a = new URL(url), b = new URL(base);
    const prefix = b.pathname.replace(/\/+$/, '');
    return a.origin === b.origin && (prefix === '' || prefix === '/' || a.pathname === prefix || a.pathname.startsWith(prefix + '/'));
  } catch { return false; }
}
interface ResolvedRoute { url: string; allowed: boolean }
function loopback(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host === '::1') return true;
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  return !!ipv4 && Number(ipv4[1]) === 127 && ipv4.slice(2).every(part => Number(part) <= 255);
}
function routeError(code: string): Error { return Object.assign(new Error('Request route is not a configured upstream.'), { code }); }
function resolveRoute(url: string, base?: string): ResolvedRoute {
  const incoming = new URL(url);
  if (!incoming.pathname.startsWith('/bili/')) return { url, allowed: matchesBase(url, base) };
  if (!['http:', 'https:'].includes(incoming.protocol) || !loopback(incoming.hostname)) throw routeError('UNSAFE_PROXY_URL');
  if (!base) throw routeError('UPSTREAM_URL_UNCONFIGURED');
  if (incoming.hash) throw routeError('UNSAFE_PROXY_URL');
  const embedded = incoming.pathname.slice('/bili/'.length);
  if (!embedded.startsWith('https://')) throw routeError('UNSAFE_PROXY_URL');
  let upstream: URL;
  try { upstream = new URL(embedded + incoming.search); } catch { throw routeError('UNSAFE_PROXY_URL'); }
  if (upstream.protocol !== 'https:' || upstream.username || upstream.password || !matchesBase(upstream.toString(), base)) throw routeError('UPSTREAM_URL_MISMATCH');
  return { url: upstream.toString(), allowed: true };
}
function errorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') return error.code.slice(0, 80);
  return error instanceof SyntaxError ? 'INVALID_JSON_BODY' : 'REQUEST_TRANSFORM_FAILED';
}
const emptyObservation = (state: UsageObservation['state'] = 'incomplete'): UsageObservation => ({ state, malformed: false, limitExceeded: false });
function safelyComplete(attempt: TransportAttempt | undefined, observation: UsageObservation, outcome?: CacheOutcome): void {
  try { attempt?.complete(observation, outcome); } catch { /* accounting never fails a generation */ }
}
/** Read through the caller's stream: preserve bytes, cancellation and backpressure without a tee queue. */
function observeResponse(response: Response, result: TransformResult, attempt: TransportAttempt | undefined, signal?: AbortSignal | null, entry?: ListenerEntry): Response {
  let collector: UsageCollector;
  try { collector = new UsageCollector(result.targetProtocol, response.headers.get('content-type') ?? undefined); }
  catch { safelyComplete(attempt, { ...emptyObservation(), malformed: true }); return response; }
  let broken = false, finished = false;
  const finish = (outcome?: CacheOutcome, closing = false) => {
    if (finished) return;
    finished = true;
    signal?.removeEventListener('abort', aborted);
    let observation: UsageObservation;
    try { observation = collector.finish(); } catch { observation = { ...emptyObservation(), malformed: true }; }
    if (broken) observation = { ...observation, malformed: true };
    // Optional listener diagnostics are enums/counters only, collected while the caller reads.
    // No tee, eager read, response content or arbitrary upstream string is retained.
    if (entry) {
      try {
        entry.response = { ...collector.diagnostics(),
          state: outcome === 'stream-error' ? 'failed' : outcome === 'cancelled' || closing && !collector.terminal ? 'cancelled' : observation.state,
          malformed: observation.malformed, limitExceeded: observation.limitExceeded,
          ...(outcome === 'stream-error' ? { bodyReadError: true } : {}),
        };
        if (outcome === 'stream-error' && !entry.error) entry.error = 'UPSTREAM_BODY_READ_FAILED';
      } catch { /* diagnostic metadata must never fail a generation */ }
    }
    safelyComplete(attempt, observation, outcome ?? (!response.ok ? 'http-error' : closing && !collector.terminal ? 'cancelled' : undefined));
  };
  const aborted = () => finish('cancelled');
  if (signal?.aborted) aborted();
  else signal?.addEventListener('abort', aborted, { once: true });
  if (!response.body) { finish(); return response; }
  const reader = response.body.getReader();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const chunk = await reader.read();
        if (chunk.done) { finish(); reader.releaseLock(); controller.close(); return; }
        if (!finished && !broken) { try { collector.push(chunk.value); } catch { broken = true; } }
        controller.enqueue(chunk.value);
      } catch (error) {
        finish(signal?.aborted || error instanceof Error && error.name === 'AbortError' ? 'cancelled' : 'stream-error');
        try { reader.releaseLock(); } catch { /* the native reader may already have released */ }
        controller.error(error);
      }
    },
    async cancel(reason) {
      // The existing protocol bridge cancels its reader after a terminal event.
      // Preserve that outcome; only an unfinished caller cancellation is cancelled.
      finish(undefined, true);
      try { await reader.cancel(reason); } finally { try { reader.releaseLock(); } catch { /* already released */ } }
    },
  }, { highWaterMark: 0 });
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
}
async function intercept(registry: Registry, scope: TransportScope, input: Parameters<typeof fetch>[0], init?: RequestInit): Promise<Response> {
  const request = input instanceof Request ? input : undefined;
  const url = request?.url ?? String(input);
  const method = init?.method ?? request?.method ?? 'GET';
  // Disabled/unselected models and non-generation calls retain the exact native path.
  if (scope.rule.client === 'none' || scope.rule.modelIds?.length && !scope.rule.modelIds.includes(scope.identity.modelId)) return registry.original(input, init);
  let protocol: WireProtocol | undefined;
  try { protocol = detectProtocol(url); } catch { return registry.original(input, init); }
  if (method.toUpperCase() !== 'POST' || !protocol) return registry.original(input, init);
  const base = scope.baseUrl ?? scope.rule.baseUrl;
  let route: ResolvedRoute;
  try { route = resolveRoute(url, base); } catch (error) {
    try { scope.onError(errorCode(error)); } catch { /* reporting must not mask a rejected route */ }
    throw error;
  }
  if (!route.allowed) return registry.original(input, init);
  protocol = detectProtocol(route.url);
  if (!protocol) return registry.original(input, init);
  let entry: ListenerEntry | undefined;
  let attempt: TransportAttempt | undefined;
  try {
    const signal = init?.signal !== undefined ? init.signal : request?.signal;
    let raw: string;
    if (typeof init?.body === 'string') raw = init.body;
    else if (init?.body instanceof Uint8Array || init?.body instanceof ArrayBuffer) {
      if (init.body.byteLength > maxBodyBytes) throw bodyTooLarge();
      raw = new TextDecoder().decode(init.body);
    }
    else if (init?.body instanceof Blob) {
      if (init.body.size > maxBodyBytes) throw bodyTooLarge();
      raw = await readGenerationStream(init.body.stream(), signal);
    }
    else if (init?.body == null && request) raw = await readGenerationStream(request.clone().body, signal);
    else throw Object.assign(new Error('Only JSON generation bodies are supported.'), { code: 'NON_JSON_GENERATION_BODY' });
    if (Buffer.byteLength(raw, 'utf8') > maxBodyBytes) throw bodyTooLarge();
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Generation body must be a JSON object.'), { code: 'INVALID_JSON_BODY' });
    const headers = new Headers(init?.headers !== undefined ? init.headers : request?.headers);
    const context: TransformContext = { identity: { ...scope.identity, url: route.url, protocol }, rule: scope.rule, deviceId: scope.deviceId, accountId: scope.accountId };
    const result = transformRequest({ url: route.url, method, headers, body: body as JsonObject }, context);
    if (!result.changed) return registry.original(input, init);
    // Nothing is sent until BOTH transformations have completed successfully.
    const outgoing: RequestInit = {
      ...(request ? { method: request.method, signal: request.signal, credentials: request.credentials, redirect: request.redirect, cache: request.cache, mode: request.mode, referrer: request.referrer, referrerPolicy: request.referrerPolicy, integrity: request.integrity, keepalive: request.keepalive } : {}),
      ...init, method, headers: result.headers, body: JSON.stringify(result.body),
    };
    result.headers.delete('content-length'); result.headers.delete('transfer-encoding');
    entry = scope.record(result, context);
    try { attempt = scope.observe?.(result, context); } catch { /* diagnostic failures are isolated */ }
    // Selecting the observed TUI profile also selects native Windows TLS/HTTP egress.
    // Never silently downgrade a native failure to Node's different fingerprint.
    const sender = (result.profile === 'codex-tui/0.178.0' || result.profile === 'codex-tui/0.179.0') ? registry.native ?? windowsNativeFetch : registry.direct;
    const response = await sender(result.url, outgoing);
    if (entry) entry.status = response.status;
    // Error details are opt-in, bounded and redacted; observing never pulls ahead or retries.
    const recorded = entry;
    const observed = recorded && !response.ok ? observeHttpError(response, result, summary => {
      recorded.error = 'UPSTREAM_HTTP_ERROR ' + JSON.stringify(summary);
    }) : response;
    return bridgeResponse(attempt || recorded ? observeResponse(observed, result, attempt, outgoing.signal, recorded) : observed, result);
  } catch (error) {
    safelyComplete(attempt, emptyObservation('failed'), init?.signal?.aborted || request?.signal.aborted || error instanceof Error && error.name === 'AbortError' ? 'cancelled' : 'stream-error');
    const code = errorCode(error);
    if (entry) entry.error = code;
    scope.onError(code);
    throw error;
  }
}
export interface TransportLease {
  run<T>(scope: TransportScope, fn: () => T): T;
  bind<T>(scope: TransportScope, factory: () => AsyncIterable<T>): AsyncIterable<T>;
  bypass<T>(factory: () => AsyncIterable<T>): AsyncIterable<T>;
  release(): void;
  active(): boolean;
  registrations(): number;
}
/** The first active lease selects direct egress; injecting a sender is for offline fixtures only. */
export function installTransport(transport: typeof fetch = directFetch, nativeTransport: typeof fetch = windowsNativeFetch): TransportLease {
  let registry = shared[key] as Registry | undefined;
  if (!registry) {
    const original = globalThis.fetch;
    if (typeof original !== 'function') throw new Error('DSH Node runtime has no global fetch.');
    const storage = new AsyncLocalStorage<TransportScope>();
    const created: Registry = { original, direct: transport, native: nativeTransport, storage, leases: 0, wrapped: original };
    created.wrapped = ((input, init) => { const scope = storage.getStore(); return scope ? intercept(created, scope, input, init) : original(input, init); }) as typeof fetch;
    globalThis.fetch = created.wrapped; shared[key] = created; registry = created;
  }
  const r = registry; r.leases++;
  let released = false;
  function bindFactory<T>(run: <R>(fn: () => R) => R, factory: () => AsyncIterable<T>): AsyncIterable<T> {
    const source = run(factory);
    return { [Symbol.asyncIterator]() {
      const iterator = run(() => source[Symbol.asyncIterator]());
      return {
        next: (...args: [] | [unknown]) => run(() => iterator.next(...args)),
        return: (value?: T) => run(() => iterator.return ? iterator.return(value) : Promise.resolve({ done: true as const, value })),
        throw: (error?: unknown) => run(() => iterator.throw ? iterator.throw(error) : Promise.reject(error)),
      } as AsyncIterator<T>;
    } };
  }
  return {
    run: (scope, fn) => r.storage.run(scope, fn),
    bind<T>(scope: TransportScope, factory: () => AsyncIterable<T>): AsyncIterable<T> {
      return bindFactory(fn => r.storage.run(scope, fn), factory);
    },
    bypass<T>(factory: () => AsyncIterable<T>): AsyncIterable<T> {
      // Fast path returns the exact native iterable; nested None calls shed their parent's scope.
      return r.storage.getStore() ? bindFactory(fn => r.storage.exit(fn), factory) : factory();
    },
    active: () => !released && r.leases > 0,
    registrations: () => r.leases,
    release() { if (released) return; released = true; if (--r.leases === 0) { if (globalThis.fetch === r.wrapped) globalThis.fetch = r.original; delete shared[key]; } },
  };
}
