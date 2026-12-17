import type { CacheCounters, CacheDiagnosticEntry, CacheDiagnosticsState, CacheDimensionStat, CachePrefixChange, CacheProviderReport, CacheReport, CacheSamplePoint, CacheTokenPoint } from '../types.js';

export const COUNTER_KEYS = ['requests', 'success', 'failed', 'cancelled', 'incomplete', 'coldRequests', 'fallbackRequests', 'retryRequests',
  'usageRequests', 'cacheReportedRequests', 'missingUsageRequests', 'unknownCacheRequests', 'invalidUsageRequests',
  'promptTokens', 'cachedTokens', 'writtenTokens', 'uncachedTokens', 'knownPromptTokens'] as const;
/** Numeric fields of CacheTokenPoint, shared by hourly buckets and samples. */
const POINT_KEYS = ['requests', 'promptTokens', 'knownPromptTokens', 'cachedTokens', 'writtenTokens', 'outputTokens'] as const;
const MAX_HOURLY = 48;
const HOUR_MS = 3600000;
const PROTOCOLS = ['anthropic-messages', 'openai-responses', 'openai-chat-completions', 'gemini-generate-content'];
const CHANGES = ['cold', 'model', 'profile', 'protocol', 'endpoint', 'cache-key', 'system', 'tools', 'parameters', 'history', 'append', 'unchanged', 'unknown'];
const OUTCOMES = ['success', 'http-error', 'stream-error', 'cancelled', 'incomplete'];
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const count = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
const text = (v: unknown, max = 512): v is string => typeof v === 'string' && v.length <= max;
const time = (v: unknown): boolean => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const iso = (v: unknown): boolean => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v) && Number.isFinite(Date.parse(v));
const rate = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
const tag = (v: unknown, prefix: string): v is string => typeof v === 'string' && new RegExp('^' + prefix + '-[a-f0-9]{16,24}$').test(v);
const purpose = (v: unknown): boolean => v === undefined || typeof v === 'string' && /^[a-z0-9._/-]{1,64}$/i.test(v);
const safeText = (v: string): string => v.replace(/\bBearer\s+[^\s]+/gi, '[REDACTED]').replace(/\bsk-(?:proj-)?[a-z0-9_-]{6,}/gi, '[REDACTED]');
const hourOf = (ms: number): number => Math.floor(ms / HOUR_MS) * HOUR_MS;
function validCounters(v: unknown): v is CacheCounters {
  return object(v) && COUNTER_KEYS.every(key => count(v[key])) && (v.outputTokens === undefined || count(v.outputTokens))
    && (v.hitRate === null || rate(v.hitRate)) && rate(v.coverage)
    && (v.since === undefined || time(v.since)) && (v.lastAt === undefined || time(v.lastAt));
}
function validPoint(v: unknown): boolean {
  return object(v) && iso(v.at) && POINT_KEYS.every(key => count(v[key]))
    && Number(v.cachedTokens) <= Number(v.knownPromptTokens) && Number(v.knownPromptTokens) <= Number(v.promptTokens);
}
const validHourly = (v: unknown): boolean => v === undefined || Array.isArray(v) && v.length <= MAX_HOURLY && v.every(validPoint);
function validSample(v: unknown): boolean {
  return object(v) && validPoint(v) && v.requests === 1 && text(v.modelId) && text(v.profile, 256) && PROTOCOLS.includes(String(v.protocol))
    && purpose(v.purpose) && tag(v.sessionTag, 's') && OUTCOMES.includes(String(v.outcome))
    && typeof v.usage === 'boolean' && typeof v.cacheReported === 'boolean';
}
function validDimension(v: unknown): v is CacheDimensionStat {
  return object(v) && text(v.modelId) && text(v.profile, 256) && PROTOCOLS.includes(String(v.protocol))
    && (v.sessionTag === undefined || tag(v.sessionTag, 's')) && (v.sessionSource === undefined || ['host', 'fallback'].includes(String(v.sessionSource)))
    && purpose(v.purpose) && validCounters(v.counters) && validCounters(v.recent) && validHourly(v.hourly);
}
/** New 0.6 fields (outputTokens, hourly, samples, hourlyWindow) are optional so a 0.5 host report stays valid. */
export function validCacheReport(v: unknown): boolean {
  return v === undefined || object(v) && time(v.startedAt) && count(v.windowSize) && Number(v.windowSize) >= 1 && Number(v.windowSize) <= 100
    && (v.hourlyWindow === undefined || count(v.hourlyWindow) && Number(v.hourlyWindow) >= 1 && Number(v.hourlyWindow) <= MAX_HOURLY)
    && Array.isArray(v.providers) && v.providers.length <= 128 && v.providers.every(p => object(p) && text(p.providerId)
      && validCounters(p.lifetime) && validCounters(p.recent) && (p.latestSessionTag === undefined || tag(p.latestSessionTag, 's'))
      && Array.isArray(p.sessions) && p.sessions.length <= 64 && p.sessions.every(validDimension)
      && Array.isArray(p.models) && p.models.length <= 128 && p.models.every(validDimension)
      && validHourly(p.hourly) && (p.samples === undefined || Array.isArray(p.samples) && p.samples.length <= Number(v.windowSize) && p.samples.every(validSample)));
}
function validDiagnostic(v: unknown): v is CacheDiagnosticEntry {
  if (!object(v)) return false;
  return typeof v.id === 'string' && /^d-[a-z0-9-]{1,80}$/.test(v.id) && time(v.time) && text(v.providerId) && text(v.modelId) && text(v.profile, 256)
    && PROTOCOLS.includes(String(v.protocol)) && tag(v.sessionTag, 's') && ['host', 'fallback'].includes(String(v.sessionSource))
    && purpose(v.purpose)
    && count(v.attempt) && (v.cacheKeyTag === undefined || tag(v.cacheKeyTag, 'k')) && CHANGES.includes(String(v.change))
    && Array.isArray(v.changed) && v.changed.length <= CHANGES.length && v.changed.every(c => CHANGES.includes(String(c)))
    && ['messages', 'previousMessages', 'sharedMessages'].every(key => count(v[key]))
    && (v.firstChangedMessage === undefined || count(v.firstChangedMessage) && v.firstChangedMessage >= 1)
    && typeof v.comparable === 'boolean'
    && ['system', 'tools', 'parameters'].every(key => object(v[key]) && tag(v[key].tag, 'h') && count(v[key].chars))
    && (v.outcome === undefined || OUTCOMES.includes(String(v.outcome)))
    && ['promptTokens', 'cachedTokens', 'writtenTokens'].every(key => v[key] === undefined || count(v[key]))
    && (v.cacheReported === undefined || typeof v.cacheReported === 'boolean') && (v.hitRate === undefined || v.hitRate === null || rate(v.hitRate));
}
export function validCacheDiagnostics(v: unknown): boolean {
  return v === undefined || object(v) && typeof v.enabled === 'boolean' && count(v.maxEntries) && Number(v.maxEntries) >= 1 && Number(v.maxEntries) <= 500
    && count(v.maxSessions) && Number(v.maxSessions) >= 1 && Number(v.maxSessions) <= 256 && v.keyScope === 'runtime'
    && Array.isArray(v.entries) && v.entries.length <= Number(v.maxEntries) && v.entries.every(validDiagnostic);
}
export function projectCounters(v: CacheCounters): CacheCounters {
  return { ...Object.fromEntries(COUNTER_KEYS.map(key => [key, v[key]])), ...(v.outputTokens !== undefined ? { outputTokens: v.outputTokens } : {}),
    hitRate: v.hitRate, coverage: v.coverage, ...(v.since ? { since: v.since } : {}), ...(v.lastAt ? { lastAt: v.lastAt } : {}) } as CacheCounters;
}
const projectPoint = (v: CacheTokenPoint): CacheTokenPoint => ({ at: v.at, requests: v.requests, promptTokens: v.promptTokens,
  knownPromptTokens: v.knownPromptTokens, cachedTokens: v.cachedTokens, writtenTokens: v.writtenTokens, outputTokens: v.outputTokens });
