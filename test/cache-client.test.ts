import test from 'node:test';
import assert from 'node:assert/strict';
import { CacheMetrics } from '../src/host/metrics.js';
import { PrefixDiagnostics } from '../src/host/diagnostics.js';
import { defaultConfig, publicConfig } from '../src/host/config.js';
import { createPanelApi, projectPanelState } from '../src/client/model.js';
import { cacheDimensionKey, combineCounters, fillHourly, projectCacheDiagnostics, projectCacheReport, selectHourly, selectSamples, tokenBreakdown, validCacheDiagnostics, validCacheReport } from '../src/client/cache-model.js';
import type { CacheCounters, CacheDiagnosticEntry, CacheDiagnosticsState, CacheReport, PanelState, TransformContext, TransformResult } from '../src/types.js';

const sessionTag = 's-' + 'a'.repeat(24);
function metrics(): CacheMetrics {
  const result = new CacheMetrics(() => 1700000000000);
  const ticket = result.begin({ providerId: 'p', modelId: 'model-a', profile: 'codex-cli/0.107.0', protocol: 'openai-responses', sessionTag, sessionSource: 'host' });
  ticket.complete({ state: 'complete', malformed: false, limitExceeded: false, sample: { prompt: 100, cached: 90, written: 0, cacheReported: true } });
  return result;
}
function entry(): CacheDiagnosticEntry {
  const fingerprint = { tag: 'h-' + 'b'.repeat(24), chars: 15 };
  return { id: 'd-1', time: '2023-11-14T22:13:20.000Z', providerId: 'p', modelId: 'model-a', profile: 'codex-cli/0.107.0', protocol: 'openai-responses', sessionTag, sessionSource: 'host', attempt: 1,
    cacheKeyTag: 'k-' + 'c'.repeat(24), change: 'append', changed: ['append'], messages: 3, previousMessages: 2, sharedMessages: 2, comparable: true,
    system: { ...fingerprint }, tools: { ...fingerprint }, parameters: { ...fingerprint }, outcome: 'success', promptTokens: 100, cachedTokens: 90, writtenTokens: 0, cacheReported: true, hitRate: 0.9 };
}
function diagnostics(): CacheDiagnosticsState { return { enabled: true, maxEntries: 100, maxSessions: 64, keyScope: 'runtime', entries: [entry()] }; }
function panel(): PanelState {
  return { config: publicConfig(defaultConfig()), providers: [], profiles: [], entries: [], runtime: { transport: 'active', detail: 'fixture', registrations: 1, cacheReport: metrics().report(), cacheDiagnostics: diagnostics() } };
}

test('cache client accepts bounded reports produced by the host and retains unknown separately from zero', () => {
  const m = metrics();
  m.begin({ providerId: 'unknown', modelId: 'm', profile: 'p', protocol: 'openai-responses', sessionTag, sessionSource: 'host' })
    .complete({ state: 'complete', malformed: false, limitExceeded: false, sample: { prompt: 20, cached: 0, written: 0, cacheReported: false } });
  const report = m.report();
  assert.equal(validCacheReport(report), true);
  const unknown = projectCacheReport(report).providers.find(p => p.providerId === 'unknown')!.lifetime;
  assert.equal(unknown.hitRate, null); assert.equal(unknown.unknownCacheRequests, 1); assert.equal(unknown.cacheReportedRequests, 0);
});

