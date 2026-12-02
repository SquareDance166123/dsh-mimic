import type { CacheCounters, CacheOutcome, CacheProviderReport, CacheReport, CacheSamplePoint, CacheTokenPoint } from '../types.js';
import { fillHourly, selectHourly, selectSamples, tokenBreakdown } from './cache-model.js';
import type { CacheTokenBreakdown } from './cache-model.js';

/** Cache inspector view helpers: pure, React-free and locale-independent so node:test covers them directly. */
export type CacheMetric = 'total' | 'hit' | 'miss' | 'rate';
export type CacheTone = 'hit' | 'miss' | 'unknown' | 'output' | 'write';
/** cache-model tokenBreakdown(): miss = known - cached, unknown = prompt - known, total = prompt + output. */
export type TokenBreakdown = CacheTokenBreakdown;
export interface ChartBar { key: string; axis: string; heading: string; meta?: string; requests: number; parts: TokenBreakdown }
export interface ChartSegment { tone: CacheTone; value: number }
export interface ChartAxis { max: number; ticks: number[]; labels: string[] }
export interface AxisTick { text: string; minor: boolean }
export interface TipRow { label: string; value: string; tone?: CacheTone; current: boolean }
/** bars undefined = nothing to plot; empty explains why (legacy host, no requests, no session). */
export interface CacheChartData { kind: 'hourly' | 'samples'; scope: string; bars?: ChartBar[]; empty: string }

export const CACHE_METRICS: readonly CacheMetric[] = ['total', 'hit', 'miss', 'rate'];
export const CACHE_METRIC_INFO: Record<CacheMetric, { label: string; chart: string; help: string }> = {
  total: { label: '总消耗 Tokens', chart: 'Tokens', help: '总消耗 = 输入 + 输出 Token。输入按上游报告的总输入计（Claude 含普通输入、缓存读取和缓存写入），输出只统计有有效 usage 的请求。' },
  hit: { label: '缓存命中', chart: '缓存命中 Tokens', help: '缓存命中 = 上游明确报告的缓存读取 Token（cached_tokens / cache_read_input_tokens）。' },
  miss: { label: '未命中', chart: '未命中 Tokens', help: '未命中 = 已明确报告缓存字段的输入 − 缓存命中；Claude 的缓存写入算未命中。上游没报缓存字段的输入单列为"未知"，不计入未命中。' },
  rate: { label: '缓存命中率', chart: '缓存命中率', help: '命中率 = 缓存命中 ÷ 已明确报告缓存字段的输入；没有这类输入时显示 —，不当作 0%。' },
};
export const CACHE_TONE_LABELS: Record<CacheTone, string> = { hit: '命中', miss: '未命中', unknown: '未知', output: '输出', write: '写入' };

const trimZeros = (text: string): string => text.includes('.') ? text.replace(/\.?0+$/, '') : text;
/** Exact integer with thousands separators, independent of the runtime's ICU data. */
export function exactNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value);
  return (rounded < 0 ? '-' : '') + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