const projectSample = (v: CacheSamplePoint): CacheSamplePoint => ({ ...projectPoint(v), modelId: safeText(v.modelId), profile: safeText(v.profile), protocol: v.protocol,
  ...(v.purpose ? { purpose: v.purpose } : {}), sessionTag: v.sessionTag, outcome: v.outcome, usage: v.usage, cacheReported: v.cacheReported });
function projectDimension(v: CacheDimensionStat): CacheDimensionStat {
  return { modelId: safeText(v.modelId), profile: safeText(v.profile), protocol: v.protocol,
    ...(v.sessionTag ? { sessionTag: v.sessionTag } : {}), ...(v.sessionSource ? { sessionSource: v.sessionSource } : {}), ...(v.purpose ? { purpose: v.purpose } : {}),
    counters: projectCounters(v.counters), recent: projectCounters(v.recent), ...(v.hourly ? { hourly: v.hourly.map(projectPoint) } : {}) };
}
export function projectCacheReport(v: CacheReport): CacheReport {
  return { startedAt: v.startedAt, windowSize: v.windowSize, ...(v.hourlyWindow !== undefined ? { hourlyWindow: v.hourlyWindow } : {}), providers: v.providers.map(p => ({ providerId: p.providerId,
    lifetime: projectCounters(p.lifetime), recent: projectCounters(p.recent), ...(p.latestSessionTag ? { latestSessionTag: p.latestSessionTag } : {}),
    sessions: p.sessions.map(projectDimension), models: p.models.map(projectDimension),
    ...(p.hourly ? { hourly: p.hourly.map(projectPoint) } : {}), ...(p.samples ? { samples: p.samples.map(projectSample) } : {}) })) };
}
export function projectCacheDiagnostics(v: CacheDiagnosticsState): CacheDiagnosticsState {
  return { enabled: v.enabled, maxEntries: v.maxEntries, maxSessions: v.maxSessions, keyScope: 'runtime', entries: v.entries.map(e => ({
    id: e.id, time: e.time, providerId: e.providerId, modelId: safeText(e.modelId), profile: safeText(e.profile), protocol: e.protocol,
    sessionTag: e.sessionTag, sessionSource: e.sessionSource, ...(e.purpose ? { purpose: e.purpose } : {}), attempt: e.attempt,
    ...(e.cacheKeyTag ? { cacheKeyTag: e.cacheKeyTag } : {}), change: e.change, changed: [...e.changed],
    messages: e.messages, previousMessages: e.previousMessages, sharedMessages: e.sharedMessages, comparable: e.comparable,
    ...(e.firstChangedMessage !== undefined ? { firstChangedMessage: e.firstChangedMessage } : {}),
    system: { tag: e.system.tag, chars: e.system.chars }, tools: { tag: e.tools.tag, chars: e.tools.chars }, parameters: { tag: e.parameters.tag, chars: e.parameters.chars },
    ...(e.outcome ? { outcome: e.outcome } : {}), ...(e.promptTokens !== undefined ? { promptTokens: e.promptTokens } : {}),
    ...(e.cachedTokens !== undefined ? { cachedTokens: e.cachedTokens } : {}), ...(e.writtenTokens !== undefined ? { writtenTokens: e.writtenTokens } : {}),
    ...(e.cacheReported !== undefined ? { cacheReported: e.cacheReported } : {}), ...(e.hitRate !== undefined ? { hitRate: e.hitRate } : {}),
  })) };
}
/** Sums dimensions; a missing outputTokens (0.5 host) counts as 0, so the result always carries outputTokens. */
export function combineCounters(items: CacheCounters[]): CacheCounters {
  const result = { ...Object.fromEntries(COUNTER_KEYS.map(key => [key, 0])), outputTokens: 0, hitRate: null, coverage: 0 } as CacheCounters;
  for (const item of items) {
    for (const key of COUNTER_KEYS) result[key] += item[key];
    result.outputTokens = (result.outputTokens ?? 0) + (item.outputTokens ?? 0);
    if (item.since && (!result.since || item.since < result.since)) result.since = item.since;
    if (item.lastAt && (!result.lastAt || item.lastAt > result.lastAt)) result.lastAt = item.lastAt;
  }
  result.hitRate = result.knownPromptTokens > 0 ? result.cachedTokens / result.knownPromptTokens : null;
  result.coverage = result.requests > 0 ? result.cacheReportedRequests / result.requests : 0;
  return result;
}
export interface CacheTokenTotals { promptTokens: number; knownPromptTokens: number; cachedTokens: number; writtenTokens: number; outputTokens?: number }
export interface CacheTokenBreakdown { total: number; input: number; output: number; hit: number; miss: number; unknown: number; written: number; hitRate: number | null }
/**
 * Derived metrics for CacheCounters or a CacheTokenPoint: total = input + output; hit = cache read;
 * miss = known input - hit (Claude cache writes are misses); unknown = input without a reported cache-read field.
 */