test('cache panel RPC accepts host-generated Gemini reports and diagnostics', async () => {
  const protocol = 'gemini-generate-content', profile = 'antigravity-fixture';
  const url = 'https://relay.invalid/v1beta/models/gemini-test:generateContent';
  const context: TransformContext = { identity: { providerId: 'gemini', modelId: 'gemini-test', sessionId: 'gemini-session-fixture', requestId: 'gemini-request-fixture', url, protocol },
    rule: { client: 'antigravity', profile }, deviceId: 'device-fixture', accountId: 'account-fixture' };
  const result: TransformResult = { url, method: 'POST', headers: new Headers(), body: { contents: [{ role: 'user', parts: [{ text: 'fixture' }] }] },
    changed: true, originalProtocol: protocol, targetProtocol: protocol, toolNames: {}, profile };
  const hostDiagnostics = new PrefixDiagnostics();
  const observed = hostDiagnostics.observe(result, context, { sessionSource: 'host' });
  assert.ok(observed);
  hostDiagnostics.complete(observed.id, { outcome: 'success', promptTokens: 100, cachedTokens: 90, writtenTokens: 0, cacheReported: true, hitRate: 0.9 });
  const hostMetrics = new CacheMetrics(() => 1700000000000);
  hostMetrics.begin({ providerId: context.identity.providerId, modelId: context.identity.modelId, profile, protocol, sessionTag: observed.sessionTag, sessionSource: 'host' })
    .complete({ state: 'complete', malformed: false, limitExceeded: false, sample: { prompt: 100, cached: 90, written: 0, cacheReported: true, output: 10 } });
  const report = hostMetrics.report(), diag = hostDiagnostics.snapshot();
  for (const fields of [{ cacheReport: report }, { cacheDiagnostics: diag }, { cacheReport: report, cacheDiagnostics: diag }]) {
    const state = panel(); Object.assign(state.runtime, fields);
    const api = createPanelApi(async () => new Response(JSON.stringify({ ok: true, state })));
    const reply = await api.call({ action: 'state' });
    assert.ok(reply.state);
    assert.deepEqual(reply.state.runtime.cacheReport, state.runtime.cacheReport);
    assert.deepEqual(reply.state.runtime.cacheDiagnostics, state.runtime.cacheDiagnostics);
  }
  assert.equal(validCacheReport(report), true); assert.equal(validCacheDiagnostics(diag), true);
  const provider = report.providers[0]!;
  assert.equal(provider.sessions[0]!.protocol, protocol); assert.equal(provider.models[0]!.protocol, protocol);
  assert.equal(provider.samples![0]!.protocol, protocol); assert.equal(diag.entries[0]!.protocol, protocol);
});

test('cache panel RPC still rejects unknown protocols in all cache dimensions and diagnostics', async () => {
  for (const mutate of [
    (state: PanelState) => { state.runtime.cacheReport!.providers[0]!.sessions[0]!.protocol = 'unknown-protocol' as never; },
    (state: PanelState) => { state.runtime.cacheReport!.providers[0]!.models[0]!.protocol = 'unknown-protocol' as never; },
    (state: PanelState) => { state.runtime.cacheReport!.providers[0]!.samples![0]!.protocol = 'unknown-protocol' as never; },
    (state: PanelState) => { state.runtime.cacheDiagnostics!.entries[0]!.protocol = 'unknown-protocol' as never; },
  ]) {
    const state = panel(); mutate(state);
    const api = createPanelApi(async () => new Response(JSON.stringify({ ok: true, state })));
    await assert.rejects(api.call({ action: 'state' }), /结构|格式|有效|响应/);
  }
});
test('cache client rejects raw session identifiers and invalid counters at every public dimension', () => {
  const original = metrics().report();
  for (const mutate of [
    (r: typeof original) => { r.providers[0]!.latestSessionTag = 'raw-session-id'; },
    (r: typeof original) => { r.providers[0]!.sessions[0]!.sessionTag = 'raw-session-id'; },
    (r: typeof original) => { r.providers[0]!.lifetime.promptTokens = -1; },
    (r: typeof original) => { r.providers[0]!.recent.hitRate = Number.NaN; },
    (r: typeof original) => { r.windowSize = 101; },
  ]) { const changed = structuredClone(original); mutate(changed); assert.equal(validCacheReport(changed), false); }
});

test('cache diagnostic client rejects non-HMAC fingerprints and unknown protocol/change kinds', () => {
  assert.equal(validCacheDiagnostics(diagnostics()), true);
  for (const mutate of [
    (e: CacheDiagnosticEntry) => { e.sessionTag = 'session-private-canary'; },
    (e: CacheDiagnosticEntry) => { e.system.tag = 'plaintext-system-private-canary'; },
    (e: CacheDiagnosticEntry) => { e.cacheKeyTag = 'cache-key-private-canary'; },
    (e: CacheDiagnosticEntry) => { e.firstChangedMessage = 0; },
    (e: CacheDiagnosticEntry) => { e.hitRate = 2; },
  ]) { const changed = diagnostics(); mutate(changed.entries[0]!); assert.equal(validCacheDiagnostics(changed), false); }
  assert.equal(validCacheDiagnostics({ ...diagnostics(), keyScope: 'persistent' }), false);
});

