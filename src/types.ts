/** Shared contract. Host owns DSH wiring; core owns deterministic wire transformations. */
export type ClientKind = 'none' | 'claude-code' | 'codex' | 'antigravity';
export type WireProtocol = 'anthropic-messages' | 'openai-responses' | 'openai-chat-completions' | 'gemini-generate-content';
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };
export interface ProfileOverrides {
  version?: string; runtimeVersion?: string; sdkVersion?: string; beta?: string[];
  identity?: string; instructions?: string; originator?: string;
  /** Codex UA fixture controls; not a claim about the host OS or actual terminal. */
  osVersion?: string; terminal?: string;
  metadataFormat?: 'legacy' | 'json'; accountId?: string; deviceId?: string;
  /** Antigravity wire tuning: UA segments and Gemini request knobs. */
  os?: string; arch?: string; cl?: string;
  thinking?: 'off' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh';
  projectId?: string; xClient?: string; aim?: string;
  /** Antigravity target surface: cloudcode (/v1internal) or gemini (/v1beta models/{model}). */
  path?: string; format?: 'cloudcode' | 'gemini';
  /** Per-request output budget; clamped to the runtime family cap before it reaches the wire. */
  maxOutputTokens?: number;
  extraHeaders?: Record<string, string>;
}
export interface ProviderRule {
  client: ClientKind;
  profile?: string;
  modelIds?: string[];
  baseUrl?: string;
  overrides?: ProfileOverrides;
  /** Max in-flight generation requests for this supplier; 0 / undefined means unlimited. */
  concurrency?: number;
  /** What to do when the cap is reached: queue and wait (default) or fail the new request at once. */
  concurrencyMode?: 'queue' | 'reject';
}
export interface PluginConfig {
  schemaVersion: 1;
  revision: number;
  providers: Record<string, ProviderRule>;
  listener: { enabled: boolean; maxEntries: number };
  identity: { deviceId: string; accountId: string };
}
export interface ProviderInfo {
  id: string; label: string; adapter: string; modelIds: string[];
  baseUrl?: string; protocol?: WireProtocol; configured: boolean;
}
export interface RequestIdentity {
  providerId: string; modelId: string; sessionId: string; requestId: string;
  url: string; protocol: WireProtocol; cwd?: string;
  /** Reasoning level the client selected for this turn (DSH GenerateOptions). */
  reasoningEffort?: string;
  /** Optional captured turn clock; omitted rather than synthesized from wall time. */
  turnStartedAtUnixMs?: number;
}
export interface TransformContext {
  identity: RequestIdentity;
  rule: ProviderRule;
  deviceId: string;
  accountId: string;
}
export interface WireRequest {
  url: string;
  method: string;
  headers: Headers;
  body: JsonObject;
}
export interface TransformResult extends WireRequest {
  changed: boolean;
  originalProtocol: WireProtocol;
  targetProtocol: WireProtocol;
  toolNames: Record<string, string>;
  profile: string;
}
/** Bounded technical response metadata only: never headers, text, IDs or arbitrary upstream strings. */
export interface ResponseDiagnostic {
  format: 'sse' | 'json' | 'unknown';
  state: 'complete' | 'failed' | 'cancelled' | 'incomplete';
  terminal: boolean; malformed: boolean; limitExceeded: boolean; events: number;
  /** Event values are mapped through a fixed protocol allowlist; all other names become other. */
  firstEvent?: string; lastEvent?: string;
  status?: 'queued' | 'in_progress' | 'completed' | 'incomplete' | 'failed' | 'cancelled' | 'other';
  incompleteReason?: 'max_output_tokens' | 'content_filter' | 'other';
  bodyReadError?: boolean;
}
export interface ListenerEntry {
  id: string; time: string; providerId: string; modelId: string;
  client: Exclude<ClientKind, 'none'>; profile: string;
  url: string; protocol: WireProtocol; targetProtocol: WireProtocol;
  headers: Record<string, string>;
  body: JsonObject; status?: number; error?: string;
  response?: ResponseDiagnostic;
  /** Level the client asked for; differs from the body when the adapter defaulted. */
  requestedEffort?: string;
}
export interface ConcurrencyStat { providerId: string; limit: number; active: number; queued: number }
export interface CacheStat { providerId: string; requests: number; promptTokens: number; cachedTokens: number; hitRate: number }
export type CacheOutcome = 'success' | 'http-error' | 'stream-error' | 'cancelled' | 'incomplete';
export type CacheSessionSource = 'host' | 'fallback';
/** All counters represent upstream HTTP attempts, not logical user turns. */
export interface CacheCounters {
  requests: number; success: number; failed: number; cancelled: number; incomplete: number;
  coldRequests: number; fallbackRequests: number; retryRequests: number;
  usageRequests: number; cacheReportedRequests: number; missingUsageRequests: number;
  unknownCacheRequests: number; invalidUsageRequests: number;
  promptTokens: number; cachedTokens: number; writtenTokens: number; uncachedTokens: number;
  /** Output (completion) tokens of attempts with valid usage. Optional only because hosts before 0.6 omit it. */
  outputTokens?: number;
  /** Denominator only for samples that explicitly reported cache-read usage. */
  knownPromptTokens: number; hitRate: number | null; coverage: number;
  since?: string; lastAt?: string;
}
/**
 * Token volume of one hourly bucket or one HTTP attempt. Numbers only; never prompts or raw IDs.
 * Same accounting rules as CacheCounters: knownPromptTokens/cachedTokens only count attempts that explicitly
 * reported a cache-read field, so miss = knownPromptTokens - cachedTokens and unknown = promptTokens - knownPromptTokens.
 */
