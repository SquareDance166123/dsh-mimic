import test from 'node:test';
import assert from 'node:assert/strict';
import { CacheMetrics } from '../src/host/metrics.js';
import { cacheDimensionKey, combineCounters } from '../src/client/cache-model.js';
import {
  CACHE_METRICS, LEGACY_CHART_TEXT, OUTPUT_MISSING_TEXT, axisLabel, axisStep, axisTicks, barIndex, buildCacheChart, cacheKpis, chartAxis, chartNote, chartSummary, clockLabel,
  exactNumber, formatRate, formatTokens, hourBars, metricSegments, metricTones, niceAxis, outputReported, sampleBars, stackTotal, tipRows,
} from '../src/client/cache-format.js';
import type { CacheChartOptions, TokenBreakdown } from '../src/client/cache-format.js';
import type { CacheCounters, CacheProviderReport, CacheSamplePoint, CacheTokenPoint } from '../src/types.js';

const tagA = 's-' + 'a'.repeat(24), tagB = 's-' + 'b'.repeat(24);
const now = Date.parse('2026-11-28T12:30:00.000Z');
const parts = (v: Partial<TokenBreakdown>): TokenBreakdown => ({ total: 0, input: 0, output: 0, hit: 0, miss: 0, unknown: 0, written: 0, hitRate: null, ...v });
const point = (at: string, requests: number, prompt: number, known: number, cached: number, output = 0, written = 0): CacheTokenPoint =>
  ({ at, requests, promptTokens: prompt, knownPromptTokens: known, cachedTokens: cached, writtenTokens: written, outputTokens: output });
function sample(at: string, modelId: string, sessionTag: string, prompt: number, known: number, cached: number, output: number, extra: Partial<CacheSamplePoint> = {}): CacheSamplePoint {
  return { ...point(at, 1, prompt, known, cached, output), modelId, profile: 'codex-cli/0.107.0', protocol: 'openai-responses', sessionTag, outcome: 'success', usage: true, cacheReported: known > 0, ...extra };
}
const zero = (): CacheCounters => ({ requests: 0, success: 0, failed: 0, cancelled: 0, incomplete: 0, coldRequests: 0, fallbackRequests: 0, retryRequests: 0, usageRequests: 0,
  cacheReportedRequests: 0, missingUsageRequests: 0, unknownCacheRequests: 0, invalidUsageRequests: 0, promptTokens: 0, cachedTokens: 0, writtenTokens: 0, uncachedTokens: 0,
  outputTokens: 0, knownPromptTokens: 0, hitRate: null, coverage: 0 });
const dim = (modelId: string, hourly?: CacheTokenPoint[]) => ({ modelId, profile: 'codex-cli/0.107.0', protocol: 'openai-responses' as const, counters: zero(), recent: zero(), ...(hourly ? { hourly } : {}) });
function provider(): CacheProviderReport {
  const a = [point('2026-11-28T10:00:00.000Z', 2, 3000, 3000, 2400, 200)], b = [point('2026-11-28T10:00:00.000Z', 1, 1000, 0, 0, 50), point('2026-11-28T12:00:00.000Z', 1, 800, 800, 0, 40)];
  return { providerId: 'p', lifetime: zero(), recent: zero(), latestSessionTag: tagB, sessions: [{ ...dim('model-a'), sessionTag: tagA }, { ...dim('model-b'), sessionTag: tagB }],
    models: [dim('model-a', a), dim('model-b', b)], hourly: [point('2026-11-28T10:00:00.000Z', 3, 4000, 3000, 2400, 250), point('2026-11-28T12:00:00.000Z', 1, 800, 800, 0, 40)],
    samples: [sample('2026-11-28T10:05:01.000Z', 'model-a', tagA, 1500, 1500, 1200, 100), sample('2026-11-28T10:06:02.000Z', 'model-b', tagB, 1000, 0, 0, 50, { cacheReported: false }),
      sample('2026-11-28T10:07:03.000Z', 'model-a', tagA, 1500, 1500, 1200, 100), sample('2026-11-28T12:10:04.000Z', 'model-b', tagB, 800, 800, 0, 40, { outcome: 'http-error', usage: false })] };
}
const options = (v: Partial<CacheChartOptions> = {}): CacheChartOptions => ({ view: 'recent', sessionTag: '', model: '', now, hours: 24, windowSize: 20, offsetMinutes: 480, ...v });