test('cache public projections whitelist nested fields and remove injected raw data', () => {
  const report = metrics().report();
  Object.assign(report, { rawMessages: 'PRIVATE_CANARY' });
  Object.assign(report.providers[0]!, { sessionId: 'PRIVATE_CANARY' });
  Object.assign(report.providers[0]!.sessions[0]!, { requestBody: 'PRIVATE_CANARY' });
  Object.assign(report.providers[0]!.lifetime, { credentials: 'PRIVATE_CANARY' });
  const diag = diagnostics();
  Object.assign(diag.entries[0]!, { endpoint: 'PRIVATE_CANARY', messagesRaw: 'PRIVATE_CANARY', sessionId: 'PRIVATE_CANARY' });
  Object.assign(diag.entries[0]!.system, { text: 'PRIVATE_CANARY' });
  const projected = { report: projectCacheReport(report), diag: projectCacheDiagnostics(diag) };
  assert.equal(JSON.stringify(projected).includes('PRIVATE_CANARY'), false);
  projected.diag.entries[0]!.changed.push('unknown');
  assert.deepEqual(diag.entries[0]!.changed, ['append']);
});

test('cache public projection masks credential-shaped model and profile values', () => {
  const diag = diagnostics();
  diag.entries[0]!.modelId = 'Bearer PRIVATE_CANARY';
  diag.entries[0]!.profile = 'sk-PRIVATE_CANARY';
  assert.equal(JSON.stringify(projectCacheDiagnostics(diag)).includes('PRIVATE_CANARY'), false);
});

test('cache dimension aggregation weights known input tokens rather than averaging percentages', () => {
  const a = metrics().report().providers[0]!.lifetime;
  const b = { ...a, promptTokens: 900, knownPromptTokens: 900, cachedTokens: 90, uncachedTokens: 810, hitRate: 0.1 };
  const result = combineCounters([a, b]);
  assert.equal(result.hitRate, 0.18); assert.equal(result.requests, 2); assert.equal(result.promptTokens, 1000);
  assert.equal(combineCounters([]).hitRate, null);
});

test('cache control RPC replies require state and preserve only the public projected report', async () => {
  for (const request of [{ action: 'cache-reset' }, { action: 'cache-diagnostics', enabled: false }, { action: 'cache-diagnostics-clear', providerId: 'p' }] as const) {
    const state = panel(); Object.assign(state.runtime, { rawSession: 'PRIVATE_CANARY' });
    const api = createPanelApi(async () => new Response(JSON.stringify({ ok: true, state }), { headers: { 'content-type': 'application/json' } }));
    const reply = await api.call(request);
    assert.ok(reply.state); assert.equal(JSON.stringify(reply).includes('PRIVATE_CANARY'), false);
    assert.equal(validCacheReport(reply.state.runtime.cacheReport), true);
  }
});

test('malformed cache reports fail the RPC boundary instead of entering React state', async () => {
  const state = panel(); state.runtime.cacheDiagnostics!.entries[0]!.sessionTag = 'raw-private-session';
  const api = createPanelApi(async () => new Response(JSON.stringify({ ok: true, state })));
  await assert.rejects(api.call({ action: 'state' }), /结构|格式|有效|响应/);
  const safe = projectPanelState(panel()); assert.equal(safe.runtime.cacheDiagnostics!.keyScope, 'runtime');
});

function legacyReport(): CacheReport {
  // A 0.5 host report: no outputTokens, hourly buckets, samples or hourlyWindow.
  const report = structuredClone(metrics().report());
  delete report.hourlyWindow;
  for (const p of report.providers) {
    delete p.hourly; delete p.samples;
    for (const d of [...p.sessions, ...p.models]) { delete d.hourly; delete d.counters.outputTokens; delete d.recent.outputTokens; }
    delete p.lifetime.outputTokens; delete p.recent.outputTokens;
  }
  return report;
}