export function tokenBreakdown(v: CacheTokenTotals): CacheTokenBreakdown {
  const output = v.outputTokens ?? 0;
  return { total: v.promptTokens + output, input: v.promptTokens, output, hit: v.cachedTokens,
    miss: Math.max(0, v.knownPromptTokens - v.cachedTokens), unknown: Math.max(0, v.promptTokens - v.knownPromptTokens), written: v.writtenTokens,
    hitRate: v.knownPromptTokens > 0 ? v.cachedTokens / v.knownPromptTokens : null };
}
/** Model-dimension key used by the panel selector and by sample filtering. */
export const cacheDimensionKey = (v: { modelId: string; profile: string; protocol: string; purpose?: string }): string =>
  JSON.stringify([v.modelId, v.profile, v.protocol, v.purpose ?? '']);
export function combinePoints(items: readonly CacheTokenPoint[], at: string): CacheTokenPoint {
  const result: CacheTokenPoint = { at, requests: 0, promptTokens: 0, knownPromptTokens: 0, cachedTokens: 0, writtenTokens: 0, outputTokens: 0 };
  for (const item of items) for (const key of POINT_KEYS) result[key] += item[key];
  return result;
}
function byHour(points: readonly CacheTokenPoint[], keep: (hour: number) => boolean = () => true): Map<number, CacheTokenPoint[]> {
  const groups = new Map<number, CacheTokenPoint[]>();
  for (const point of points) {
    const hour = hourOf(Date.parse(point.at));
    if (Number.isFinite(hour) && keep(hour)) groups.set(hour, [...(groups.get(hour) ?? []), point]);
  }
  return groups;
}
/**
 * Sparse hourly buckets of a provider, or of every model dimension matching `model` (a cacheDimensionKey) merged per hour.
 * undefined means the host predates hourly buckets; an unknown model key yields [].
 */