test('token counts use Chinese units with at most four significant digits and exact grouped values', () => {
  const cases: [number, string][] = [[0, '0'], [999, '999'], [9999, '9,999'], [10000, '1万'], [12000, '1.2万'], [12345, '1.23万'], [299800, '29.98万'],
    [1234567, '123.5万'], [12345678, '1235万'], [30000000, '3000万'], [99994999, '9999万'], [99995000, '1亿'], [123456789, '1.23亿'], [205000000, '2.05亿'], [1.5e12, '15000亿']];
  for (const [value, text] of cases) assert.equal(formatTokens(value), text, String(value));
  assert.equal(formatTokens(-12345), '-1.23万'); assert.equal(formatTokens(Number.NaN), '—'); assert.equal(formatTokens(0.4), '0');
  assert.equal(exactNumber(1234567), '1,234,567'); assert.equal(exactNumber(999), '999'); assert.equal(exactNumber(-1000), '-1,000'); assert.equal(exactNumber(Infinity), '—');
  assert.equal(formatRate(0.728), '72.8%'); assert.equal(formatRate(0), '0.0%'); assert.equal(formatRate(1), '100.0%');
  assert.equal(formatRate(null), '—'); assert.equal(formatRate(undefined), '—'); assert.equal(formatRate(Number.NaN), '—');
});

test('axis uses three gridlines at whole nice steps covering the peak', () => {
  assert.deepEqual(niceAxis(30_000_000), { max: 30_000_000, ticks: [0, 15_000_000, 30_000_000], labels: ['0', '1500万', '3000万'] });
  assert.deepEqual(niceAxis(29_000_000).ticks, [0, 15_000_000, 30_000_000]);
  assert.deepEqual(niceAxis(31_000_000).ticks, [0, 20_000_000, 40_000_000]);
  assert.deepEqual(niceAxis(4600).labels, ['0', '2,500', '5,000']);
  assert.deepEqual(niceAxis(16_000).labels, ['0', '0.8万', '1.6万']);
  assert.deepEqual(niceAxis(9_000).labels, ['0', '0.5万', '1万']);
  assert.deepEqual(niceAxis(110_000_000).labels, ['0', '0.6亿', '1.2亿']);
  assert.equal(axisLabel(0, 1e9), '0'); assert.equal(axisLabel(25_000_000, 50_000_000), '2500万'); assert.equal(axisLabel(1500, 3000), '1,500');
  for (const [peak, ticks] of [[0, [0, 1, 2]], [1, [0, 1, 2]], [3, [0, 2, 4]], [7, [0, 4, 8]], [15, [0, 8, 16]], [25, [0, 15, 30]], [100, [0, 50, 100]], [101, [0, 60, 120]]] as [number, number[]][])
    assert.deepEqual(niceAxis(peak).ticks, ticks, String(peak));
  for (let peak = 1; peak < 1e10; peak = Math.ceil(peak * 1.37)) {
    const axis = niceAxis(peak);
    assert.ok(axis.max >= peak && axis.max <= peak * 4, String(peak)); assert.ok(Number.isInteger(axis.ticks[1]), String(peak));
    assert.equal(new Set(axis.labels.slice(1).map(label => label.replace(/[\d.,]/g, ''))).size, 1, 'one unit per axis: ' + axis.labels.join(' / '));
  }
  assert.deepEqual(niceAxis(0.42, true), { max: 100, ticks: [0, 50, 100], labels: ['0%', '50%', '100%'] });
  assert.equal(niceAxis(Number.NaN).max, 2);
});

test('clock labels honour the display offset, including half-hour zones', () => {
  assert.equal(clockLabel('2026-11-28T03:00:00.000Z', 480), '11:00');
  assert.equal(clockLabel('2026-11-28T03:00:00.000Z', 330), '08:30');
  assert.equal(clockLabel('2026-11-28T23:00:00.000Z', 480), '07:00');
  assert.equal(clockLabel('2026-11-28T03:04:05.000Z', 0, true), '03:04:05');
  assert.equal(clockLabel('not a date', 0), '—');
  assert.match(clockLabel('2026-11-28T03:00:00.000Z'), /^\d{2}:\d{2}$/);
});