/** Chinese units: below 1万 grouped digits; 万/亿 keep at most four significant digits (two decimals below 100) with trailing zeros trimmed. */
export function formatTokens(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const size = Math.abs(Math.round(value)), sign = value < 0 && size ? '-' : '';
  if (size < 1e4) return sign + exactNumber(size);
  const scaled = (amount: number): string => trimZeros(amount.toFixed(amount < 100 ? 2 : amount < 1000 ? 1 : 0));
  const wan = scaled(size / 1e4);
  return sign + (Number(wan) < 1e4 ? wan + '万' : scaled(size / 1e8) + '亿');
}
export function formatRate(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '—' : (value * 100).toFixed(1) + '%';
}
/** Axis labels share one unit chosen by the axis maximum (0 / 0.8万 / 1.6万, never 0 / 8,000 / 1.6万). */
export function axisLabel(value: number, max: number): string {
  if (!value) return '0';
  const unit = max >= 1e8 ? 1e8 : max >= 1e4 ? 1e4 : 1;
  return unit === 1 ? exactNumber(value) : trimZeros((value / unit).toFixed(2)) + (unit === 1e8 ? '亿' : '万');
}
const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
/** Three gridlines 0 / step / 2·step; step is the first "nice" value covering half the peak, whole numbers below 10. */
export function niceAxis(peak: number, percent = false): ChartAxis {
  if (percent) return { max: 100, ticks: [0, 50, 100], labels: ['0%', '50%', '100%'] };
  const half = Number.isFinite(peak) && peak > 0 ? peak / 2 : 0.5;
  const power = 10 ** Math.floor(Math.log10(half));
  const raw = (NICE_STEPS.find(item => item * power >= half) ?? 10) * power;
  const step = raw < 10 ? Math.max(1, Math.ceil(raw)) : Math.round(raw);
  const ticks = [0, step, step * 2];
  return { max: step * 2, ticks, labels: ticks.map(tick => axisLabel(tick, step * 2)) };
}
const pad = (value: number): string => String(value).padStart(2, '0');
/** HH:mm (optionally :ss) at a fixed UTC offset in minutes; defaults to the browser's local offset at that instant. */
export function clockLabel(at: string | number, offsetMinutes?: number, withSeconds = false): string {
  const ms = typeof at === 'number' ? at : Date.parse(at);
  if (!Number.isFinite(ms)) return '—';
  const shifted = new Date(ms + (offsetMinutes ?? -new Date(ms).getTimezoneOffset()) * 60000);
  return pad(shifted.getUTCHours()) + ':' + pad(shifted.getUTCMinutes()) + (withSeconds ? ':' + pad(shifted.getUTCSeconds()) : '');
}
export const axisStep = (count: number): number => count <= 8 ? 1 : Math.ceil(count / 12);
/** Label every step-th bar counted back from the newest; alternate labels are minor (hidden in narrow cards); repeats collapse. */
export function axisTicks(texts: readonly string[], step = axisStep(texts.length)): (AxisTick | null)[] {
  let previous = '';
  return texts.map((text, index) => {
    const fromEnd = texts.length - 1 - index;
    if (fromEnd % step || !text || text === previous) return null;
    previous = text;
    return { text, minor: (fromEnd / step) % 2 === 1 };
  });
}
export function metricSegments(metric: CacheMetric, parts: TokenBreakdown): ChartSegment[] {
  const positive = (value: number): number => Number.isFinite(value) && value > 0 ? value : 0;
  if (metric === 'rate') return parts.hitRate == null ? [] : [{ tone: 'hit', value: Math.min(100, positive(parts.hitRate * 100)) }];
  if (metric === 'hit') return [{ tone: 'hit', value: positive(parts.hit) }];
  if (metric === 'miss') return [{ tone: 'miss', value: positive(parts.miss) }];
  return [{ tone: 'hit', value: positive(parts.hit) }, { tone: 'miss', value: positive(parts.miss) }, { tone: 'unknown', value: positive(parts.unknown) }, { tone: 'output', value: positive(parts.output) }];
}
export const stackTotal = (metric: CacheMetric, parts: TokenBreakdown): number => metricSegments(metric, parts).reduce((sum, item) => sum + item.value, 0);
export const metricTones = (metric: CacheMetric): CacheTone[] => metric === 'total' ? ['hit', 'miss', 'unknown', 'output'] : [metric === 'miss' ? 'miss' : 'hit'];
export function chartAxis(metric: CacheMetric, bars: readonly ChartBar[]): ChartAxis {
  return niceAxis(bars.reduce((peak, bar) => Math.max(peak, stackTotal(metric, bar.parts)), 0), metric === 'rate');
}
/** Shown over an otherwise flat chart so zero bars are not mistaken for a rendering problem. */
export function chartNote(metric: CacheMetric, bars: readonly ChartBar[]): string | undefined {
  if (!bars.length) return undefined;
  if (metric === 'rate') return bars.some(bar => bar.parts.hitRate != null) ? undefined : '这些请求都没有报告缓存字段，命中率未知（不按 0% 计）。';
  if (bars.some(bar => stackTotal(metric, bar.parts) > 0)) return undefined;
  return metric === 'total' ? '这些请求没有可计量的 Token 用量。' : metric === 'hit' ? '这些请求没有缓存命中。' : '这些请求没有未命中的已知输入。';
}
export function chartSummary(metric: CacheMetric, data: CacheChartData): string {
  const info = CACHE_METRIC_INFO[metric], bars = data.bars ?? [];
  const head = info.chart + (data.kind === 'hourly' ? '按小时' : '按请求') + '柱状图，' + data.scope;
  if (!bars.length) return head + '：' + data.empty;
  if (metric === 'rate') {
    const rates = bars.map(bar => bar.parts.hitRate).filter((value): value is number => value != null);
    return head + '，' + bars.length + ' 根柱：' + (rates.length ? '最高 ' + formatRate(Math.max(...rates)) + '，最低 ' + formatRate(Math.min(...rates)) : '均未报告缓存字段')
      + (rates.length && rates.length < bars.length ? '，' + (bars.length - rates.length) + ' 根无缓存字段' : '');
  }
  const values = bars.map(bar => stackTotal(metric, bar.parts));
  return head + '，' + bars.length + ' 根柱：最高 ' + formatTokens(Math.max(...values)) + '，合计 ' + formatTokens(values.reduce((sum, value) => sum + value, 0));
}
export function tipRows(metric: CacheMetric, parts: TokenBreakdown): TipRow[] {
  return [
    { label: '总消耗', value: exactNumber(parts.total), current: metric === 'total' },
    { label: '命中', value: exactNumber(parts.hit), tone: 'hit', current: metric === 'hit' },
    { label: '未命中', value: exactNumber(parts.miss), tone: 'miss', current: metric === 'miss' },
    ...(parts.written ? [{ label: '写缓存', value: exactNumber(parts.written), tone: 'write' as const, current: false }] : []),
    { label: '未知', value: exactNumber(parts.unknown), tone: 'unknown', current: false },
    { label: '输出', value: exactNumber(parts.output), tone: 'output', current: false },
    { label: '命中率', value: formatRate(parts.hitRate), current: metric === 'rate' },
  ];
}
export interface KpiText { text: string; title: string; detail: string; detailTitle: string; compact?: string }
/** 0.6 hosts send hourlyWindow together with outputTokens; a 0.5 host reports neither, so its output is unknown rather than 0. */
export const outputReported = (report: CacheReport | undefined): boolean => report?.hourlyWindow !== undefined;
export const OUTPUT_MISSING_TEXT = '宿主未提供输出 Token，重新加载插件后统计';
/** KPI texts; unknown input sits with the hit rate (no cache fields) rather than under misses. compact = narrow-card variant. */
export function cacheKpis(counters: CacheCounters, withOutput: boolean): Record<CacheMetric, KpiText> {
  const parts = tokenBreakdown(counters), exact = (value: number): string => '精确值 ' + exactNumber(value) + ' Token';
  const coverage = '覆盖 ' + counters.cacheReportedRequests + '/' + counters.requests, unknown = '未知 ' + formatTokens(parts.unknown);
  return {
    total: { text: formatTokens(parts.total), title: exact(parts.total) + (withOutput ? '' : '（只含输入；' + OUTPUT_MISSING_TEXT + '）'),
      detail: '输入 ' + formatTokens(parts.input) + ' · 输出 ' + (withOutput ? formatTokens(parts.output) : '—'),
      detailTitle: '输入 ' + exactNumber(parts.input) + ' Token' + (withOutput ? ' · 输出 ' + exactNumber(parts.output) + ' Token' : '；' + OUTPUT_MISSING_TEXT) },
    hit: { text: formatTokens(parts.hit), title: exact(parts.hit), detail: '已知输入 ' + formatTokens(counters.knownPromptTokens),
      detailTitle: '已明确报告缓存字段的输入 ' + exactNumber(counters.knownPromptTokens) + ' Token' },
    miss: { text: formatTokens(parts.miss), title: exact(parts.miss), detail: '写缓存 ' + formatTokens(parts.written),
      detailTitle: '上游报告的缓存写入 ' + exactNumber(parts.written) + ' Token；仅明确报告读缓存字段的输入计入未命中' },
    rate: { text: formatRate(parts.hitRate), title: parts.hitRate === null ? '没有明确报告缓存字段的输入' : '命中 ' + exactNumber(parts.hit) + ' / 已知输入 ' + exactNumber(counters.knownPromptTokens) + ' Token',
      detail: coverage + ' 次 HTTP · ' + unknown, compact: coverage + ' · ' + unknown,
      detailTitle: counters.cacheReportedRequests + '/' + counters.requests + ' 次 HTTP 报告了缓存字段；未知 ' + exactNumber(parts.unknown) + ' Token 输入没有缓存字段，不计入命中率' },
  };
}
const OUTCOME_LABELS: Record<CacheOutcome, string> = { success: '成功', 'http-error': 'HTTP 错误', 'stream-error': '流中断', cancelled: '已取消', incomplete: '未完整' };
const HOUR_MS = 3_600_000;
export function hourBars(points: readonly CacheTokenPoint[], offsetMinutes?: number): ChartBar[] {
  return points.map(point => {
    const start = Date.parse(point.at), label = clockLabel(start, offsetMinutes);
    return { key: point.at, axis: label, heading: label + '–' + clockLabel(start + HOUR_MS, offsetMinutes) + ' · ' + point.requests + ' 次 HTTP', requests: point.requests, parts: tokenBreakdown(point) };
  });
}
/** Bar keys follow immutable, non-sensitive sample fields, never the sliding-window slot.
 * Full dimensions and usage distinguish attempts completed in the same millisecond.
 * Exact duplicate samples have no host event id; occurrence suffixes only distinguish visually identical bars.
 */
