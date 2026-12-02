import type { CacheCounters, CacheDimensionStat, CacheOutcome, CacheProviderReport, CacheReport, CacheSamplePoint, CacheSessionSource, CacheStat, CacheTokenPoint, WireProtocol } from '../types.js';
import { extractUsage, type UsageObservation, type UsageSample } from './usage.js';
export { extractUsage, type UsageSample } from './usage.js';

export interface CacheRequestMeta {
  providerId: string; modelId: string; profile: string; protocol: WireProtocol;
  sessionTag: string; sessionSource: CacheSessionSource; operationTag?: string; purpose?: string;
}
export interface CacheTicket { complete(observation: UsageObservation, outcome?: CacheOutcome): void }
interface SampleRecord { time: number; meta: CacheRequestMeta; observation: UsageObservation; outcome: CacheOutcome; cold: boolean; retry: boolean }
/** Token sums of one UTC hour; the ISO `at` is derived from the map key on report. */
type HourPoint = Omit<CacheTokenPoint, 'at'>;
type Hours = Map<number, HourPoint>;
interface Dimension { meta: CacheRequestMeta; counters: CacheCounters; hourly?: Hours }
interface ProviderBucket {
  counters: CacheCounters; recent: SampleRecord[]; sessions: Map<string, Dimension>; models: Map<string, Dimension>;
  operations: Map<string, number>; latestSessionTag: string; hourly: Hours;
}
const WINDOW = 20;
const HOURS = 24;
const HOUR_MS = 3600000;
const MAX_PROVIDERS = 128;
const MAX_SESSIONS = 64;
const MAX_MODELS = 128;
const MAX_OPERATIONS = 256;
export const emptyCacheCounters = (): CacheCounters => ({
  requests: 0, success: 0, failed: 0, cancelled: 0, incomplete: 0,
  coldRequests: 0, fallbackRequests: 0, retryRequests: 0,
  usageRequests: 0, cacheReportedRequests: 0, missingUsageRequests: 0, unknownCacheRequests: 0, invalidUsageRequests: 0,
  promptTokens: 0, cachedTokens: 0, writtenTokens: 0, uncachedTokens: 0, outputTokens: 0, knownPromptTokens: 0, hitRate: null, coverage: 0,
});
const validNumber = (n: number): boolean => Number.isSafeInteger(n) && n >= 0;
const sessionKey = (m: CacheRequestMeta): string => JSON.stringify([m.sessionTag, m.modelId, m.profile, m.protocol, m.purpose ?? '']);
const modelKey = (m: CacheRequestMeta): string => JSON.stringify([m.modelId, m.profile, m.protocol, m.purpose ?? '']);
const hourOf = (time: number): number => Math.floor(time / HOUR_MS) * HOUR_MS;
function touch<K, V>(map: Map<K, V>, key: K, value: V, limit: number): void {
  map.delete(key); map.set(key, value);
  while (map.size > limit) map.delete(map.keys().next().value!);
}
/** The single accounting rule shared by counters, hourly buckets and samples. */
interface Measure { present: boolean; valid: boolean; consistent: boolean; known: boolean; prompt: number; knownPrompt: number; cached: number; written: number; output: number }
function measure(r: SampleRecord): Measure {
  const s = r.observation.sample;
  if (!s || !validNumber(s.prompt) || !validNumber(s.cached) || !validNumber(s.written)) {
    return { present: !!s, valid: false, consistent: false, known: false, prompt: 0, knownPrompt: 0, cached: 0, written: 0, output: 0 };
  }
  const consistent = s.cached <= s.prompt && s.written <= s.prompt - s.cached;
  const known = consistent && s.cacheReported && !r.observation.malformed && !r.observation.limitExceeded;
  // Writes are meaningful even when upstream did not report a read-cache field; a bad output count is ignored, not cache-invalid.
  return { present: true, valid: true, consistent, known, prompt: s.prompt, knownPrompt: known ? s.prompt : 0, cached: known ? s.cached : 0,
    written: consistent ? s.written : 0, output: s.output !== undefined && validNumber(s.output) ? s.output : 0 };
}
function apply(c: CacheCounters, r: SampleRecord, m = measure(r)): void {
  c.requests++;
  if (r.outcome === 'success') c.success++;
  else if (r.outcome === 'cancelled') c.cancelled++;
  else if (r.outcome === 'incomplete') c.incomplete++;
  else c.failed++;
  if (r.cold) c.coldRequests++;
  if (r.retry) c.retryRequests++;
  if (r.meta.sessionSource === 'fallback') c.fallbackRequests++;
  const at = new Date(r.time).toISOString();
  c.since = !c.since || c.since > at ? at : c.since;
  c.lastAt = !c.lastAt || c.lastAt < at ? at : c.lastAt;
  if (r.observation.malformed || r.observation.limitExceeded || m.present && !m.consistent) c.invalidUsageRequests++;
  if (!m.valid) c.missingUsageRequests++;
  else {
    c.usageRequests++;
    c.promptTokens += m.prompt;
    c.writtenTokens += m.written;
    c.outputTokens = (c.outputTokens ?? 0) + m.output;
    if (m.known) {
      c.cacheReportedRequests++;
      c.knownPromptTokens += m.knownPrompt;
      c.cachedTokens += m.cached;
      c.uncachedTokens += m.prompt - m.cached - m.written;
    } else c.unknownCacheRequests++;
  }
  c.hitRate = c.knownPromptTokens > 0 ? c.cachedTokens / c.knownPromptTokens : null;
  c.coverage = c.requests > 0 ? c.cacheReportedRequests / c.requests : 0;
}
function sum(records: SampleRecord[]): CacheCounters {
  const counters = emptyCacheCounters();
  for (const record of records) apply(counters, record);
  return counters;
}
/** Sparse UTC-hour buckets: at most HOURS entries, older hours pruned relative to the newest settled attempt. */
function addHour(hours: Hours, time: number, m: Measure): void {
  const hour = hourOf(time);
  const point = hours.get(hour) ?? { requests: 0, promptTokens: 0, knownPromptTokens: 0, cachedTokens: 0, writtenTokens: 0, outputTokens: 0 };
  hours.set(hour, point);
  point.requests++; point.promptTokens += m.prompt; point.knownPromptTokens += m.knownPrompt;
  point.cachedTokens += m.cached; point.writtenTokens += m.written; point.outputTokens += m.output;
  for (const key of hours.keys()) if (key <= hour - HOURS * HOUR_MS) hours.delete(key);
  // A clock that moved backwards still cannot grow the map past the window.
  while (hours.size > HOURS) hours.delete(Math.min(...hours.keys()));
}
function hourly(hours: Hours, cutoff: number): CacheTokenPoint[] {
  for (const key of hours.keys()) if (key < cutoff) hours.delete(key);
  return [...hours].sort(([a], [b]) => a - b).map(([hour, point]) => ({ at: new Date(hour).toISOString(), ...point }));
}
function samplePoint(r: SampleRecord): CacheSamplePoint {
  const m = measure(r);
  return { at: new Date(r.time).toISOString(), requests: 1, promptTokens: m.prompt, knownPromptTokens: m.knownPrompt, cachedTokens: m.cached,
    writtenTokens: m.written, outputTokens: m.output, modelId: r.meta.modelId, profile: r.meta.profile, protocol: r.meta.protocol,
    ...(r.meta.purpose ? { purpose: r.meta.purpose } : {}), sessionTag: r.meta.sessionTag, outcome: r.outcome, usage: m.valid, cacheReported: m.known };
}
function sanitizeMeta(m: CacheRequestMeta): CacheRequestMeta {
  return { providerId: m.providerId.slice(0, 512), modelId: m.modelId.slice(0, 512), profile: m.profile.slice(0, 256),
    protocol: m.protocol, sessionTag: m.sessionTag.slice(0, 64), sessionSource: m.sessionSource,
    ...(m.operationTag ? { operationTag: m.operationTag.slice(0, 64) } : {}),
    ...(m.purpose ? { purpose: /^[a-z0-9._/-]{1,64}$/i.test(m.purpose) ? m.purpose : 'other' } : {}) };
}