test('cache client keeps accepting reports from a host without the new token fields', () => {
  const legacy = legacyReport();
  assert.equal(validCacheReport(legacy), true);
  const text = JSON.stringify(projectCacheReport(legacy));
  for (const key of ['hourly', 'samples', 'hourlyWindow', 'outputTokens']) assert.equal(text.includes('"' + key + '"'), false, key);
  assert.equal(combineCounters([legacy.providers[0]!.lifetime]).outputTokens, 0);
  assert.equal(selectHourly(legacy.providers[0]!), undefined); assert.equal(selectSamples(legacy.providers[0]!), undefined);
});

test('cache client accepts and round-trips host hourly buckets and samples', () => {
  const report = metrics().report();
  assert.equal(report.hourlyWindow, 24); assert.equal(report.providers[0]!.hourly!.length, 1); assert.equal(report.providers[0]!.samples!.length, 1);
  assert.equal(validCacheReport(report), true); assert.deepEqual(projectCacheReport(report), report);
  const wide = structuredClone(report);
  wide.providers[0]!.hourly = Array.from({ length: 48 }, () => ({ ...report.providers[0]!.hourly![0]! }));
  assert.equal(validCacheReport(wide), true);
});

test('cache client rejects malformed output tokens, hourly buckets and samples', () => {
  const original = metrics().report();
  for (const mutate of [
    (r: CacheReport) => { r.providers[0]!.lifetime.outputTokens = -1; },
    (r: CacheReport) => { r.providers[0]!.models[0]!.recent.outputTokens = 0.5; },
    (r: CacheReport) => { r.hourlyWindow = 0; },
    (r: CacheReport) => { r.hourlyWindow = 49; },
    (r: CacheReport) => { r.providers[0]!.hourly![0]!.at = 'yesterday'; },
    (r: CacheReport) => { r.providers[0]!.hourly![0]!.at = '2023-11-14T22:00:00+08:00'; },
    (r: CacheReport) => { r.providers[0]!.hourly![0]!.cachedTokens = 101; },
    (r: CacheReport) => { r.providers[0]!.hourly![0]!.knownPromptTokens = 101; },
    (r: CacheReport) => { r.providers[0]!.hourly![0]!.outputTokens = Number.MAX_SAFE_INTEGER + 1; },
    (r: CacheReport) => { r.providers[0]!.hourly = Array.from({ length: 49 }, () => ({ ...r.providers[0]!.hourly![0]! })); },
    (r: CacheReport) => { r.providers[0]!.hourly = {} as never; },
    (r: CacheReport) => { r.providers[0]!.models[0]!.hourly![0]!.requests = -1; },
    (r: CacheReport) => { r.providers[0]!.samples = Array.from({ length: 21 }, () => ({ ...r.providers[0]!.samples![0]! })); },
    (r: CacheReport) => { r.providers[0]!.samples![0]!.sessionTag = 'raw-session-id'; },
    (r: CacheReport) => { r.providers[0]!.samples![0]!.requests = 2; },
    (r: CacheReport) => { r.providers[0]!.samples![0]!.usage = 'yes' as never; },
    (r: CacheReport) => { r.providers[0]!.samples![0]!.outcome = 'unknown' as never; },
    (r: CacheReport) => { r.providers[0]!.samples![0]!.cachedTokens = 101; },
  ]) { const changed = structuredClone(original); mutate(changed); assert.equal(validCacheReport(changed), false); }
});

test('cache projection whitelists hourly buckets and samples and detaches them', () => {
  const report = metrics().report();
  Object.assign(report.providers[0]!.hourly![0]!, { requestBody: 'PRIVATE_CANARY' });
  Object.assign(report.providers[0]!.models[0]!.hourly![0]!, { prompt: 'PRIVATE_CANARY' });
  Object.assign(report.providers[0]!.samples![0]!, { sessionId: 'PRIVATE_CANARY', messages: ['PRIVATE_CANARY'], providerId: 'PRIVATE_CANARY' });
  report.providers[0]!.samples![0]!.modelId = 'Bearer PRIVATE_CANARY';
  const projected = projectCacheReport(report);
  assert.equal(JSON.stringify(projected).includes('PRIVATE_CANARY'), false); assert.equal(validCacheReport(projected), true);
  projected.providers[0]!.hourly![0]!.requests = 99; projected.providers[0]!.samples![0]!.outputTokens = 99;
  assert.equal(report.providers[0]!.hourly![0]!.requests, 1); assert.equal(report.providers[0]!.samples![0]!.outputTokens, 0);
});