export function sampleBars(samples: readonly CacheSamplePoint[], offsetMinutes?: number): ChartBar[] {
  const seen = new Map<string, number>();
  return samples.map(sample => {
    const base = JSON.stringify([sample.at, sample.sessionTag, sample.modelId, sample.profile, sample.protocol, sample.purpose ?? '',
      sample.outcome, sample.usage, sample.cacheReported, sample.requests, sample.promptTokens, sample.knownPromptTokens, sample.cachedTokens, sample.writtenTokens, sample.outputTokens]);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return {
      key: base + '#' + count, axis: clockLabel(sample.at, offsetMinutes),
      heading: clockLabel(sample.at, offsetMinutes, true) + ' · ' + (OUTCOME_LABELS[sample.outcome] ?? sample.outcome),
      meta: [sample.modelId || '未知模型', sample.profile, sample.purpose].filter(Boolean).join(' · ') + (!sample.usage ? ' · 无 usage' : !sample.cacheReported ? ' · 缓存字段未知' : ''),
      requests: 1, parts: tokenBreakdown(sample),
    };
  });
}
/** Index of the highlighted bar; -1 once it left the window (the chart then clears the highlight). */
export const barIndex = (bars: readonly ChartBar[], key: string | null): number => key === null ? -1 : bars.findIndex(bar => bar.key === key);
export interface CacheChartOptions { view: string; sessionTag: string; model: string; now: number; hours: number; windowSize: number; offsetMinutes?: number }
export const LEGACY_CHART_TEXT = '当前宿主未提供图表数据（0.6 之前的版本），重新加载插件后显示。';
/** recent/session: one bar per HTTP attempt of the recent window; lifetime: the last N hours, empty hours filled with zero. */
export function buildCacheChart(provider: CacheProviderReport | undefined, options: CacheChartOptions): CacheChartData {
  const { view, sessionTag, model, now, windowSize, offsetMinutes } = options;
  const hours = Math.max(1, Math.min(168, Math.floor(options.hours) || 24));
  if (view === 'lifetime') {
    const scope = '最近 ' + hours + ' 小时 · 本地时间（指标为运行累计）';
    const points = provider ? selectHourly(provider, model) : undefined;
    if (!points) return { kind: 'hourly', scope, empty: provider ? LEGACY_CHART_TEXT : '暂无该供应商的请求记录。' };
    const filled = fillHourly(points, now, hours);
    return filled.some(point => point.requests > 0) ? { kind: 'hourly', scope, bars: hourBars(filled, offsetMinutes), empty: '' }
      : { kind: 'hourly', scope, empty: '最近 ' + hours + ' 小时' + (model ? '该维度' : '') + '暂无请求。' };
  }
  const session = view === 'session';
  const samples = provider ? selectSamples(provider, { ...(model ? { model } : {}), ...(session ? { sessionTag } : {}) }) : undefined;
  const scope = session && samples ? '该会话在最近 ' + windowSize + ' 次 HTTP 中的 ' + samples.length + ' 次' : (session ? '指定会话 · ' : '') + '最近 ' + windowSize + ' 次 HTTP';
  if (!samples) return { kind: 'samples', scope, empty: provider ? LEGACY_CHART_TEXT : '暂无该供应商的请求记录。' };
  if (samples.length) return { kind: 'samples', scope, bars: sampleBars(samples, offsetMinutes), empty: '' };
  return { kind: 'samples', scope, empty: session ? (sessionTag ? '该会话在最近 ' + windowSize + ' 次 HTTP 中没有' + (model ? '该维度的' : '') + '记录；更早的请求只计入上方累计数字。' : '暂无会话记录。')
    : model ? '该维度在最近 ' + windowSize + ' 次 HTTP 中没有记录。' : '暂无请求记录。' };
}