/** Bounded, in-memory HTTP-attempt accounting. Unknown cache reporting never becomes a false 0% hit. */
export class CacheMetrics {
  private readonly providers = new Map<string, ProviderBucket>();
  private startedAt: string;
  constructor(private readonly now: () => number = Date.now) { this.startedAt = new Date(now()).toISOString(); }
  begin(input: CacheRequestMeta): CacheTicket {
    const meta = sanitizeMeta(input);
    const bucket = this.providers.get(meta.providerId) ?? { counters: emptyCacheCounters(), recent: [], sessions: new Map<string, Dimension>(), models: new Map<string, Dimension>(), operations: new Map<string, number>(), latestSessionTag: meta.sessionTag, hourly: new Map<number, HourPoint>() };
    touch(this.providers, meta.providerId, bucket, MAX_PROVIDERS);
    bucket.latestSessionTag = meta.sessionTag;
    const key = sessionKey(meta), cold = !bucket.sessions.has(key);
    const session = bucket.sessions.get(key) ?? { meta, counters: emptyCacheCounters() };
    const model = bucket.models.get(modelKey(meta)) ?? { meta, counters: emptyCacheCounters(), hourly: new Map<number, HourPoint>() };
    touch(bucket.sessions, key, session, MAX_SESSIONS);
    touch(bucket.models, modelKey(meta), model, MAX_MODELS);
    const previousAttempts = meta.operationTag ? bucket.operations.get(meta.operationTag) ?? 0 : 0;
    if (meta.operationTag) touch(bucket.operations, meta.operationTag, previousAttempts + 1, MAX_OPERATIONS);
    let settled = false;
    return { complete: (observation, explicitOutcome) => {
      if (settled) return;
      settled = true;
      // A reset or an eviction fences off older in-flight completions.
      if (this.providers.get(meta.providerId) !== bucket) return;
      const outcome: CacheOutcome = explicitOutcome ?? (observation.state === 'complete' ? 'success' : observation.state === 'failed' ? 'stream-error' : observation.state);
      const record: SampleRecord = { meta, time: this.now(), observation: { ...observation, ...(observation.sample ? { sample: { ...observation.sample } } : {}) }, outcome, cold, retry: previousAttempts > 0 };
      const m = measure(record);
      apply(bucket.counters, record, m); addHour(bucket.hourly, record.time, m);
      if (bucket.sessions.get(key) === session) apply(session.counters, record, m);
      if (bucket.models.get(modelKey(meta)) === model) { apply(model.counters, record, m); if (model.hourly) addHour(model.hourly, record.time, m); }
      bucket.recent.push(record);
      if (bucket.recent.length > WINDOW) bucket.recent.splice(0, bucket.recent.length - WINDOW);
    } };
  }
  /** Compatibility helper for deterministic text fixtures, not used by the streaming transport. */
  ingest(providerId: string, text: string, protocol?: WireProtocol): void {
    const sample = extractUsage(text, protocol);
    this.record(providerId, sample);
  }
  record(providerId: string, sample: UsageSample | undefined): void {
    this.begin({ providerId, modelId: '', profile: '', protocol: 'openai-responses', sessionTag: 'unknown', sessionSource: 'fallback' })
      .complete({ ...(sample ? { sample } : {}), state: 'complete', malformed: false, limitExceeded: false });
  }
  report(): CacheReport {
    // The window is the current UTC hour plus the previous HOURS - 1; expired buckets are dropped here as well.
    const cutoff = hourOf(this.now()) - (HOURS - 1) * HOUR_MS;
    const providers: CacheProviderReport[] = [...this.providers].map(([providerId, bucket]) => {
      const dimensions = (map: Map<string, Dimension>, session: boolean): CacheDimensionStat[] => [...map.values()].map(item => ({
        modelId: item.meta.modelId, profile: item.meta.profile, protocol: item.meta.protocol,
        ...(item.meta.purpose ? { purpose: item.meta.purpose } : {}),
        ...(session ? { sessionTag: item.meta.sessionTag, sessionSource: item.meta.sessionSource } : {}),
        counters: { ...item.counters },
        recent: sum(bucket.recent.filter(record => (session ? sessionKey(record.meta) === sessionKey(item.meta) : modelKey(record.meta) === modelKey(item.meta)))),
        ...(!session && item.hourly ? { hourly: hourly(item.hourly, cutoff) } : {}),
      }));
      return { providerId, lifetime: { ...bucket.counters }, recent: sum(bucket.recent), latestSessionTag: bucket.latestSessionTag,
        sessions: dimensions(bucket.sessions, true), models: dimensions(bucket.models, false),
        hourly: hourly(bucket.hourly, cutoff), samples: bucket.recent.map(samplePoint) };
    });
    return { startedAt: this.startedAt, windowSize: WINDOW, hourlyWindow: HOURS, providers };
  }
  /** Legacy summary retained so an older client can still display counts during a reload. */
  snapshot(): CacheStat[] {
    return [...this.providers].map(([providerId, b]) => ({ providerId, requests: b.counters.requests,
      promptTokens: b.counters.promptTokens, cachedTokens: b.counters.cachedTokens, hitRate: b.counters.hitRate ?? 0 }));
  }
  clear(providerId?: string): void {
    if (providerId !== undefined) this.providers.delete(providerId);
    else { this.providers.clear(); this.startedAt = new Date(this.now()).toISOString(); }
  }
}