test('x axis labels count back from the newest bar, alternate minor labels and collapse repeats', () => {
  assert.equal(axisStep(8), 1); assert.equal(axisStep(20), 2); assert.equal(axisStep(24), 2); assert.equal(axisStep(48), 4);
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00');
  const ticks = axisTicks(hours);
  assert.deepEqual(ticks.map(t => t?.text ?? null).filter(Boolean), ['01:00', '03:00', '05:00', '07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00']);
  assert.deepEqual(ticks.filter(t => t && !t.minor).map(t => t!.text), ['03:00', '07:00', '11:00', '15:00', '19:00', '23:00']);
  assert.deepEqual(axisTicks(['10:05', '10:05', '10:07']).map(t => t?.text ?? null), ['10:05', null, '10:07']);
  assert.deepEqual(axisTicks([]), []);
});

test('chart segments follow the selected metric and keep unknown input apart from misses', () => {
  const value = parts({ total: 1120, input: 1000, output: 120, hit: 600, miss: 200, unknown: 200, written: 50, hitRate: 0.75 });
  assert.deepEqual(metricSegments('total', value), [{ tone: 'hit', value: 600 }, { tone: 'miss', value: 200 }, { tone: 'unknown', value: 200 }, { tone: 'output', value: 120 }]);
  assert.equal(stackTotal('total', value), 1120);
  assert.deepEqual(metricSegments('hit', value), [{ tone: 'hit', value: 600 }]);
  assert.deepEqual(metricSegments('miss', value), [{ tone: 'miss', value: 200 }]);
  assert.deepEqual(metricSegments('rate', value), [{ tone: 'hit', value: 75 }]);
  assert.deepEqual(metricSegments('rate', parts({ total: 10, input: 10, unknown: 10 })), []);
  assert.deepEqual(metricSegments('hit', parts({ hit: Number.NaN })), [{ tone: 'hit', value: 0 }]);
  assert.deepEqual(CACHE_METRICS.map(metricTones), [['hit', 'miss', 'unknown', 'output'], ['hit'], ['miss'], ['hit']]);
  const rows = tipRows('miss', value);
  assert.deepEqual(rows.map(r => [r.label, r.value]), [['总消耗', '1,120'], ['命中', '600'], ['未命中', '200'], ['写缓存', '50'], ['未知', '200'], ['输出', '120'], ['命中率', '75.0%']]);
  assert.deepEqual(rows.filter(r => r.current).map(r => r.label), ['未命中']);
  assert.equal(tipRows('total', parts({})).some(r => r.label === '写缓存'), false);
});

test('KPI texts keep unknown input with the hit rate and show missing output as unknown on 0.5 hosts', () => {
  const counters: CacheCounters = { ...zero(), requests: 20, success: 20, cacheReportedRequests: 15, promptTokens: 926_000, knownPromptTokens: 718_700, cachedTokens: 602_200,
    writtenTokens: 1200, outputTokens: 44_600, hitRate: 602_200 / 718_700 };
  const kpis = cacheKpis(counters, true);
  assert.deepEqual(CACHE_METRICS.map(id => [kpis[id].text, kpis[id].detail]), [['97.06万', '输入 92.6万 · 输出 4.46万'], ['60.22万', '已知输入 71.87万'], ['11.65万', '写缓存 1,200'],
    ['83.8%', '覆盖 15/20 次 HTTP · 未知 20.73万']]);
  assert.equal(kpis.total.title, '精确值 970,600 Token'); assert.equal(kpis.rate.compact, '覆盖 15/20 · 未知 20.73万');
  assert.equal(kpis.miss.detail.includes('未知'), false); assert.match(kpis.rate.detailTitle, /未知 207,300 Token 输入没有缓存字段，不计入命中率/);
  const old: CacheCounters = { ...counters }; delete old.outputTokens;
  // Model/session selectors combine old counters, adding outputTokens: 0. Host capability still decides the UI label.
  const combined = combineCounters([old]); assert.equal(combined.outputTokens, 0);
  const legacy = cacheKpis(combined, false);
  assert.equal(legacy.total.text, '92.6万'); assert.equal(legacy.total.detail, '输入 92.6万 · 输出 —');
  assert.equal(legacy.total.title, '精确值 926,000 Token（只含输入；' + OUTPUT_MISSING_TEXT + '）');
  assert.equal(legacy.total.detailTitle, '输入 926,000 Token；宿主未提供输出 Token，重新加载插件后统计');
  assert.equal(cacheKpis(zero(), true).rate.text, '—'); assert.equal(cacheKpis(zero(), true).total.detail, '输入 0 · 输出 0');
  assert.equal(outputReported(undefined), false);
  assert.equal(outputReported({ startedAt: '2026-11-28T00:00:00.000Z', windowSize: 20, providers: [] }), false);
  assert.equal(outputReported({ startedAt: '2026-11-28T00:00:00.000Z', windowSize: 20, hourlyWindow: 24, providers: [] }), true);
  assert.equal(outputReported(new CacheMetrics(() => now).report()), true);
});