export function selectHourly(provider: CacheProviderReport, model = ''): CacheTokenPoint[] | undefined {
  if (!provider.hourly) return undefined;
  const rows = model ? provider.models.filter(item => cacheDimensionKey(item) === model) : undefined;
  if (rows?.some(item => !item.hourly)) return undefined;
  const points = rows ? rows.flatMap(item => item.hourly ?? []) : provider.hourly;
  return [...byHour(points)].sort(([a], [b]) => a - b).map(([hour, items]) => combinePoints(items, new Date(hour).toISOString()));
}
/** Dense series of `hours` UTC-hour buckets ending with the hour containing `now`; empty hours are zero, outside points dropped. */
export function fillHourly(points: readonly CacheTokenPoint[], now: number, hours = 24): CacheTokenPoint[] {
  if (!Number.isFinite(now)) return [];
  const span = Number.isSafeInteger(hours) && hours >= 1 && hours <= MAX_HOURLY ? hours : 24;
  const last = hourOf(now), first = last - (span - 1) * HOUR_MS;
  const groups = byHour(points, hour => hour >= first && hour <= last);
  return Array.from({ length: span }, (_, i) => combinePoints(groups.get(first + i * HOUR_MS) ?? [], new Date(first + i * HOUR_MS).toISOString()));
}
/**
 * Recent-window samples in their original (ascending) order. `model` '' or absent = every dimension;
 * `sessionTag` absent = every session, otherwise an exact match ('' matches nothing). undefined means an older host.
 */
export function selectSamples(provider: CacheProviderReport, filter: { model?: string; sessionTag?: string } = {}): CacheSamplePoint[] | undefined {
  return provider.samples?.filter(item => (!filter.model || cacheDimensionKey(item) === filter.model)
    && (filter.sessionTag === undefined || item.sessionTag === filter.sessionTag)).map(item => ({ ...item }));
}
export const PREFIX_CHANGE_LABELS: Record<CachePrefixChange, string> = { cold: '首次观测', model: '模型变化', profile: '身份模板变化', protocol: '协议变化', endpoint: '上游地址变化',
  'cache-key': '缓存键变化', system: '系统指令变化', tools: '工具定义变化', parameters: '请求参数变化', history: '历史消息改写', append: '仅追加消息', unchanged: '前缀保持一致', unknown: '超出比较范围' };