export interface CacheTokenPoint {
  /** ISO time: the UTC hour start for hourly buckets, the completion time for samples. */
  at: string;
  requests: number;
  promptTokens: number; knownPromptTokens: number; cachedTokens: number; writtenTokens: number; outputTokens: number;
}
/** One settled HTTP attempt from the recent window; requests is always 1. */
export interface CacheSamplePoint extends CacheTokenPoint {
  modelId: string; profile: string; protocol: WireProtocol; purpose?: string; sessionTag: string;
  outcome: CacheOutcome; usage: boolean; cacheReported: boolean;
}
export interface CacheDimensionStat {
  modelId: string; profile: string; protocol: WireProtocol; sessionTag?: string;
  sessionSource?: CacheSessionSource; purpose?: string; counters: CacheCounters; recent: CacheCounters;
  /** Model dimensions only: sparse hourly buckets, ascending, within CacheReport.hourlyWindow hours. */
  hourly?: CacheTokenPoint[];
}
export interface CacheProviderReport {
  providerId: string; lifetime: CacheCounters; recent: CacheCounters;
  latestSessionTag?: string; sessions: CacheDimensionStat[]; models: CacheDimensionStat[];
  /** Sparse hourly buckets (hours without attempts are omitted), ascending, within CacheReport.hourlyWindow hours. */
  hourly?: CacheTokenPoint[];
  /** The recent window as individual attempts, ascending; length <= CacheReport.windowSize. */
  samples?: CacheSamplePoint[];
}
export interface CacheReport {
  startedAt: string; windowSize: number; providers: CacheProviderReport[];
  /** Hours of hourly buckets retained (24). Absent from hosts before 0.6. */
  hourlyWindow?: number;
}
export type CachePrefixChange = 'cold' | 'model' | 'profile' | 'protocol' | 'endpoint' | 'cache-key' | 'system' | 'tools' | 'parameters' | 'history' | 'append' | 'unchanged' | 'unknown';
export interface CacheFingerprint { tag: string; chars: number }
/** Keyed hashes have a random in-memory key per runtime; raw prompts/IDs never enter this contract. */
export interface CacheDiagnosticEntry {
  id: string; time: string; providerId: string; modelId: string; profile: string; protocol: WireProtocol;
  sessionTag: string; sessionSource: CacheSessionSource; purpose?: string; attempt: number;
  cacheKeyTag?: string; change: CachePrefixChange; changed: CachePrefixChange[];
  messages: number; previousMessages: number; sharedMessages: number; firstChangedMessage?: number;
  comparable: boolean; system: CacheFingerprint; tools: CacheFingerprint; parameters: CacheFingerprint;
  outcome?: CacheOutcome; promptTokens?: number; cachedTokens?: number; writtenTokens?: number;
  cacheReported?: boolean; hitRate?: number | null;
}
export interface CacheDiagnosticsState {
  enabled: boolean; maxEntries: number; maxSessions: number; keyScope: 'runtime'; entries: CacheDiagnosticEntry[];
}
export interface RuntimeState {
  transport: 'active' | 'waiting' | 'unsupported';
  detail: string;
  registrations: number;
  concurrency?: ConcurrencyStat[];
  cache?: CacheStat[];
  cacheReport?: CacheReport;
  cacheDiagnostics?: CacheDiagnosticsState;
}
export interface PanelState {
  providers: ProviderInfo[];
  config: PluginConfig;
  runtime: RuntimeState;
  profiles: { id: string; client: Exclude<ClientKind, 'none'>; version: string; label: string; evidence: string }[];
  entries: ListenerEntry[];
}
export const PLUGIN_NAME = 'dsh-mimic';
/** Build replaces this marker with package.json version; the test suite asserts they match. */
export const PLUGIN_VERSION = '__PLUGIN_VERSION__';
export const SETTINGS_NS = 'dsh-mimic';
export const API_PATH = '/dsh-mimic/api';
/** RPC: state {}; save {providerId,rule,revision}; listener {enabled,revision}; logs {}; clear {}. */