test('write-cache values do not imply that cache-field-unknown input was a miss', () => {
  const counters: CacheCounters = { ...zero(), requests: 1, success: 1, promptTokens: 100, writtenTokens: 80, unknownCacheRequests: 1 };
  const kpis = cacheKpis(counters, true), rows = tipRows('miss', parts({ input: 100, total: 100, unknown: 100, written: 80 }));
  assert.equal(kpis.miss.text, '0'); assert.equal(kpis.miss.detail, '写缓存 80');
  assert.match(kpis.miss.detailTitle, /仅明确报告读缓存字段的输入计入未命中/);
  assert.equal(rows.find(row => row.label === '写缓存')?.value, '80');
  assert.equal(rows.some(row => row.label.includes('其中')), false);
});

test('bar keys follow the request so a sliding window keeps the highlight or clears it', () => {
  const list = [sample('2026-11-28T10:05:01.000Z', 'model-a', tagA, 10, 10, 5, 1), sample('2026-11-28T10:06:02.000Z', 'model-a', tagA, 20, 20, 5, 1),
    sample('2026-11-28T10:06:02.000Z', 'model-a', tagA, 30, 30, 5, 1), sample('2026-11-28T10:06:02.000Z', 'model-b', tagB, 40, 40, 5, 1), sample('2026-11-28T10:07:03.000Z', 'model-a', tagA, 50, 50, 5, 1)];
  const before = sampleBars(list.slice(0, 4), 0), after = sampleBars(list.slice(1), 0);
  assert.equal(new Set(before.map(b => b.key)).size, 4);
  assert.deepEqual(after.slice(0, 3).map(b => b.key), before.slice(1).map(b => b.key));
  assert.equal(barIndex(after, before[2]!.key), 1); assert.equal(after[1]!.parts.input, 30);
  assert.equal(barIndex(after, before[0]!.key), -1); assert.equal(barIndex(after, null), -1);
  const p = provider(), first = buildCacheChart(p, options({ view: 'lifetime' })).bars!, later = buildCacheChart(p, options({ view: 'lifetime', now: now + 3_600_000 })).bars!;
  assert.equal(barIndex(later, first[21]!.key), 20); assert.equal(barIndex(later, first[0]!.key), -1);
});

test('same-millisecond sample keys survive eviction across profiles, protocols, purposes and usage values', () => {
  const first = sample('2026-11-28T10:06:02.123Z', 'model-a', tagA, 10, 10, 5, 1);
  const list: CacheSamplePoint[] = [first, { ...first, profile: 'claude-code/2.0.55' }, { ...first, protocol: 'openai-chat-completions' },
    { ...first, purpose: 'title' }, { ...first, promptTokens: 20 }, { ...first, knownPromptTokens: 9 }, { ...first, cachedTokens: 4 },
    { ...first, writtenTokens: 1 }, { ...first, outputTokens: 2 }, { ...first, outcome: 'http-error' }, { ...first, usage: false }, { ...first, cacheReported: false },
    { ...first, modelId: 'model-b' }, { ...first, sessionTag: tagB }];
  const before = sampleBars(list, 0), after = sampleBars(list.slice(1).map(item => ({ ...item })), 0);
  assert.equal(new Set(before.map(bar => bar.key)).size, list.length);
  assert.deepEqual(after.map(bar => bar.key), before.slice(1).map(bar => bar.key));
  for (let i = 1; i < before.length; i++) assert.equal(barIndex(after, before[i]!.key), i - 1);
  assert.equal(barIndex(after, before[0]!.key), -1);
  // JSON tuple encoding cannot collide when user-visible names contain the old pipe delimiter.
  const pipe = sampleBars([{ ...first, modelId: 'x|y', profile: 'z' }, { ...first, modelId: 'x', profile: 'y|z' }]);
  assert.notEqual(pipe[0]!.key, pipe[1]!.key);
  const duplicates = sampleBars([first, { ...first }, { ...first }]);
  assert.equal(new Set(duplicates.map(bar => bar.key)).size, 3);
  assert.deepEqual(duplicates.map(bar => bar.parts), [duplicates[0]!.parts, duplicates[0]!.parts, duplicates[0]!.parts]);
  const p = provider(); p.samples = list;
  const all = buildCacheChart(p, options()).bars!;
  const filtered = buildCacheChart(p, options({ model: cacheDimensionKey(list[1]!) })).bars!;
  assert.equal(filtered.length, 1); assert.equal(filtered[0]!.key, all[1]!.key);
});