test('combineCounters sums output tokens and counts a missing field from an older host as zero', () => {
  const a = { ...metrics().report().providers[0]!.lifetime, outputTokens: 30 }, b = { ...a, outputTokens: 12 }, legacy: CacheCounters = { ...a };
  delete legacy.outputTokens;
  assert.equal(combineCounters([a, b, legacy]).outputTokens, 42); assert.equal(combineCounters([legacy]).outputTokens, 0);
  assert.equal(combineCounters([]).outputTokens, 0);
});

test('token breakdown derives total, hit, miss and unknown from known denominators', () => {
  assert.deepEqual(tokenBreakdown({ promptTokens: 1000, knownPromptTokens: 800, cachedTokens: 600, writtenTokens: 50, outputTokens: 120 }),
    { total: 1120, input: 1000, output: 120, hit: 600, miss: 200, unknown: 200, written: 50, hitRate: 0.75 });
  assert.deepEqual(tokenBreakdown({ promptTokens: 10, knownPromptTokens: 0, cachedTokens: 0, writtenTokens: 0 }),
    { total: 10, input: 10, output: 0, hit: 0, miss: 0, unknown: 10, written: 0, hitRate: null });
});

test('hourly and sample selectors merge model dimensions, keep order and fill a dense UTC window', () => {
  let clock = Date.parse('2026-11-28T10:20:00.000Z');
  const m = new CacheMetrics(() => clock), profile = 'codex-cli/0.107.0';
  const send = (modelId: string, prompt: number, cached: number, output: number, purpose?: string): void => m.begin({ providerId: 'p', modelId, profile, protocol: 'openai-responses', sessionTag, sessionSource: 'host', ...(purpose ? { purpose } : {}) })
    .complete({ state: 'complete', malformed: false, limitExceeded: false, sample: { prompt, cached, written: 0, cacheReported: true, output } });
  send('model-a', 100, 50, 10); send('model-a', 100, 50, 11, 'title'); send('model-b', 300, 0, 30);
  clock += 2 * 3600000; send('model-a', 200, 200, 20);
  const p = m.report().providers[0]!, keyA = cacheDimensionKey({ modelId: 'model-a', profile, protocol: 'openai-responses' });
  assert.equal(keyA, JSON.stringify(['model-a', profile, 'openai-responses', '']));
  assert.deepEqual(selectHourly(p)!.map(x => [x.at, x.requests, x.promptTokens, x.outputTokens]), [['2026-11-28T10:00:00.000Z', 3, 500, 51], ['2026-11-28T12:00:00.000Z', 1, 200, 20]]);
  assert.deepEqual(selectHourly(p, keyA)!.map(x => [x.at, x.requests, x.cachedTokens]), [['2026-11-28T10:00:00.000Z', 1, 50], ['2026-11-28T12:00:00.000Z', 1, 200]]);
  assert.deepEqual(selectHourly(p, 'missing'), []);
  const dense = fillHourly(selectHourly(p)!, clock, 24);
  assert.equal(dense.length, 24); assert.equal(dense[0]!.at, '2026-11-27T13:00:00.000Z'); assert.equal(dense[23]!.at, '2026-11-28T12:00:00.000Z');
  assert.equal(dense[21]!.requests, 3); assert.deepEqual(dense[22], { at: '2026-11-28T11:00:00.000Z', requests: 0, promptTokens: 0, knownPromptTokens: 0, cachedTokens: 0, writtenTokens: 0, outputTokens: 0 });
  assert.equal(dense.reduce((total, x) => total + x.promptTokens, 0), 700);
  assert.deepEqual(fillHourly(selectHourly(p)!, clock, 1).map(x => x.requests), [1]); assert.deepEqual(fillHourly([], Number.NaN), []);
  assert.deepEqual(selectSamples(p)!.map(x => x.outputTokens), [10, 11, 30, 20]);
  assert.deepEqual(selectSamples(p, { model: keyA })!.map(x => x.outputTokens), [10, 20]);
  assert.equal(selectSamples(p, { model: keyA, sessionTag })!.length, 2); assert.deepEqual(selectSamples(p, { sessionTag: 's-' + 'b'.repeat(24) }), []);
  selectSamples(p)![0]!.outputTokens = 99; assert.equal(p.samples![0]!.outputTokens, 10);
});