test('legacy hosts and missing providers produce empty-state text instead of bars', () => {
  const legacy = provider(); delete legacy.hourly; delete legacy.samples; for (const m of legacy.models) delete m.hourly;
  for (const view of ['recent', 'lifetime', 'session']) {
    const chart = buildCacheChart(legacy, options({ view, sessionTag: tagA }));
    assert.equal(chart.bars, undefined, view); assert.equal(chart.empty, LEGACY_CHART_TEXT, view);
    assert.equal(buildCacheChart(undefined, options({ view })).empty, '暂无该供应商的请求记录。');
  }
  assert.equal(buildCacheChart(legacy, options({ view: 'session', sessionTag: tagA })).scope, '指定会话 · 最近 20 次 HTTP');
  assert.match(chartSummary('total', buildCacheChart(legacy, options())), /当前宿主未提供图表数据/);
  const silent = provider(); silent.hourly = []; silent.samples = [];
  assert.equal(buildCacheChart(silent, options({ view: 'lifetime' })).empty, '最近 24 小时暂无请求。');
  assert.equal(buildCacheChart(silent, options()).empty, '暂无请求记录。');
  assert.match(buildCacheChart(silent, options({ view: 'session', sessionTag: tagA })).empty, /该会话在最近 20 次 HTTP 中没有记录/);
  assert.equal(buildCacheChart(silent, options({ view: 'session', sessionTag: '' })).empty, '暂无会话记录。');
});

test('lifetime chart fills 24 local-hour bars ending at the current hour and filters by model', () => {
  const chart = buildCacheChart(provider(), options({ view: 'lifetime' }));
  assert.equal(chart.kind, 'hourly'); assert.equal(chart.scope, '最近 24 小时 · 本地时间（指标为运行累计）');
  const bars = chart.bars!;
  assert.equal(bars.length, 24); assert.equal(bars[23]!.key, '2026-11-28T12:00:00.000Z'); assert.equal(bars[23]!.axis, '20:00'); assert.equal(bars[0]!.axis, '21:00');
  assert.deepEqual(bars[21]!.parts, { total: 4250, input: 4000, output: 250, hit: 2400, miss: 600, unknown: 1000, written: 0, hitRate: 0.8 });
  assert.equal(bars[21]!.heading, '18:00–19:00 · 3 次 HTTP'); assert.equal(bars[22]!.requests, 0);
  assert.deepEqual(chartAxis('total', bars).ticks, [0, 2500, 5000]);
  assert.equal(chartSummary('total', chart), 'Tokens按小时柱状图，最近 24 小时 · 本地时间（指标为运行累计），24 根柱：最高 4,250，合计 5,090');
  const onlyB = buildCacheChart(provider(), options({ view: 'lifetime', model: cacheDimensionKey(provider().models[1]!) })).bars!;
  assert.deepEqual(onlyB.filter(b => b.requests).map(b => [b.axis, b.parts.hit, b.parts.miss, b.parts.unknown]), [['18:00', 0, 0, 1000], ['20:00', 0, 800, 0]]);
  assert.equal(buildCacheChart(provider(), options({ view: 'lifetime', hours: 6 })).bars!.length, 6);
  assert.equal(hourBars([point('2026-11-28T03:00:00.000Z', 0, 0, 0, 0)], 330)[0]!.heading, '08:30–09:30 · 0 次 HTTP');
});

test('recent and session charts draw one bar per HTTP attempt with filters and quality notes', () => {
  const recent = buildCacheChart(provider(), options());
  assert.equal(recent.kind, 'samples'); assert.equal(recent.scope, '最近 20 次 HTTP'); assert.equal(recent.bars!.length, 4);
  assert.deepEqual(recent.bars!.map(b => b.axis), ['18:05', '18:06', '18:07', '20:10']);
  assert.equal(recent.bars![3]!.heading, '20:10:04 · HTTP 错误'); assert.equal(recent.bars![3]!.meta, 'model-b · codex-cli/0.107.0 · 无 usage');
  assert.equal(recent.bars![1]!.meta, 'model-b · codex-cli/0.107.0 · 缓存字段未知');
  assert.deepEqual(recent.bars!.map(b => b.parts.hitRate), [0.8, null, 0.8, 0]);
  assert.equal(new Set(recent.bars!.map(b => b.key)).size, 4);
  const session = buildCacheChart(provider(), options({ view: 'session', sessionTag: tagA }));
  assert.equal(session.scope, '该会话在最近 20 次 HTTP 中的 2 次'); assert.deepEqual(session.bars!.map(b => b.axis), ['18:05', '18:07']);
  const modelB = buildCacheChart(provider(), options({ model: cacheDimensionKey(provider().models[1]!) }));
  assert.deepEqual(modelB.bars!.map(b => b.parts.total), [1050, 840]);
  assert.equal(buildCacheChart(provider(), options({ model: cacheDimensionKey(provider().models[1]!), view: 'session', sessionTag: tagA })).empty,
    '该会话在最近 20 次 HTTP 中没有该维度的记录；更早的请求只计入上方累计数字。');
  assert.equal(chartNote('rate', modelB.bars!.slice(0, 1)), '这些请求都没有报告缓存字段，命中率未知（不按 0% 计）。');
  assert.equal(chartNote('rate', recent.bars!), undefined);
  assert.equal(chartNote('hit', modelB.bars!), '这些请求没有缓存命中。');
  assert.equal(chartNote('total', modelB.bars!), undefined); assert.equal(chartNote('total', []), undefined);
  assert.equal(chartSummary('rate', recent), '缓存命中率按请求柱状图，最近 20 次 HTTP，4 根柱：最高 80.0%，最低 0.0%，1 根无缓存字段');
  assert.equal(sampleBars([sample('2026-11-28T10:05:01.000Z', '', tagA, 1, 1, 1, 0, { purpose: 'title' })], 0)[0]!.meta, '未知模型 · codex-cli/0.107.0 · title');
});

test('charts built from a real host report keep output tokens and current-hour buckets', () => {
  let clock = Date.parse('2026-11-28T11:59:00.000Z');
  const metrics = new CacheMetrics(() => clock);
  const send = (prompt: number, cached: number, output: number, cacheReported = true) => metrics.begin({ providerId: 'p', modelId: 'model-a', profile: 'codex-cli/0.107.0', protocol: 'openai-responses', sessionTag: tagA, sessionSource: 'host' })
    .complete({ state: 'complete', malformed: false, limitExceeded: false, sample: { prompt, cached, written: 0, cacheReported, output } });
  send(1000, 900, 30); clock += 2 * 60_000; send(1200, 1000, 40); send(500, 0, 10, false);
  const report = metrics.report(), p = report.providers[0]!;
  const lifetime = buildCacheChart(p, options({ view: 'lifetime', now: clock, hours: report.hourlyWindow ?? 24, windowSize: report.windowSize }));
  assert.deepEqual(lifetime.bars!.slice(-2).map(b => [b.axis, b.requests, b.parts.total, b.parts.hit, b.parts.unknown]), [['19:00', 1, 1030, 900, 0], ['20:00', 2, 1750, 1000, 500]]);
  const recent = buildCacheChart(p, options({ now: clock, windowSize: report.windowSize }));
  assert.deepEqual(recent.bars!.map(b => b.parts.output), [30, 40, 10]);
  assert.deepEqual(recent.bars!.map(b => b.parts.hitRate), [0.9, 1000 / 1200, null]);
});
