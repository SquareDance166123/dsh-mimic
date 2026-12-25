/* Generated from TypeScript. React is provided by the DSH browser host. */
window.__ModuleLoader__.load({ id: "dsh-mimic", factory: function(external) {
const factories={"/client/brand.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MONO_LOGO_DATA_URI = exports.LOGO_DATA_URI = void 0;
/**
 * Original DSH Mimic artwork: a domino mask, i.e. a request wearing another client's wire identity.
 * Keep the two SVG strings byte-identical to assets/logo.svg and assets/logo-monochrome.svg (LF line endings).
 * The monochrome URI is intended for a CSS mask whose background is currentColor.
 * An <img> document does not inherit its parent's CSS color.
 */
const COLOR_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32" fill="none">
  <title>DSH Mimic</title>
  <defs>
    <linearGradient id="dsh-mimic-tile" x1="3" y1="1" x2="29" y2="31" gradientUnits="userSpaceOnUse">
      <stop stop-color="#17A396"/>
      <stop offset="1" stop-color="#0B6A62"/>
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="8" fill="url(#dsh-mimic-tile)"/>
  <rect x=".5" y=".5" width="31" height="31" rx="7.5" stroke="#FFFFFF" stroke-opacity=".18"/>
  <path fill="#FFFFFF" fill-rule="evenodd" d="M16 12.4L24.8 9.04Q26.24 8.56 26.32 10.08C26.56 12.8 26.72 14.4 26.56 16.4C26.08 20.4 23.6 23.2 20.4 23.2L16 20.16L11.6 23.2C8.4 23.2 5.92 20.4 5.44 16.4C5.28 14.4 5.44 12.8 5.68 10.08Q5.76 8.56 7.2 9.04ZM8.82 15.47A2.96 2.24 15 1 0 14.54 17.01A2.96 2.24 15 1 0 8.82 15.47ZM23.18 15.47A2.96 2.24 -15 1 0 17.46 17.01A2.96 2.24 -15 1 0 23.18 15.47Z"/>
</svg>
`;
const MONO_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
  <title>DSH Mimic</title>
  <path fill="currentColor" fill-rule="evenodd" d="M16 11.5L27 7.3Q28.8 6.7 28.9 8.6C29.2 12 29.4 14 29.2 16.5C28.6 21.5 25.5 25 21.5 25L16 21.2L10.5 25C6.5 25 3.4 21.5 2.8 16.5C2.6 14 2.8 12 3.1 8.6Q3.2 6.7 5 7.3ZM7.03 15.34A3.7 2.8 15 1 0 14.17 17.26A3.7 2.8 15 1 0 7.03 15.34ZM24.97 15.34A3.7 2.8 -15 1 0 17.83 17.26A3.7 2.8 -15 1 0 24.97 15.34Z"/>
</svg>
`;
const svgDataUri = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
/** A self-contained 64px color tile for panel headers and plugin metadata. */
exports.LOGO_DATA_URI = svgDataUri(COLOR_LOGO_SVG);
/** An unbacked currentColor mark; use as a CSS mask to inherit the surrounding theme. */
exports.MONO_LOGO_DATA_URI = svgDataUri(MONO_LOGO_SVG);

},
"/client/cache-chart.js": function(require,module,exports) {
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheChart = CacheChart;
const React = __importStar(require("react"));
const cache_format_js_1 = require("./cache-format.js");
const h = React.createElement;
const swatch = (tone) => h('i', { className: 'pcs-cache-swatch is-' + tone, 'aria-hidden': true });
/** CSS bar chart (no chart library): three gridlines, stacked or single-tone bars, hover/keyboard tooltip with exact values. */
function CacheChart({ id, labelledBy, hidden, metric, data }) {
    // Highlight by bar key so a 5 s poll that slides the window keeps the same request highlighted (or clears it once it left).
    const [active, setActive] = React.useState(null);
    const bars = data.bars ?? [];
    const found = (0, cache_format_js_1.barIndex)(bars, active), current = found < 0 ? null : found;
    React.useEffect(() => { if (active !== null && found < 0)
        setActive(null); }, [active, found]);
    const info = cache_format_js_1.CACHE_METRIC_INFO[metric];
    const axis = (0, cache_format_js_1.chartAxis)(metric, bars);
    const note = (0, cache_format_js_1.chartNote)(metric, bars);
    const ticks = (0, cache_format_js_1.axisTicks)(bars.map(bar => bar.axis));
    const onKeyDown = (event) => {
        if (event.key === 'Escape') {
            setActive(null);
            return;
        }
        const last = bars.length - 1;
        const next = event.key === 'ArrowLeft' ? (current ?? last + 1) - 1 : event.key === 'ArrowRight' ? (current ?? -1) + 1 : event.key === 'Home' ? 0 : event.key === 'End' ? last : null;
        if (next === null || last < 0)
            return;
        event.preventDefault();
        setActive(bars[Math.max(0, Math.min(last, next))].key);
    };
    const bar = current === null ? undefined : bars[current];
    const tip = bar && current !== null ? h('div', {
        className: 'pcs-cache-tip', role: 'status',
        style: (current + 0.5) / bars.length <= 0.5 ? { left: 'calc(' + (current + 1) / bars.length * 100 + '% + 6px)' } : { right: 'calc(' + (bars.length - current) / bars.length * 100 + '% + 6px)' },
    }, h('strong', null, bar.heading), bar.meta ? h('span', null, bar.meta) : null, h('dl', null, ...(0, cache_format_js_1.tipRows)(metric, bar.parts).flatMap(row => [
        h('dt', { key: row.label + '-t', className: row.current ? 'is-current' : undefined }, row.tone ? swatch(row.tone) : null, row.label),
        h('dd', { key: row.label + '-d', className: row.current ? 'is-current' : undefined }, row.value)
    ]))) : null;
    return h('div', { id, role: 'tabpanel', 'aria-labelledby': labelledBy, hidden, className: 'pcs-cache-chart' }, h('div', { className: 'pcs-cache-chart-head' }, h('div', { className: 'pcs-cache-chart-title' }, h('strong', null, info.chart + ' · ' + (data.kind === 'hourly' ? '按小时' : '按请求')), h('span', null, data.scope)), h('ul', { className: 'pcs-cache-legend', 'aria-label': '图例' }, ...(0, cache_format_js_1.metricTones)(metric).map(tone => h('li', { key: tone }, swatch(tone), cache_format_js_1.CACHE_TONE_LABELS[tone])), metric === 'rate' && bars.some(item => item.requests > 0 && item.parts.hitRate === null) ? h('li', { key: 'none' }, h('i', { className: 'pcs-cache-swatch is-none', 'aria-hidden': true }), '无缓存字段') : null)), !bars.length ? h('p', { className: 'pcs-cache-chart-empty' }, data.empty) : h('div', { className: 'pcs-cache-plot' }, h('div', { className: 'pcs-cache-yaxis', 'aria-hidden': true }, ...axis.labels.map((label, index) => h('span', { key: index, style: { bottom: index * 50 + '%' } }, label))), h('div', { className: 'pcs-cache-area' }, h('div', {
        className: 'pcs-cache-canvas', role: 'img', tabIndex: 0, 'aria-label': (0, cache_format_js_1.chartSummary)(metric, data) + '。按左右方向键查看每根柱的精确值。',
        onKeyDown, onMouseLeave: () => setActive(null), onBlur: () => setActive(null), onFocus: () => setActive(value => (0, cache_format_js_1.barIndex)(bars, value) >= 0 ? value : bars[bars.length - 1].key),
    }, ...[0, 50, 100].map(level => h('span', { key: 'g' + level, className: 'pcs-cache-gridline' + (level ? '' : ' is-base'), style: { bottom: level + '%' } })), h('div', { className: 'pcs-cache-bars' }, ...bars.map((item, index) => {
        const segments = (0, cache_format_js_1.metricSegments)(metric, item.parts).filter(segment => segment.value > 0);
        const total = segments.reduce((sum, segment) => sum + segment.value, 0);
        const unknownRate = metric === 'rate' && item.requests > 0 && item.parts.hitRate === null;
        return h('div', { key: item.key, className: 'pcs-cache-bar' + (index === current ? ' is-active' : ''), onMouseEnter: () => setActive(item.key) }, unknownRate ? h('span', { className: 'pcs-cache-stack is-none' }) : h('span', { className: 'pcs-cache-stack' + (total > 0 ? ' has-value' : ''), style: { height: Math.min(100, total / axis.max * 100) + '%' } }, ...segments.map(segment => h('span', { key: segment.tone, className: 'pcs-cache-seg is-' + segment.tone, style: { height: segment.value / total * 100 + '%' } }))));
    }))), tip, note ? h('p', { className: 'pcs-cache-chart-note' }, note) : null), h('div', { className: 'pcs-cache-xaxis', 'aria-hidden': true }, ...ticks.map((tick, index) => h('span', { key: bars[index].key, className: tick?.minor ? 'is-minor' : undefined }, tick?.text ?? '')))));
}

},
"/client/cache-format.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEGACY_CHART_TEXT = exports.barIndex = exports.OUTPUT_MISSING_TEXT = exports.outputReported = exports.metricTones = exports.stackTotal = exports.axisStep = exports.CACHE_TONE_LABELS = exports.CACHE_METRIC_INFO = exports.CACHE_METRICS = void 0;
exports.exactNumber = exactNumber;
exports.formatTokens = formatTokens;
exports.formatRate = formatRate;
exports.axisLabel = axisLabel;
exports.niceAxis = niceAxis;
exports.clockLabel = clockLabel;
exports.axisTicks = axisTicks;
exports.metricSegments = metricSegments;
exports.chartAxis = chartAxis;
exports.chartNote = chartNote;
exports.chartSummary = chartSummary;
exports.tipRows = tipRows;
exports.cacheKpis = cacheKpis;
exports.hourBars = hourBars;
exports.sampleBars = sampleBars;
exports.buildCacheChart = buildCacheChart;
const cache_model_js_1 = require("./cache-model.js");
exports.CACHE_METRICS = ['total', 'hit', 'miss', 'rate'];
exports.CACHE_METRIC_INFO = {
    total: { label: '总消耗 Tokens', chart: 'Tokens', help: '总消耗 = 输入 + 输出 Token。输入按上游报告的总输入计（Claude 含普通输入、缓存读取和缓存写入），输出只统计有有效 usage 的请求。' },
    hit: { label: '缓存命中', chart: '缓存命中 Tokens', help: '缓存命中 = 上游明确报告的缓存读取 Token（cached_tokens / cache_read_input_tokens）。' },
    miss: { label: '未命中', chart: '未命中 Tokens', help: '未命中 = 已明确报告缓存字段的输入 − 缓存命中；Claude 的缓存写入算未命中。上游没报缓存字段的输入单列为"未知"，不计入未命中。' },
    rate: { label: '缓存命中率', chart: '缓存命中率', help: '命中率 = 缓存命中 ÷ 已明确报告缓存字段的输入；没有这类输入时显示 —，不当作 0%。' },
};
exports.CACHE_TONE_LABELS = { hit: '命中', miss: '未命中', unknown: '未知', output: '输出', write: '写入' };
const trimZeros = (text) => text.includes('.') ? text.replace(/\.?0+$/, '') : text;
/** Exact integer with thousands separators, independent of the runtime's ICU data. */
function exactNumber(value) {
    if (!Number.isFinite(value))
        return '—';
    const rounded = Math.round(value);
    return (rounded < 0 ? '-' : '') + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
/** Chinese units: below 1万 grouped digits; 万/亿 keep at most four significant digits (two decimals below 100) with trailing zeros trimmed. */
function formatTokens(value) {
    if (!Number.isFinite(value))
        return '—';
    const size = Math.abs(Math.round(value)), sign = value < 0 && size ? '-' : '';
    if (size < 1e4)
        return sign + exactNumber(size);
    const scaled = (amount) => trimZeros(amount.toFixed(amount < 100 ? 2 : amount < 1000 ? 1 : 0));
    const wan = scaled(size / 1e4);
    return sign + (Number(wan) < 1e4 ? wan + '万' : scaled(size / 1e8) + '亿');
}
function formatRate(value) {
    return value == null || !Number.isFinite(value) ? '—' : (value * 100).toFixed(1) + '%';
}
/** Axis labels share one unit chosen by the axis maximum (0 / 0.8万 / 1.6万, never 0 / 8,000 / 1.6万). */
function axisLabel(value, max) {
    if (!value)
        return '0';
    const unit = max >= 1e8 ? 1e8 : max >= 1e4 ? 1e4 : 1;
    return unit === 1 ? exactNumber(value) : trimZeros((value / unit).toFixed(2)) + (unit === 1e8 ? '亿' : '万');
}
const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
/** Three gridlines 0 / step / 2·step; step is the first "nice" value covering half the peak, whole numbers below 10. */
function niceAxis(peak, percent = false) {
    if (percent)
        return { max: 100, ticks: [0, 50, 100], labels: ['0%', '50%', '100%'] };
    const half = Number.isFinite(peak) && peak > 0 ? peak / 2 : 0.5;
    const power = 10 ** Math.floor(Math.log10(half));
    const raw = (NICE_STEPS.find(item => item * power >= half) ?? 10) * power;
    const step = raw < 10 ? Math.max(1, Math.ceil(raw)) : Math.round(raw);
    const ticks = [0, step, step * 2];
    return { max: step * 2, ticks, labels: ticks.map(tick => axisLabel(tick, step * 2)) };
}
const pad = (value) => String(value).padStart(2, '0');
/** HH:mm (optionally :ss) at a fixed UTC offset in minutes; defaults to the browser's local offset at that instant. */
function clockLabel(at, offsetMinutes, withSeconds = false) {
    const ms = typeof at === 'number' ? at : Date.parse(at);
    if (!Number.isFinite(ms))
        return '—';
    const shifted = new Date(ms + (offsetMinutes ?? -new Date(ms).getTimezoneOffset()) * 60000);
    return pad(shifted.getUTCHours()) + ':' + pad(shifted.getUTCMinutes()) + (withSeconds ? ':' + pad(shifted.getUTCSeconds()) : '');
}
const axisStep = (count) => count <= 8 ? 1 : Math.ceil(count / 12);
exports.axisStep = axisStep;
/** Label every step-th bar counted back from the newest; alternate labels are minor (hidden in narrow cards); repeats collapse. */
function axisTicks(texts, step = (0, exports.axisStep)(texts.length)) {
    let previous = '';
    return texts.map((text, index) => {
        const fromEnd = texts.length - 1 - index;
        if (fromEnd % step || !text || text === previous)
            return null;
        previous = text;
        return { text, minor: (fromEnd / step) % 2 === 1 };
    });
}
function metricSegments(metric, parts) {
    const positive = (value) => Number.isFinite(value) && value > 0 ? value : 0;
    if (metric === 'rate')
        return parts.hitRate == null ? [] : [{ tone: 'hit', value: Math.min(100, positive(parts.hitRate * 100)) }];
    if (metric === 'hit')
        return [{ tone: 'hit', value: positive(parts.hit) }];
    if (metric === 'miss')
        return [{ tone: 'miss', value: positive(parts.miss) }];
    return [{ tone: 'hit', value: positive(parts.hit) }, { tone: 'miss', value: positive(parts.miss) }, { tone: 'unknown', value: positive(parts.unknown) }, { tone: 'output', value: positive(parts.output) }];
}
const stackTotal = (metric, parts) => metricSegments(metric, parts).reduce((sum, item) => sum + item.value, 0);
exports.stackTotal = stackTotal;
const metricTones = (metric) => metric === 'total' ? ['hit', 'miss', 'unknown', 'output'] : [metric === 'miss' ? 'miss' : 'hit'];
exports.metricTones = metricTones;
function chartAxis(metric, bars) {
    return niceAxis(bars.reduce((peak, bar) => Math.max(peak, (0, exports.stackTotal)(metric, bar.parts)), 0), metric === 'rate');
}
/** Shown over an otherwise flat chart so zero bars are not mistaken for a rendering problem. */
function chartNote(metric, bars) {
    if (!bars.length)
        return undefined;
    if (metric === 'rate')
        return bars.some(bar => bar.parts.hitRate != null) ? undefined : '这些请求都没有报告缓存字段，命中率未知（不按 0% 计）。';
    if (bars.some(bar => (0, exports.stackTotal)(metric, bar.parts) > 0))
        return undefined;
    return metric === 'total' ? '这些请求没有可计量的 Token 用量。' : metric === 'hit' ? '这些请求没有缓存命中。' : '这些请求没有未命中的已知输入。';
}
function chartSummary(metric, data) {
    const info = exports.CACHE_METRIC_INFO[metric], bars = data.bars ?? [];
    const head = info.chart + (data.kind === 'hourly' ? '按小时' : '按请求') + '柱状图，' + data.scope;
    if (!bars.length)
        return head + '：' + data.empty;
    if (metric === 'rate') {
        const rates = bars.map(bar => bar.parts.hitRate).filter((value) => value != null);
        return head + '，' + bars.length + ' 根柱：' + (rates.length ? '最高 ' + formatRate(Math.max(...rates)) + '，最低 ' + formatRate(Math.min(...rates)) : '均未报告缓存字段')
            + (rates.length && rates.length < bars.length ? '，' + (bars.length - rates.length) + ' 根无缓存字段' : '');
    }
    const values = bars.map(bar => (0, exports.stackTotal)(metric, bar.parts));
    return head + '，' + bars.length + ' 根柱：最高 ' + formatTokens(Math.max(...values)) + '，合计 ' + formatTokens(values.reduce((sum, value) => sum + value, 0));
}
function tipRows(metric, parts) {
    return [
        { label: '总消耗', value: exactNumber(parts.total), current: metric === 'total' },
        { label: '命中', value: exactNumber(parts.hit), tone: 'hit', current: metric === 'hit' },
        { label: '未命中', value: exactNumber(parts.miss), tone: 'miss', current: metric === 'miss' },
        ...(parts.written ? [{ label: '写缓存', value: exactNumber(parts.written), tone: 'write', current: false }] : []),
        { label: '未知', value: exactNumber(parts.unknown), tone: 'unknown', current: false },
        { label: '输出', value: exactNumber(parts.output), tone: 'output', current: false },
        { label: '命中率', value: formatRate(parts.hitRate), current: metric === 'rate' },
    ];
}
/** 0.6 hosts send hourlyWindow together with outputTokens; a 0.5 host reports neither, so its output is unknown rather than 0. */
const outputReported = (report) => report?.hourlyWindow !== undefined;
exports.outputReported = outputReported;
exports.OUTPUT_MISSING_TEXT = '宿主未提供输出 Token，重新加载插件后统计';
/** KPI texts; unknown input sits with the hit rate (no cache fields) rather than under misses. compact = narrow-card variant. */
function cacheKpis(counters, withOutput) {
    const parts = (0, cache_model_js_1.tokenBreakdown)(counters), exact = (value) => '精确值 ' + exactNumber(value) + ' Token';
    const coverage = '覆盖 ' + counters.cacheReportedRequests + '/' + counters.requests, unknown = '未知 ' + formatTokens(parts.unknown);
    return {
        total: { text: formatTokens(parts.total), title: exact(parts.total) + (withOutput ? '' : '（只含输入；' + exports.OUTPUT_MISSING_TEXT + '）'),
            detail: '输入 ' + formatTokens(parts.input) + ' · 输出 ' + (withOutput ? formatTokens(parts.output) : '—'),
            detailTitle: '输入 ' + exactNumber(parts.input) + ' Token' + (withOutput ? ' · 输出 ' + exactNumber(parts.output) + ' Token' : '；' + exports.OUTPUT_MISSING_TEXT) },
        hit: { text: formatTokens(parts.hit), title: exact(parts.hit), detail: '已知输入 ' + formatTokens(counters.knownPromptTokens),
            detailTitle: '已明确报告缓存字段的输入 ' + exactNumber(counters.knownPromptTokens) + ' Token' },
        miss: { text: formatTokens(parts.miss), title: exact(parts.miss), detail: '写缓存 ' + formatTokens(parts.written),
            detailTitle: '上游报告的缓存写入 ' + exactNumber(parts.written) + ' Token；仅明确报告读缓存字段的输入计入未命中' },
        rate: { text: formatRate(parts.hitRate), title: parts.hitRate === null ? '没有明确报告缓存字段的输入' : '命中 ' + exactNumber(parts.hit) + ' / 已知输入 ' + exactNumber(counters.knownPromptTokens) + ' Token',
            detail: coverage + ' 次 HTTP · ' + unknown, compact: coverage + ' · ' + unknown,
            detailTitle: counters.cacheReportedRequests + '/' + counters.requests + ' 次 HTTP 报告了缓存字段；未知 ' + exactNumber(parts.unknown) + ' Token 输入没有缓存字段，不计入命中率' },
    };
}
const OUTCOME_LABELS = { success: '成功', 'http-error': 'HTTP 错误', 'stream-error': '流中断', cancelled: '已取消', incomplete: '未完整' };
const HOUR_MS = 3_600_000;
function hourBars(points, offsetMinutes) {
    return points.map(point => {
        const start = Date.parse(point.at), label = clockLabel(start, offsetMinutes);
        return { key: point.at, axis: label, heading: label + '–' + clockLabel(start + HOUR_MS, offsetMinutes) + ' · ' + point.requests + ' 次 HTTP', requests: point.requests, parts: (0, cache_model_js_1.tokenBreakdown)(point) };
    });
}
/** Bar keys follow immutable, non-sensitive sample fields, never the sliding-window slot.
 * Full dimensions and usage distinguish attempts completed in the same millisecond.
 * Exact duplicate samples have no host event id; occurrence suffixes only distinguish visually identical bars.
 */
function sampleBars(samples, offsetMinutes) {
    const seen = new Map();
    return samples.map(sample => {
        const base = JSON.stringify([sample.at, sample.sessionTag, sample.modelId, sample.profile, sample.protocol, sample.purpose ?? '',
            sample.outcome, sample.usage, sample.cacheReported, sample.requests, sample.promptTokens, sample.knownPromptTokens, sample.cachedTokens, sample.writtenTokens, sample.outputTokens]);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        return {
            key: base + '#' + count, axis: clockLabel(sample.at, offsetMinutes),
            heading: clockLabel(sample.at, offsetMinutes, true) + ' · ' + (OUTCOME_LABELS[sample.outcome] ?? sample.outcome),
            meta: [sample.modelId || '未知模型', sample.profile, sample.purpose].filter(Boolean).join(' · ') + (!sample.usage ? ' · 无 usage' : !sample.cacheReported ? ' · 缓存字段未知' : ''),
            requests: 1, parts: (0, cache_model_js_1.tokenBreakdown)(sample),
        };
    });
}
/** Index of the highlighted bar; -1 once it left the window (the chart then clears the highlight). */
const barIndex = (bars, key) => key === null ? -1 : bars.findIndex(bar => bar.key === key);
exports.barIndex = barIndex;
exports.LEGACY_CHART_TEXT = '当前宿主未提供图表数据（0.6 之前的版本），重新加载插件后显示。';
/** recent/session: one bar per HTTP attempt of the recent window; lifetime: the last N hours, empty hours filled with zero. */
function buildCacheChart(provider, options) {
    const { view, sessionTag, model, now, windowSize, offsetMinutes } = options;
    const hours = Math.max(1, Math.min(168, Math.floor(options.hours) || 24));
    if (view === 'lifetime') {
        const scope = '最近 ' + hours + ' 小时 · 本地时间（指标为运行累计）';
        const points = provider ? (0, cache_model_js_1.selectHourly)(provider, model) : undefined;
        if (!points)
            return { kind: 'hourly', scope, empty: provider ? exports.LEGACY_CHART_TEXT : '暂无该供应商的请求记录。' };
        const filled = (0, cache_model_js_1.fillHourly)(points, now, hours);
        return filled.some(point => point.requests > 0) ? { kind: 'hourly', scope, bars: hourBars(filled, offsetMinutes), empty: '' }
            : { kind: 'hourly', scope, empty: '最近 ' + hours + ' 小时' + (model ? '该维度' : '') + '暂无请求。' };
    }
    const session = view === 'session';
    const samples = provider ? (0, cache_model_js_1.selectSamples)(provider, { ...(model ? { model } : {}), ...(session ? { sessionTag } : {}) }) : undefined;
    const scope = session && samples ? '该会话在最近 ' + windowSize + ' 次 HTTP 中的 ' + samples.length + ' 次' : (session ? '指定会话 · ' : '') + '最近 ' + windowSize + ' 次 HTTP';
    if (!samples)
        return { kind: 'samples', scope, empty: provider ? exports.LEGACY_CHART_TEXT : '暂无该供应商的请求记录。' };
    if (samples.length)
        return { kind: 'samples', scope, bars: sampleBars(samples, offsetMinutes), empty: '' };
    return { kind: 'samples', scope, empty: session ? (sessionTag ? '该会话在最近 ' + windowSize + ' 次 HTTP 中没有' + (model ? '该维度的' : '') + '记录；更早的请求只计入上方累计数字。' : '暂无会话记录。')
            : model ? '该维度在最近 ' + windowSize + ' 次 HTTP 中没有记录。' : '暂无请求记录。' };
}

},
"/client/cache-model.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PREFIX_CHANGE_LABELS = exports.cacheDimensionKey = exports.COUNTER_KEYS = void 0;
exports.validCacheReport = validCacheReport;
exports.validCacheDiagnostics = validCacheDiagnostics;
exports.projectCounters = projectCounters;
exports.projectCacheReport = projectCacheReport;
exports.projectCacheDiagnostics = projectCacheDiagnostics;
exports.combineCounters = combineCounters;
exports.tokenBreakdown = tokenBreakdown;
exports.combinePoints = combinePoints;
exports.selectHourly = selectHourly;
exports.fillHourly = fillHourly;
exports.selectSamples = selectSamples;
exports.COUNTER_KEYS = ['requests', 'success', 'failed', 'cancelled', 'incomplete', 'coldRequests', 'fallbackRequests', 'retryRequests',
    'usageRequests', 'cacheReportedRequests', 'missingUsageRequests', 'unknownCacheRequests', 'invalidUsageRequests',
    'promptTokens', 'cachedTokens', 'writtenTokens', 'uncachedTokens', 'knownPromptTokens'];
/** Numeric fields of CacheTokenPoint, shared by hourly buckets and samples. */
const POINT_KEYS = ['requests', 'promptTokens', 'knownPromptTokens', 'cachedTokens', 'writtenTokens', 'outputTokens'];
const MAX_HOURLY = 48;
const HOUR_MS = 3600000;
const PROTOCOLS = ['anthropic-messages', 'openai-responses', 'openai-chat-completions', 'gemini-generate-content'];
const CHANGES = ['cold', 'model', 'profile', 'protocol', 'endpoint', 'cache-key', 'system', 'tools', 'parameters', 'history', 'append', 'unchanged', 'unknown'];
const OUTCOMES = ['success', 'http-error', 'stream-error', 'cancelled', 'incomplete'];
const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const count = (v) => Number.isSafeInteger(v) && Number(v) >= 0;
const text = (v, max = 512) => typeof v === 'string' && v.length <= max;
const time = (v) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const iso = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v) && Number.isFinite(Date.parse(v));
const rate = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
const tag = (v, prefix) => typeof v === 'string' && new RegExp('^' + prefix + '-[a-f0-9]{16,24}$').test(v);
const purpose = (v) => v === undefined || typeof v === 'string' && /^[a-z0-9._/-]{1,64}$/i.test(v);
const safeText = (v) => v.replace(/\bBearer\s+[^\s]+/gi, '[REDACTED]').replace(/\bsk-(?:proj-)?[a-z0-9_-]{6,}/gi, '[REDACTED]');
const hourOf = (ms) => Math.floor(ms / HOUR_MS) * HOUR_MS;
function validCounters(v) {
    return object(v) && exports.COUNTER_KEYS.every(key => count(v[key])) && (v.outputTokens === undefined || count(v.outputTokens))
        && (v.hitRate === null || rate(v.hitRate)) && rate(v.coverage)
        && (v.since === undefined || time(v.since)) && (v.lastAt === undefined || time(v.lastAt));
}
function validPoint(v) {
    return object(v) && iso(v.at) && POINT_KEYS.every(key => count(v[key]))
        && Number(v.cachedTokens) <= Number(v.knownPromptTokens) && Number(v.knownPromptTokens) <= Number(v.promptTokens);
}
const validHourly = (v) => v === undefined || Array.isArray(v) && v.length <= MAX_HOURLY && v.every(validPoint);
function validSample(v) {
    return object(v) && validPoint(v) && v.requests === 1 && text(v.modelId) && text(v.profile, 256) && PROTOCOLS.includes(String(v.protocol))
        && purpose(v.purpose) && tag(v.sessionTag, 's') && OUTCOMES.includes(String(v.outcome))
        && typeof v.usage === 'boolean' && typeof v.cacheReported === 'boolean';
}
function validDimension(v) {
    return object(v) && text(v.modelId) && text(v.profile, 256) && PROTOCOLS.includes(String(v.protocol))
        && (v.sessionTag === undefined || tag(v.sessionTag, 's')) && (v.sessionSource === undefined || ['host', 'fallback'].includes(String(v.sessionSource)))
        && purpose(v.purpose) && validCounters(v.counters) && validCounters(v.recent) && validHourly(v.hourly);
}
/** New 0.6 fields (outputTokens, hourly, samples, hourlyWindow) are optional so a 0.5 host report stays valid. */
function validCacheReport(v) {
    return v === undefined || object(v) && time(v.startedAt) && count(v.windowSize) && Number(v.windowSize) >= 1 && Number(v.windowSize) <= 100
        && (v.hourlyWindow === undefined || count(v.hourlyWindow) && Number(v.hourlyWindow) >= 1 && Number(v.hourlyWindow) <= MAX_HOURLY)
        && Array.isArray(v.providers) && v.providers.length <= 128 && v.providers.every(p => object(p) && text(p.providerId)
        && validCounters(p.lifetime) && validCounters(p.recent) && (p.latestSessionTag === undefined || tag(p.latestSessionTag, 's'))
        && Array.isArray(p.sessions) && p.sessions.length <= 64 && p.sessions.every(validDimension)
        && Array.isArray(p.models) && p.models.length <= 128 && p.models.every(validDimension)
        && validHourly(p.hourly) && (p.samples === undefined || Array.isArray(p.samples) && p.samples.length <= Number(v.windowSize) && p.samples.every(validSample)));
}
function validDiagnostic(v) {
    if (!object(v))
        return false;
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
function validCacheDiagnostics(v) {
    return v === undefined || object(v) && typeof v.enabled === 'boolean' && count(v.maxEntries) && Number(v.maxEntries) >= 1 && Number(v.maxEntries) <= 500
        && count(v.maxSessions) && Number(v.maxSessions) >= 1 && Number(v.maxSessions) <= 256 && v.keyScope === 'runtime'
        && Array.isArray(v.entries) && v.entries.length <= Number(v.maxEntries) && v.entries.every(validDiagnostic);
}
function projectCounters(v) {
    return { ...Object.fromEntries(exports.COUNTER_KEYS.map(key => [key, v[key]])), ...(v.outputTokens !== undefined ? { outputTokens: v.outputTokens } : {}),
        hitRate: v.hitRate, coverage: v.coverage, ...(v.since ? { since: v.since } : {}), ...(v.lastAt ? { lastAt: v.lastAt } : {}) };
}
const projectPoint = (v) => ({ at: v.at, requests: v.requests, promptTokens: v.promptTokens,
    knownPromptTokens: v.knownPromptTokens, cachedTokens: v.cachedTokens, writtenTokens: v.writtenTokens, outputTokens: v.outputTokens });
const projectSample = (v) => ({ ...projectPoint(v), modelId: safeText(v.modelId), profile: safeText(v.profile), protocol: v.protocol,
    ...(v.purpose ? { purpose: v.purpose } : {}), sessionTag: v.sessionTag, outcome: v.outcome, usage: v.usage, cacheReported: v.cacheReported });
function projectDimension(v) {
    return { modelId: safeText(v.modelId), profile: safeText(v.profile), protocol: v.protocol,
        ...(v.sessionTag ? { sessionTag: v.sessionTag } : {}), ...(v.sessionSource ? { sessionSource: v.sessionSource } : {}), ...(v.purpose ? { purpose: v.purpose } : {}),
        counters: projectCounters(v.counters), recent: projectCounters(v.recent), ...(v.hourly ? { hourly: v.hourly.map(projectPoint) } : {}) };
}
function projectCacheReport(v) {
    return { startedAt: v.startedAt, windowSize: v.windowSize, ...(v.hourlyWindow !== undefined ? { hourlyWindow: v.hourlyWindow } : {}), providers: v.providers.map(p => ({ providerId: p.providerId,
            lifetime: projectCounters(p.lifetime), recent: projectCounters(p.recent), ...(p.latestSessionTag ? { latestSessionTag: p.latestSessionTag } : {}),
            sessions: p.sessions.map(projectDimension), models: p.models.map(projectDimension),
            ...(p.hourly ? { hourly: p.hourly.map(projectPoint) } : {}), ...(p.samples ? { samples: p.samples.map(projectSample) } : {}) })) };
}
function projectCacheDiagnostics(v) {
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
function combineCounters(items) {
    const result = { ...Object.fromEntries(exports.COUNTER_KEYS.map(key => [key, 0])), outputTokens: 0, hitRate: null, coverage: 0 };
    for (const item of items) {
        for (const key of exports.COUNTER_KEYS)
            result[key] += item[key];
        result.outputTokens = (result.outputTokens ?? 0) + (item.outputTokens ?? 0);
        if (item.since && (!result.since || item.since < result.since))
            result.since = item.since;
        if (item.lastAt && (!result.lastAt || item.lastAt > result.lastAt))
            result.lastAt = item.lastAt;
    }
    result.hitRate = result.knownPromptTokens > 0 ? result.cachedTokens / result.knownPromptTokens : null;
    result.coverage = result.requests > 0 ? result.cacheReportedRequests / result.requests : 0;
    return result;
}
/**
 * Derived metrics for CacheCounters or a CacheTokenPoint: total = input + output; hit = cache read;
 * miss = known input - hit (Claude cache writes are misses); unknown = input without a reported cache-read field.
 */
function tokenBreakdown(v) {
    const output = v.outputTokens ?? 0;
    return { total: v.promptTokens + output, input: v.promptTokens, output, hit: v.cachedTokens,
        miss: Math.max(0, v.knownPromptTokens - v.cachedTokens), unknown: Math.max(0, v.promptTokens - v.knownPromptTokens), written: v.writtenTokens,
        hitRate: v.knownPromptTokens > 0 ? v.cachedTokens / v.knownPromptTokens : null };
}
/** Model-dimension key used by the panel selector and by sample filtering. */
const cacheDimensionKey = (v) => JSON.stringify([v.modelId, v.profile, v.protocol, v.purpose ?? '']);
exports.cacheDimensionKey = cacheDimensionKey;
function combinePoints(items, at) {
    const result = { at, requests: 0, promptTokens: 0, knownPromptTokens: 0, cachedTokens: 0, writtenTokens: 0, outputTokens: 0 };
    for (const item of items)
        for (const key of POINT_KEYS)
            result[key] += item[key];
    return result;
}
function byHour(points, keep = () => true) {
    const groups = new Map();
    for (const point of points) {
        const hour = hourOf(Date.parse(point.at));
        if (Number.isFinite(hour) && keep(hour))
            groups.set(hour, [...(groups.get(hour) ?? []), point]);
    }
    return groups;
}
/**
 * Sparse hourly buckets of a provider, or of every model dimension matching `model` (a cacheDimensionKey) merged per hour.
 * undefined means the host predates hourly buckets; an unknown model key yields [].
 */
function selectHourly(provider, model = '') {
    if (!provider.hourly)
        return undefined;
    const rows = model ? provider.models.filter(item => (0, exports.cacheDimensionKey)(item) === model) : undefined;
    if (rows?.some(item => !item.hourly))
        return undefined;
    const points = rows ? rows.flatMap(item => item.hourly ?? []) : provider.hourly;
    return [...byHour(points)].sort(([a], [b]) => a - b).map(([hour, items]) => combinePoints(items, new Date(hour).toISOString()));
}
/** Dense series of `hours` UTC-hour buckets ending with the hour containing `now`; empty hours are zero, outside points dropped. */
function fillHourly(points, now, hours = 24) {
    if (!Number.isFinite(now))
        return [];
    const span = Number.isSafeInteger(hours) && hours >= 1 && hours <= MAX_HOURLY ? hours : 24;
    const last = hourOf(now), first = last - (span - 1) * HOUR_MS;
    const groups = byHour(points, hour => hour >= first && hour <= last);
    return Array.from({ length: span }, (_, i) => combinePoints(groups.get(first + i * HOUR_MS) ?? [], new Date(first + i * HOUR_MS).toISOString()));
}
/**
 * Recent-window samples in their original (ascending) order. `model` '' or absent = every dimension;
 * `sessionTag` absent = every session, otherwise an exact match ('' matches nothing). undefined means an older host.
 */
function selectSamples(provider, filter = {}) {
    return provider.samples?.filter(item => (!filter.model || (0, exports.cacheDimensionKey)(item) === filter.model)
        && (filter.sessionTag === undefined || item.sessionTag === filter.sessionTag)).map(item => ({ ...item }));
}
exports.PREFIX_CHANGE_LABELS = { cold: '首次观测', model: '模型变化', profile: '身份模板变化', protocol: '协议变化', endpoint: '上游地址变化',
    'cache-key': '缓存键变化', system: '系统指令变化', tools: '工具定义变化', parameters: '请求参数变化', history: '历史消息改写', append: '仅追加消息', unchanged: '前缀保持一致', unknown: '超出比较范围' };

},
"/client/cache-panel.js": function(require,module,exports) {
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.selectCacheCounters = selectCacheCounters;
exports.CacheInspector = CacheInspector;
const React = __importStar(require("react"));
const cache_model_js_1 = require("./cache-model.js");
const cache_format_js_1 = require("./cache-format.js");
const cache_chart_js_1 = require("./cache-chart.js");
const h = React.createElement;
const dimensionKey = (value) => (0, cache_model_js_1.cacheDimensionKey)(value);
const dimensionLabel = (value) => [value.modelId || '未知模型', value.profile, value.protocol, value.purpose].filter(Boolean).join(' · ');
const FLAGS = [['缺 usage', 'missingUsageRequests'], ['字段未知', 'unknownCacheRequests'], ['用量异常', 'invalidUsageRequests'],
    ['首次观测', 'coldRequests'], ['会话回退', 'fallbackRequests'], ['同轮多次', 'retryRequests']];
function selectCacheCounters(report, view, sessionTag, model) {
    if (view !== 'session' && !model)
        return view === 'recent' ? report.recent : report.lifetime;
    const rows = view === 'session' ? report.sessions.filter(item => item.sessionTag === sessionTag) : report.models;
    return (0, cache_model_js_1.combineCounters)(rows.filter(item => !model || dimensionKey(item) === model).map(item => view === 'recent' ? item.recent : item.counters));
}
/** CC Switch style: filter toolbar, four KPI tabs that switch the chart metric, collapsible bar chart, data-quality footer. */
function CacheInspector({ state, providerId }) {
    const [view, setView] = React.useState('recent');
    const [sessionChoice, setSessionChoice] = React.useState('');
    const [modelChoice, setModelChoice] = React.useState('');
    const [metric, setMetric] = React.useState('total');
    const [chartOpen, setChartOpen] = React.useState(true);
    const uid = 'pcs-cache-' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const report = state.runtime.cacheReport;
    const provider = report?.providers.find(item => item.providerId === providerId);
    const sessions = [...new Set(provider?.sessions.map(item => item.sessionTag).filter(Boolean) ?? [])];
    const chosenSession = sessions.includes(sessionChoice) ? sessionChoice : provider?.latestSessionTag ?? sessions[0] ?? '';
    const model = provider?.models.some(item => dimensionKey(item) === modelChoice) ? modelChoice : '';
    const counters = provider ? selectCacheCounters(provider, view, chosenSession, model) : (0, cache_model_js_1.combineCounters)([]);
    const windowSize = report?.windowSize ?? 20;
    const chart = (0, cache_format_js_1.buildCacheChart)(provider, { view, sessionTag: chosenSession, model, now: Date.now(), hours: report?.hourlyWindow ?? 24, windowSize });
    // 0.5 hosts omit outputTokens: the total then covers input only and output reads — instead of 0.
    const kpis = (0, cache_format_js_1.cacheKpis)(counters, (0, cache_format_js_1.outputReported)(report));
    const onTabKey = (event) => {
        const index = cache_format_js_1.CACHE_METRICS.indexOf(metric), count = cache_format_js_1.CACHE_METRICS.length;
        const next = event.key === 'ArrowRight' ? (index + 1) % count : event.key === 'ArrowLeft' ? (index + count - 1) % count : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1;
        if (next < 0)
            return;
        event.preventDefault();
        setMetric(cache_format_js_1.CACHE_METRICS[next]);
        event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
    };
    const filter = (label, control, className = '') => h('label', { className: 'pcs-cache-filter' + className }, h('span', null, label), control);
    const extra = (counters.cancelled ? ' · 取消 ' + counters.cancelled : '') + (counters.incomplete ? ' · 未完整 ' + counters.incomplete : '');
    return h('article', { className: 'pcs-card pcs-cache-inspector', 'aria-label': '缓存统计' }, h('div', { className: 'pcs-card-head' }, h('div', null, h('div', { className: 'pcs-card-kicker' }, 'CACHE INSIGHTS'), h('h3', null, '缓存统计')), h('span', { className: 'pcs-small pcs-muted' }, '每 5 秒自动更新')), h('div', { className: 'pcs-card-body' }, h('div', { className: 'pcs-cache-toolbar' }, filter('统计范围', h('select', { className: 'pcs-control', 'aria-label': '缓存统计范围', value: view, onChange: (e) => setView(e.currentTarget.value) }, h('option', { value: 'recent' }, '最近 ' + windowSize + ' 次 HTTP'), h('option', { value: 'lifetime' }, '本次运行累计'), h('option', { value: 'session' }, '指定会话累计'))), filter('模型维度', h('select', { className: 'pcs-control', 'aria-label': '缓存模型维度', value: model, onChange: (e) => setModelChoice(e.currentTarget.value) }, h('option', { value: '' }, '全部模型 / 身份 / 协议'), ...(provider?.models.map(item => h('option', { key: dimensionKey(item), value: dimensionKey(item) }, dimensionLabel(item))) ?? []))), view === 'session' ? filter('会话摘要', h('select', { className: 'pcs-control pcs-code', 'aria-label': '缓存会话摘要', value: chosenSession, onChange: (e) => setSessionChoice(e.currentTarget.value) }, !sessions.length ? h('option', { value: '' }, '暂无会话') : null, ...sessions.map(tag => h('option', { value: tag, key: tag }, (tag === provider?.latestSessionTag ? '最近活动 · ' : '') + tag))), ' is-session') : null, h('span', { className: 'pcs-cache-requests', title: '计数均为上游 HTTP 尝试（含重试），不是对话轮次。成功 ' + counters.success + ' · 失败 ' + counters.failed + ' · 取消 ' + counters.cancelled + ' · 未完整 ' + counters.incomplete }, h('strong', null, (0, cache_format_js_1.exactNumber)(counters.requests)), ' 次 HTTP · 成功 ' + counters.success + ' · 失败 ' + counters.failed + extra)), h('div', { className: 'pcs-cache-board' + (chartOpen ? '' : ' is-collapsed') }, h('div', { className: 'pcs-cache-kpis', role: 'tablist', 'aria-label': '缓存图表指标', onKeyDown: onTabKey }, ...cache_format_js_1.CACHE_METRICS.map(id => {
        const selected = id === metric, info = cache_format_js_1.CACHE_METRIC_INFO[id], kpi = kpis[id];
        return h('button', { key: id, type: 'button', role: 'tab', id: uid + '-tab-' + id, className: 'pcs-cache-kpi is-' + id + (selected ? ' is-selected' : ''),
            'aria-selected': selected, 'aria-controls': uid + '-chart', 'aria-describedby': uid + '-help-' + id, tabIndex: selected ? 0 : -1, onClick: () => setMetric(id) }, h('span', { className: 'pcs-cache-kpi-label' }, info.label, h('span', { className: 'pcs-cache-help', title: info.help, 'aria-hidden': true }, '?')), h('strong', { className: 'pcs-cache-kpi-value', title: kpi.title }, kpi.text), h('small', { className: 'pcs-cache-kpi-detail', title: kpi.detailTitle }, ...(kpi.compact ? [h('span', { key: 'full', className: 'pcs-cache-kpi-full' }, kpi.detail),
            h('span', { key: 'compact', className: 'pcs-cache-kpi-compact' }, kpi.compact)] : [kpi.detail])), h('span', { className: 'pcs-cache-sr', id: uid + '-help-' + id }, kpi.title + '。' + kpi.detailTitle + '。' + info.help));
    })), h('div', { className: 'pcs-cache-seam' }, h('button', { type: 'button', className: 'pcs-cache-toggle', 'aria-expanded': chartOpen, 'aria-controls': uid + '-chart',
        'aria-label': chartOpen ? '收起图表' : '展开图表', title: chartOpen ? '收起图表' : '展开图表', onClick: () => setChartOpen(open => !open) }, h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true, focusable: 'false' }, h('path', { d: 'M4 6l4 4 4-4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' })))), h(cache_chart_js_1.CacheChart, { id: uid + '-chart', labelledBy: uid + '-tab-' + metric, hidden: !chartOpen, metric, data: chart })), h('div', { className: 'pcs-cache-foot' }, h('span', { className: 'pcs-cache-foot-title' }, '数据质量'), ...FLAGS.map(([label, key]) => h('span', { key, className: 'pcs-cache-flag' + (counters[key] ? '' : ' is-zero') }, label, h('strong', null, String(counters[key])))), h('span', { className: 'pcs-cache-foot-note', title: '命中率 = 缓存读取 Token / 已明确报告缓存字段的总输入 Token；Claude 总输入含普通输入、缓存读取和写入。' }, '缺少缓存字段记为未知；明确返回 0 才计零命中。'))));
}

},
"/client/cache-styles.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CACHE_CSS = void 0;
/** Cache inspector (CC Switch style KPI tabs + bar chart). Every rule is scoped under .pcs-cache-inspector; shared tokens come from PANEL_CSS. */
exports.CACHE_CSS = String.raw `
.pcs-cache-inspector {
  --pcs-cache-hit: #14958a; --pcs-cache-miss: #e08a2c; --pcs-cache-unknown: #c3ccd1; --pcs-cache-output: #5b8def; --pcs-cache-write: #8f7ae6;
  --pcs-cache-tab: color-mix(in srgb, var(--pcs-layer) 75%, var(--pcs-bg)); --pcs-cache-grid: color-mix(in srgb, var(--pcs-border) 72%, transparent);
  --pcs-cache-tip-shadow: 0 8px 24px #0b1f2724; --pcs-cache-r: var(--pcs-radius-lg, 12px);
  container: pcs-cache / inline-size;
}
@media (prefers-color-scheme: dark) {
  .pcs-cache-inspector { --pcs-cache-hit: #5dc9ba; --pcs-cache-miss: #f0b45a; --pcs-cache-unknown: #4b5a62; --pcs-cache-output: #8fb1ff; --pcs-cache-write: #b3a5f5; --pcs-cache-tip-shadow: 0 8px 24px #00000059; }
}
[data-theme="dark"] .pcs-cache-inspector, .dark .pcs-cache-inspector { --pcs-cache-hit: #5dc9ba; --pcs-cache-miss: #f0b45a; --pcs-cache-unknown: #4b5a62; --pcs-cache-output: #8fb1ff; --pcs-cache-write: #b3a5f5; --pcs-cache-tip-shadow: 0 8px 24px #00000059; }
[data-theme="light"] .pcs-cache-inspector, .light .pcs-cache-inspector { --pcs-cache-hit: #14958a; --pcs-cache-miss: #e08a2c; --pcs-cache-unknown: #c3ccd1; --pcs-cache-output: #5b8def; --pcs-cache-write: #8f7ae6; --pcs-cache-tip-shadow: 0 8px 24px #0b1f2724; }
.pcs-cache-inspector .is-hit { --pcs-cache-tone: var(--pcs-cache-hit); }
.pcs-cache-inspector .is-miss { --pcs-cache-tone: var(--pcs-cache-miss); }
.pcs-cache-inspector .is-unknown { --pcs-cache-tone: var(--pcs-cache-unknown); }
.pcs-cache-inspector .is-output { --pcs-cache-tone: var(--pcs-cache-output); }
.pcs-cache-inspector .is-write { --pcs-cache-tone: var(--pcs-cache-write); }
.pcs-cache-inspector .pcs-cache-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.pcs-cache-inspector .pcs-cache-toolbar { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 12px; margin-bottom: 14px; }
.pcs-cache-inspector .pcs-cache-filter { display: grid; gap: 4px; flex: 0 1 210px; min-width: 150px; }
.pcs-cache-inspector .pcs-cache-filter.is-session { flex-basis: 270px; }
.pcs-cache-inspector .pcs-cache-filter > span { color: var(--pcs-muted); font-size: 11px; line-height: 1.4; font-weight: 600; }
.pcs-cache-inspector .pcs-cache-requests { margin-left: auto; padding-bottom: 8px; color: var(--pcs-muted); font-size: 11px; line-height: 1.5; text-align: right; font-variant-numeric: tabular-nums; }
.pcs-cache-inspector .pcs-cache-requests strong { color: var(--pcs-fg); font-size: 13px; font-weight: 650; }

.pcs-cache-inspector .pcs-cache-board { position: relative; border: 1px solid var(--pcs-border); border-radius: var(--pcs-cache-r); background: var(--pcs-bg); }
.pcs-cache-inspector .pcs-cache-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-bottom: 1px solid var(--pcs-border); border-radius: calc(var(--pcs-cache-r) - 1px) calc(var(--pcs-cache-r) - 1px) 0 0; overflow: hidden; }
.pcs-cache-inspector .is-collapsed .pcs-cache-kpis { border-bottom: 0; border-radius: calc(var(--pcs-cache-r) - 1px); }
.pcs-cache-inspector .pcs-cache-kpi { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; margin: 0; padding: 12px 16px 13px; border: 0; border-right: 1px solid var(--pcs-border); border-radius: 0; color: var(--pcs-muted); background: var(--pcs-cache-tab); text-align: left; transition: background-color .15s, color .15s; }
.pcs-cache-inspector .pcs-cache-kpi:last-child { border-right: 0; }
.pcs-cache-inspector .pcs-cache-kpi:hover { background: color-mix(in srgb, var(--pcs-cache-tab) 50%, var(--pcs-bg)); }
.pcs-cache-inspector .pcs-cache-kpi.is-selected { color: var(--pcs-fg); background: var(--pcs-bg); }
.pcs-cache-inspector .pcs-cache-kpi::after { content: ''; position: absolute; left: 16px; right: 16px; bottom: 0; height: 2px; border-radius: 2px 2px 0 0; background: transparent; }
.pcs-cache-inspector .pcs-cache-kpi.is-selected::after { background: var(--pcs-fg); }
.pcs-cache-inspector .pcs-cache-kpi:focus-visible { outline: 2px solid var(--pcs-brand); outline-offset: -3px; }
.pcs-cache-inspector .pcs-cache-kpi-label { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; font-size: 12px; line-height: 1.4; font-weight: 550; white-space: nowrap; }
.pcs-cache-inspector .pcs-cache-kpi.is-hit .pcs-cache-kpi-label::before, .pcs-cache-inspector .pcs-cache-kpi.is-miss .pcs-cache-kpi-label::before { content: ''; flex: 0 0 7px; width: 7px; height: 7px; border-radius: 2px; background: var(--pcs-cache-tone); }
.pcs-cache-inspector .pcs-cache-help { display: inline-grid; place-items: center; flex: 0 0 13px; width: 13px; height: 13px; border: 1px solid currentColor; border-radius: 50%; font-size: 9px; line-height: 1; font-weight: 700; opacity: .65; cursor: help; }
.pcs-cache-inspector .pcs-cache-kpi-value { display: block; max-width: 100%; color: color-mix(in srgb, var(--pcs-fg) 78%, var(--pcs-muted)); font-size: 22px; line-height: 1.25; font-weight: 650; letter-spacing: -.015em; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pcs-cache-inspector .pcs-cache-kpi.is-selected .pcs-cache-kpi-value { color: var(--pcs-fg); }
.pcs-cache-inspector .pcs-cache-kpi-detail { display: block; max-width: 100%; color: var(--pcs-muted); font-size: 11px; line-height: 1.45; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.pcs-cache-inspector .pcs-cache-seam { position: relative; z-index: 2; height: 0; }
.pcs-cache-inspector .pcs-cache-toggle { position: absolute; left: 50%; top: 0; display: grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 1px solid var(--pcs-border); border-radius: 50%; color: var(--pcs-muted); background: var(--pcs-bg); box-shadow: 0 1px 3px #173d4914; transform: translate(-50%, -50%); transition: color .15s, border-color .15s; }
.pcs-cache-inspector .pcs-cache-toggle:hover { color: var(--pcs-fg); border-color: var(--pcs-hover-border, var(--pcs-border)); }
.pcs-cache-inspector .pcs-cache-toggle svg { display: block; transition: transform .2s; }
.pcs-cache-inspector .pcs-cache-toggle[aria-expanded="true"] svg { transform: rotate(180deg); }

.pcs-cache-inspector .pcs-cache-chart { padding: 20px 16px 12px; }
.pcs-cache-inspector .pcs-cache-chart[hidden] { display: none; }
.pcs-cache-inspector .pcs-cache-chart-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 16px; margin-bottom: 12px; }
.pcs-cache-inspector .pcs-cache-chart-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; min-width: 0; }
.pcs-cache-inspector .pcs-cache-chart-title strong { color: var(--pcs-fg); font-size: 12px; font-weight: 650; }
.pcs-cache-inspector .pcs-cache-chart-title span { color: var(--pcs-muted); font-size: 11px; }
.pcs-cache-inspector .pcs-cache-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 0; padding: 0; list-style: none; color: var(--pcs-muted); font-size: 11px; line-height: 1.5; }
.pcs-cache-inspector .pcs-cache-legend li { display: inline-flex; align-items: center; gap: 5px; }
.pcs-cache-inspector .pcs-cache-swatch { display: inline-block; flex: 0 0 8px; width: 8px; height: 8px; border-radius: 2px; background: var(--pcs-cache-tone, currentColor); }
.pcs-cache-inspector .pcs-cache-swatch.is-none { background: repeating-linear-gradient(135deg, var(--pcs-cache-unknown) 0 2px, transparent 2px 4px); box-shadow: inset 0 0 0 1px var(--pcs-cache-unknown); }
.pcs-cache-inspector .pcs-cache-chart-empty { display: grid; place-items: center; min-height: 150px; padding: 16px; border: 1px dashed var(--pcs-border); border-radius: var(--pcs-radius, 8px); color: var(--pcs-muted); background: var(--pcs-field, var(--pcs-layer)); font-size: 12px; line-height: 1.6; text-align: center; }
.pcs-cache-inspector .pcs-cache-plot { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: 160px auto; column-gap: 10px; }
.pcs-cache-inspector .pcs-cache-yaxis { position: relative; grid-area: 1 / 1; min-width: 30px; color: var(--pcs-muted); font-size: 10px; line-height: 1; text-align: right; font-variant-numeric: tabular-nums; }
.pcs-cache-inspector .pcs-cache-yaxis span { position: absolute; right: 0; transform: translateY(50%); white-space: nowrap; }
.pcs-cache-inspector .pcs-cache-area { position: relative; grid-area: 1 / 2; min-width: 0; }
.pcs-cache-inspector .pcs-cache-canvas { position: absolute; inset: 0; border-radius: 4px; }
.pcs-cache-inspector .pcs-cache-canvas:focus { outline: none; }
.pcs-cache-inspector .pcs-cache-canvas:focus-visible { outline: 2px solid var(--pcs-brand); outline-offset: 4px; }
.pcs-cache-inspector .pcs-cache-gridline { position: absolute; left: 0; right: 0; height: 0; border-top: 1px solid var(--pcs-cache-grid); }
.pcs-cache-inspector .pcs-cache-gridline.is-base { border-top-color: var(--pcs-border); }
.pcs-cache-inspector .pcs-cache-bars { position: absolute; inset: 0; display: flex; align-items: stretch; }
.pcs-cache-inspector .pcs-cache-bar { position: relative; display: flex; flex: 1 1 0; align-items: flex-end; justify-content: center; min-width: 0; }
.pcs-cache-inspector .pcs-cache-bar::before { content: ''; position: absolute; inset: -4px 1px 0; border-radius: 4px 4px 0 0; background: transparent; transition: background-color .12s; }
.pcs-cache-inspector .pcs-cache-bar.is-active::before { background: color-mix(in srgb, var(--pcs-fg) 6%, transparent); }
.pcs-cache-inspector .pcs-cache-stack { position: relative; display: flex; flex-direction: column-reverse; width: 60%; min-width: 3px; max-width: 36px; border-radius: 3px 3px 1px 1px; overflow: hidden; transition: height .3s ease, opacity .12s; }
.pcs-cache-inspector .pcs-cache-stack.has-value { min-height: 2px; }
.pcs-cache-inspector .pcs-cache-stack.is-none { height: 10px; background: repeating-linear-gradient(135deg, var(--pcs-cache-unknown) 0 2px, transparent 2px 5px); box-shadow: inset 0 0 0 1px var(--pcs-cache-unknown); }
.pcs-cache-inspector .pcs-cache-bars:has(.is-active) .pcs-cache-bar:not(.is-active) .pcs-cache-stack { opacity: .5; }
.pcs-cache-inspector .pcs-cache-seg { display: block; flex: none; background: var(--pcs-cache-tone); }
.pcs-cache-inspector .pcs-cache-chart-note { position: absolute; left: 0; right: 0; bottom: 36%; margin: 0; padding: 0 12px; color: var(--pcs-muted); font-size: 11px; line-height: 1.5; text-align: center; pointer-events: none; }
.pcs-cache-inspector .pcs-cache-tip { position: absolute; top: 0; z-index: 3; display: grid; gap: 3px; width: max-content; min-width: 150px; max-width: min(260px, 66%); padding: 9px 11px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius, 8px); color: var(--pcs-fg); background: var(--pcs-bg); box-shadow: var(--pcs-cache-tip-shadow); font-size: 11px; line-height: 1.45; pointer-events: none; }
.pcs-cache-inspector .pcs-cache-tip > strong { font-size: 12px; font-weight: 650; }
.pcs-cache-inspector .pcs-cache-tip > span { color: var(--pcs-muted); overflow-wrap: anywhere; }
.pcs-cache-inspector .pcs-cache-tip dl { display: grid; grid-template-columns: auto auto; gap: 2px 16px; margin: 3px 0 0; }
.pcs-cache-inspector .pcs-cache-tip dt { display: flex; align-items: center; gap: 6px; padding-left: 14px; color: var(--pcs-muted); }
.pcs-cache-inspector .pcs-cache-tip dt .pcs-cache-swatch { margin-left: -14px; }
.pcs-cache-inspector .pcs-cache-tip dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
.pcs-cache-inspector .pcs-cache-tip .is-current { color: var(--pcs-fg); font-weight: 650; }
.pcs-cache-inspector .pcs-cache-xaxis { display: flex; grid-area: 2 / 2; min-width: 0; padding-top: 7px; color: var(--pcs-muted); font-size: 10px; line-height: 1.2; font-variant-numeric: tabular-nums; }
.pcs-cache-inspector .pcs-cache-xaxis span { display: flex; flex: 1 1 0; justify-content: center; min-width: 0; white-space: nowrap; }

.pcs-cache-inspector .pcs-cache-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin-top: 16px; color: var(--pcs-muted); font-size: 11px; line-height: 1.5; }
.pcs-cache-inspector .pcs-cache-foot-title { font-weight: 650; letter-spacing: .04em; }
.pcs-cache-inspector .pcs-cache-flag { display: inline-flex; align-items: baseline; gap: 4px; white-space: nowrap; }
.pcs-cache-inspector .pcs-cache-flag strong { color: var(--pcs-fg); font-weight: 650; font-variant-numeric: tabular-nums; }
.pcs-cache-inspector .pcs-cache-flag.is-zero { opacity: .6; }
.pcs-cache-inspector .pcs-cache-flag.is-zero strong { color: inherit; font-weight: 500; }
.pcs-cache-inspector .pcs-cache-foot-note { margin-left: auto; }
.pcs-cache-inspector .pcs-cache-kpi-compact { display: none; }
@media (prefers-reduced-motion: reduce) {
  .pcs-cache-inspector .pcs-cache-kpi, .pcs-cache-inspector .pcs-cache-toggle, .pcs-cache-inspector .pcs-cache-toggle svg, .pcs-cache-inspector .pcs-cache-bar::before, .pcs-cache-inspector .pcs-cache-stack { transition: none; }
}
@container pcs-cache (max-width: 760px) {
  .pcs-cache-inspector .pcs-cache-kpi { padding: 11px 12px 12px; }
  .pcs-cache-inspector .pcs-cache-kpi::after { left: 12px; right: 12px; }
  .pcs-cache-inspector .pcs-cache-kpi-label { font-size: 11px; }
  .pcs-cache-inspector .pcs-cache-kpi-value { font-size: 19px; }
  .pcs-cache-inspector .pcs-cache-foot-note { flex-basis: 100%; margin-left: 0; }
}
@container pcs-cache (max-width: 520px) {
  .pcs-cache-inspector .pcs-cache-toolbar { gap: 8px; }
  .pcs-cache-inspector .pcs-cache-filter { flex: 1 1 calc(50% - 4px); min-width: 0; }
  .pcs-cache-inspector .pcs-cache-filter.is-session { flex-basis: 100%; }
  .pcs-cache-inspector .pcs-cache-requests { flex-basis: 100%; margin-left: 0; padding-bottom: 0; text-align: left; }
  .pcs-cache-inspector .pcs-cache-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pcs-cache-inspector .pcs-cache-kpi:nth-child(2n) { border-right: 0; }
  .pcs-cache-inspector .pcs-cache-kpi:nth-child(-n + 2) { border-bottom: 1px solid var(--pcs-border); }
  .pcs-cache-inspector .pcs-cache-kpi-full { display: none; }
  .pcs-cache-inspector .pcs-cache-kpi-compact { display: inline; }
  .pcs-cache-inspector .pcs-cache-chart { padding: 18px 12px 10px; }
  .pcs-cache-inspector .pcs-cache-plot { grid-template-rows: 140px auto; column-gap: 8px; }
  .pcs-cache-inspector .pcs-cache-stack { width: 68%; }
  .pcs-cache-inspector .pcs-cache-xaxis .is-minor { visibility: hidden; }
}
`;

},
"/client/index.js": function(require,module,exports) {
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.inject = exports.name = void 0;
exports.ProviderClientPanel = ProviderClientPanel;
exports.ProviderClientPage = ProviderClientPage;
exports.apply = apply;
const React = __importStar(require("react"));
const types_js_1 = require("../types.js");
const model_js_1 = require("./model.js");
const slots_js_1 = require("./slots.js");
const brand_js_1 = require("./brand.js");
const styles_js_1 = require("./styles.js");
const cache_styles_js_1 = require("./cache-styles.js");
const cache_panel_js_1 = require("./cache-panel.js");
const h = React.createElement;
const CLIENTS = [
    { id: 'none', label: '原样请求', short: 'N', description: '保持原始请求' },
    { id: 'claude-code', label: 'Claude Code', short: 'C', description: 'Anthropic Messages' },
    { id: 'codex', label: 'Codex', short: 'C', description: 'OpenAI Responses' },
    { id: 'antigravity', label: 'Antigravity', short: 'A', description: 'Gemini GenerateContent' },
];
const clientLabel = (client) => CLIENTS.find(item => item.id === client)?.label ?? client;
function hostOf(url) {
    if (!url)
        return '默认端点';
    try {
        return new URL(url).host;
    }
    catch {
        return url;
    }
}
/** Decorative monogram for a provider row; the accessible name stays the provider label. */
const initialOf = (label) => (Array.from(label.trim())[0] ?? '?').toUpperCase();
const SidebarIcon = ({ size = 16 }) => h('span', {
    className: 'pcs-sidebar-logo', 'aria-hidden': true,
    style: {
        display: 'inline-block', flexShrink: 0, backgroundColor: 'currentColor', verticalAlign: 'middle',
        width: size, height: size,
        WebkitMaskPosition: 'center', maskPosition: 'center', WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
        WebkitMaskImage: `url("${brand_js_1.MONO_LOGO_DATA_URI}")`, maskImage: `url("${brand_js_1.MONO_LOGO_DATA_URI}")`,
    },
});
function statusLabel(transport) {
    return transport === 'active' ? '接入已就绪' : transport === 'waiting' ? '等待接入' : '暂不可用';
}
function ProviderClientPanel({ api: providedApi } = {}) {
    const api = React.useMemo(() => providedApi ?? (0, model_js_1.createPanelApi)(), [providedApi]);
    const [session, setSession] = React.useState(model_js_1.emptyEditorSession);
    const [busy, setBusy] = React.useState(null);
    const [adding, setAdding] = React.useState(false);
    const [error, setError] = React.useState('');
    const [notice, setNotice] = React.useState('');
    const alive = React.useRef(false);
    const sequence = React.useRef(0);
    const pending = React.useRef(false);
    const abort = React.useRef(null);
    const current = React.useRef(session);
    current.current = session;
    const fieldId = 'pcs-' + React.useId().replace(/:/g, '');
    const run = React.useCallback(async (operation, request, savedProviderId, success) => {
        if (pending.current || !alive.current)
            return;
        pending.current = true;
        const ticket = ++sequence.current;
        const controller = new AbortController();
        abort.current = controller;
        let timedOut = false;
        const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 20_000);
        setBusy(operation);
        setError('');
        setNotice('');
        try {
            const reply = await api.call(request, controller.signal);
            if (!alive.current || ticket !== sequence.current)
                return;
            if (!reply.state)
                throw new Error('服务未返回最新状态。');
            setSession(previous => {
                const next = (0, model_js_1.reconcileState)(previous, reply.state, savedProviderId);
                const added = savedProviderId !== undefined && request.action === 'add' && next.drafts[savedProviderId] !== undefined;
                return added ? { ...next, selectedProviderId: savedProviderId } : next;
            });
            setAdding(false);
            setNotice(success ?? (operation === 'save' ? '已保存，立即生效。' : '已读取最新状态。'));
        }
        catch (failure) {
            if (!alive.current || ticket !== sequence.current)
                return;
            if ((0, model_js_1.isRevisionConflict)(failure)) {
                setSession(model_js_1.markRevisionConflict);
                setError('配置已在别处更新，请先刷新，再重新保存。');
            }
            else {
                setError(timedOut ? '读取超时，请重试。'
                    : (0, model_js_1.redactText)(failure instanceof Error ? failure.message : '请求未完成，请重试。'));
            }
        }
        finally {
            clearTimeout(timeout);
            if (alive.current && ticket === sequence.current) {
                pending.current = false;
                abort.current = null;
                setBusy(null);
            }
        }
    }, [api]);
    /** Commits membership plus rule edits for the whole panel in one revision. */
    const commitChanges = React.useCallback(async () => {
        if (pending.current || !alive.current)
            return;
        pending.current = true;
        const ticket = ++sequence.current;
        const controller = new AbortController();
        abort.current = controller;
        let timedOut = false;
        const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 20_000);
        setBusy('save');
        setError('');
        setNotice('');
        try {
            const request = (0, model_js_1.buildCommitRequest)(current.current);
            const reply = await api.call(request, controller.signal);
            if (!alive.current || ticket !== sequence.current)
                return;
            if (!reply.state)
                throw new Error('服务未返回最新状态。');
            setSession((0, model_js_1.reconcileState)(current.current, reply.state));
            setNotice('已保存，立即生效。');
        }
        catch (failure) {
            if (!alive.current || ticket !== sequence.current)
                return;
            if ((0, model_js_1.isRevisionConflict)(failure)) {
                setSession(model_js_1.markRevisionConflict);
                setError('配置已在别处更新，请先刷新，再重新保存。');
            }
            else {
                setError(timedOut ? '读取超时，请重试。'
                    : (0, model_js_1.redactText)(failure instanceof Error ? failure.message : '请求未完成，请重试。'));
            }
        }
        finally {
            clearTimeout(timeout);
            if (alive.current && ticket === sequence.current) {
                pending.current = false;
                abort.current = null;
                setBusy(null);
            }
        }
    }, [api]);
    React.useEffect(() => {
        alive.current = true;
        void run('refresh', { action: 'state' });
        return () => { alive.current = false; sequence.current++; pending.current = false; abort.current?.abort(); };
    }, [run]);
    React.useEffect(() => {
        let disposed = false, polling = false;
        let controller;
        const timer = setInterval(() => {
            if (polling || pending.current || !current.current.snapshot || document.visibilityState === 'hidden')
                return;
            polling = true;
            const ticket = sequence.current;
            controller = new AbortController();
            const timeout = setTimeout(() => controller?.abort(), 4500);
            void api.call({ action: 'state' }, controller.signal).then(reply => {
                if (disposed || !alive.current || pending.current || ticket !== sequence.current || !reply.state)
                    return;
                // Refresh only runtime so polling preserves the draft, baseline and configuration revision.
                setSession(previous => previous.snapshot ? { ...previous, snapshot: { ...previous.snapshot, runtime: reply.state.runtime } } : previous);
            }).catch(() => { }).finally(() => { clearTimeout(timeout); polling = false; });
        }, 5000);
        return () => { disposed = true; clearInterval(timer); controller?.abort(); };
    }, [api]);
    const snapshot = session.snapshot;
    const providers = (0, model_js_1.panelProviders)(session);
    const catalog = snapshot ? (0, model_js_1.configuredProviders)(snapshot.providers) : [];
    const available = snapshot ? (0, model_js_1.addableProviders)(session) : [];
    const transportActive = snapshot?.runtime.transport === 'active';
    const simulating = snapshot ? (0, model_js_1.simulatingRules)(snapshot, providers) : [];
    const dirtyIds = snapshot ? (0, model_js_1.dirtyProviderIds)(session) : [];
    const blocked = busy !== null;
    const patchFor = (providerId, change) => {
        if (pending.current)
            return;
        setError('');
        setNotice('');
        setSession(previous => (0, model_js_1.updateDraft)(previous, providerId, change));
    };
    const chooseProvider = (id) => {
        if (pending.current)
            return;
        setError('');
        setNotice('');
        setSession(previous => (0, model_js_1.selectProvider)(previous, id));
    };
    const saveAll = () => {
        try {
            if (!(0, model_js_1.dirtyProviderIds)(current.current).length)
                return;
            void commitChanges();
        }
        catch (failure) {
            setError(failure instanceof Error ? failure.message : '请检查规则。');
        }
    };
    const addProviderRow = (id) => {
        setError('');
        setNotice('');
        setAdding(false);
        setSession(previous => (0, model_js_1.addProviderToPanel)(previous, id));
    };
    const removeProviderRow = (id) => {
        setError('');
        setNotice('');
        setSession(previous => (0, model_js_1.removeProviderFromPanel)(previous, id));
    };
    const button = (text, onClick, options = {}) => h('button', { type: 'button', className: 'pcs-button' + (options.primary ? ' pcs-button-primary' : '') + (options.className ? ' ' + options.className : ''),
        onClick, disabled: blocked || options.disabled }, text);
    const concurrencyStat = snapshot?.runtime.concurrency?.find(item => item.providerId === session.selectedProviderId);
    const board = snapshot ? h('article', { className: 'pcs-card pcs-provider-board', 'aria-labelledby': fieldId + '-board' }, h('div', { className: 'pcs-card-head' }, h('div', null, h('div', { className: 'pcs-card-kicker' }, 'PROVIDERS'), h('div', { className: 'pcs-card-title' }, h('h3', { id: fieldId + '-board' }, '供应商与模拟客户端'), h('span', { className: 'pcs-count', title: '已添加 ' + providers.length + ' / 上限 ' + model_js_1.MAX_PROVIDERS }, providers.length + ' / ' + model_js_1.MAX_PROVIDERS)), h('p', { className: 'pcs-card-sub' }, '按需添加要模拟的供应商，每行独立选择客户端；最多 ' + model_js_1.MAX_PROVIDERS + ' 个。')), h('div', { className: 'pcs-board-actions' }, dirtyIds.length ? h('span', { className: 'pcs-board-dirty' }, dirtyIds.length + ' 项待保存') : h('span', { className: 'pcs-muted pcs-small pcs-board-synced' }, '全部已同步'), button(adding ? '收起' : '新增供应商', () => { setError(''); setNotice(''); setAdding(value => !value); }, { disabled: !available.length || providers.length >= model_js_1.MAX_PROVIDERS }), button(busy === 'save' ? '保存中…' : dirtyIds.length > 1 ? `保存全部 ${dirtyIds.length}` : '保存更改', saveAll, { primary: true, disabled: !dirtyIds.length || session.revisionStale }))), adding ? h('div', { className: 'pcs-add-panel' }, h('div', { className: 'pcs-add-head' }, h('strong', null, '选择要添加的供应商'), h('span', null, '已添加 ' + providers.length + ' / ' + model_js_1.MAX_PROVIDERS)), available.length ? h('div', { className: 'pcs-add-options' }, ...available.map(provider => h('button', { key: provider.id, type: 'button', className: 'pcs-add-option',
        disabled: blocked || providers.length >= model_js_1.MAX_PROVIDERS, onClick: () => addProviderRow(provider.id) }, h('strong', null, provider.label), h('span', null, provider.modelIds.length + ' 模型 · ' + hostOf(provider.baseUrl)))))
        : h('p', { className: 'pcs-muted pcs-add-empty' }, providers.length >= model_js_1.MAX_PROVIDERS ? '已达上限，先移除一个再添加。' : '没有可添加的供应商。')) : null, providers.length ? h('div', { className: 'pcs-provider-table', role: 'table', 'aria-label': '供应商模拟客户端列表' }, h('div', { className: 'pcs-provider-head', role: 'row' }, h('span', { role: 'columnheader' }, '供应商'), h('span', { role: 'columnheader' }, '模型'), h('span', { role: 'columnheader' }, '模拟客户端'), h('span', { role: 'columnheader' }, '并发上限'), h('span', { role: 'columnheader', className: 'pcs-align-end' }, '状态'), h('span', { role: 'columnheader', className: 'pcs-align-end' }, '操作')), ...providers.map(provider => {
        const rowDraft = session.drafts[provider.id];
        const rowForm = rowDraft?.form;
        const rowDirty = rowDraft ? (0, model_js_1.isDraftDirty)(rowDraft) : false;
        const concurrencyText = rowForm?.concurrencyText.trim() ?? '';
        const concurrencyInvalid = concurrencyText !== '' && (!/^\d+$/.test(concurrencyText) || Number(concurrencyText) > 64);
        const rowSaved = snapshot.config.providers[provider.id];
        const live = rowSaved !== undefined && rowSaved.client !== 'none';
        const state = rowDirty ? '未保存' : live ? '模拟中' : '原样';
        const stateClass = rowDirty ? 'is-dirty' : live ? 'is-live' : '';
        return h('div', { key: provider.id, role: 'row',
            className: 'pcs-provider-row' + (provider.id === session.selectedProviderId ? ' is-selected' : '') + (rowDirty ? ' is-dirty' : '') }, h('div', { role: 'cell', className: 'pcs-provider-name' }, h('button', { type: 'button', className: 'pcs-provider-pick', 'aria-pressed': provider.id === session.selectedProviderId,
            onClick: () => chooseProvider(provider.id) }, h('span', { className: 'pcs-provider-avatar', 'aria-hidden': true }, initialOf(provider.label)), h('span', { className: 'pcs-provider-text' }, h('strong', null, provider.label), h('span', { className: 'pcs-provider-meta', title: provider.baseUrl ?? '' }, hostOf(provider.baseUrl) + ' · ' + provider.adapter)))), h('div', { role: 'cell', className: 'pcs-provider-models' }, h('strong', null, String(provider.modelIds.length)), h('span', null, '模型')), h('div', { role: 'cell', className: 'pcs-provider-control' }, h('select', { className: 'pcs-control pcs-row-select', 'aria-label': provider.label + ' 的模拟客户端',
            title: '选择要模拟的客户端档案；同名客户端可能提供多个版本',
            value: rowForm ? (rowForm.client === 'none' ? 'none' : rowForm.profile) : 'none', disabled: blocked || !rowForm,
            onChange: (event) => {
                if (!rowForm)
                    return;
                const value = event.currentTarget.value;
                const profile = snapshot.profiles.find(item => item.id === value);
                if (!profile) {
                    patchFor(provider.id, (0, model_js_1.setDraftClient)(rowForm, 'none', snapshot.profiles));
                    return;
                }
                patchFor(provider.id, { ...(0, model_js_1.setDraftClient)(rowForm, profile.client, snapshot.profiles), profile: profile.id });
            } }, ...CLIENTS.flatMap(client => client.id === 'none'
            ? [h('option', { key: 'none', value: 'none' }, client.label)]
            : (0, model_js_1.selectableProfiles)(snapshot.profiles, client.id).map(profile => h('option', { key: profile.id, value: profile.id, title: profile.label }, client.label + ' · ' + profile.id))))), h('div', { role: 'cell', className: 'pcs-provider-concurrency' }, h('div', { className: 'pcs-concurrency-control' }, h('input', { className: 'pcs-control pcs-row-number' + (concurrencyInvalid ? ' is-invalid' : ''), type: 'number', inputMode: 'numeric',
            min: 0, max: 64, step: 1, value: rowForm?.concurrencyText ?? '', placeholder: '0', title: '并发上限，0 = 不限制（1–64）',
            'aria-label': provider.label + ' 的并发上限', 'aria-invalid': concurrencyInvalid ? 'true' : undefined,
            disabled: blocked || !rowForm,
            onChange: (event) => {
                if (rowForm)
                    patchFor(provider.id, { concurrencyText: event.currentTarget.value });
            } }), h('select', { className: 'pcs-control pcs-row-mode', value: rowForm?.concurrencyMode ?? 'queue',
            title: '超出并发上限时：排队等待或直接报错', 'aria-label': provider.label + ' 超出并发上限时',
            disabled: blocked || !rowForm,
            onChange: (event) => {
                if (rowForm)
                    patchFor(provider.id, { concurrencyMode: event.currentTarget.value === 'reject' ? 'reject' : 'queue' });
            } }, h('option', { value: 'queue' }, '排队'), h('option', { value: 'reject' }, '报错')))), h('div', { role: 'cell', className: 'pcs-provider-state' }, h('span', { className: 'pcs-row-chip ' + stateClass }, h('span', { className: 'pcs-badge-dot', 'aria-hidden': true }), state)), h('div', { role: 'cell', className: 'pcs-provider-remove' }, button('移除', () => removeProviderRow(provider.id), { className: 'pcs-button-quiet pcs-remove-button', disabled: blocked })));
    }))
        : h('div', { className: 'pcs-board-empty' }, h('strong', null, '还没有添加供应商'), h('p', null, '点「新增供应商」从 DSH 已有的 ' + catalog.length + ' 个供应商中选择，最多 ' + model_js_1.MAX_PROVIDERS + ' 个。'), button('新增供应商', () => setAdding(true), { primary: true, disabled: !available.length || blocked }))) : null;
    const selectedProvider = providers.find(provider => provider.id === session.selectedProviderId);
    const selectedDraft = selectedProvider ? session.drafts[selectedProvider.id] : undefined;
    const headerRows = selectedDraft ? selectedDraft.form.headerRows : [];
    const headerProblem = (() => {
        if (!selectedDraft)
            return '';
        try {
            (0, model_js_1.parseHeaderRows)(selectedDraft.form.headerRows);
            return '';
        }
        catch (failure) {
            return failure instanceof Error ? failure.message : '请检查自定义请求头。';
        }
    })();
    const headersCard = selectedProvider && selectedDraft && snapshot
        ? h('article', { className: 'pcs-card pcs-headers-card', 'aria-labelledby': fieldId + '-headers' }, h('div', { className: 'pcs-card-head' }, h('div', null, h('div', { className: 'pcs-card-kicker' }, 'CUSTOM HEADERS'), h('h3', { id: fieldId + '-headers' }, '自定义请求头'), h('p', { className: 'pcs-card-sub' }, '按「名称 / 值」逐行填写，随 ' + clientLabel(selectedDraft.form.client) + ' 伪装请求一起发送。')), h('span', { className: 'pcs-count', title: '当前选中的供应商' }, selectedProvider.label)), h('div', { className: 'pcs-card-body pcs-headers-body' }, selectedDraft.form.client === 'antigravity'
            ? h('div', { className: 'pcs-format-row' }, h('label', { className: 'pcs-format-field' }, h('span', { className: 'pcs-format-label' }, '接口形态'), h('select', { className: 'pcs-control pcs-format-select', value: (0, model_js_1.draftFormat)(selectedDraft.form), disabled: blocked,
                'aria-label': selectedProvider.label + ' 的 antigravity 接口形态',
                onChange: (event) => {
                    patchFor(selectedProvider.id, (0, model_js_1.setDraftFormat)(selectedDraft.form, event.currentTarget.value === 'gemini' ? 'gemini' : 'cloudcode'));
                } }, h('option', { value: 'cloudcode' }, 'Cloud Code · /v1internal（原生 Antigravity）'), h('option', { value: 'gemini' }, 'Gemini 原生 · /v1beta（第三方中转）')), h('span', { className: 'pcs-format-hint' }, '中转站只提供 Gemini 原生接口时选第二项。')), h('label', { className: 'pcs-format-field pcs-budget-field' }, h('span', { className: 'pcs-format-label' }, '输出预算'), h('input', { className: 'pcs-control pcs-budget-input', type: 'number', min: 1, max: 262144, step: 1,
                value: (0, model_js_1.draftMaxOutputTokens)(selectedDraft.form) ?? '', placeholder: '默认（模型上限）', disabled: blocked,
                'aria-label': selectedProvider.label + ' 的单次输出 token 预算',
                onChange: (event) => {
                    const raw = event.currentTarget.value.trim();
                    const parsed = raw ? Number(raw) : undefined;
                    patchFor(selectedProvider.id, (0, model_js_1.setDraftMaxOutputTokens)(selectedDraft.form, parsed !== undefined && Number.isFinite(parsed) ? Math.trunc(parsed) : undefined));
                } }), h('span', { className: 'pcs-format-hint' }, '留空按模型上限；配额紧张时填 8192 / 16384。')))
            : null, h('div', { className: 'pcs-header-list' }, h('div', { className: 'pcs-header-columns', 'aria-hidden': true }, h('span', null, '请求头'), h('span', null, '值'), h('span', null, '')), headerRows.length
            ? headerRows.map((row, index) => h('div', { className: 'pcs-header-row', key: 'custom-header-' + index }, h('input', {
                className: 'pcs-control pcs-header-name' + (headerProblem ? ' is-invalid' : ''),
                value: row.name, spellCheck: false, placeholder: 'originator', disabled: blocked,
                'aria-label': '第 ' + (index + 1) + ' 个请求头名称',
                onChange: (event) => {
                    const next = headerRows.map((item, at) => (at === index ? { name: event.currentTarget.value, value: item.value } : item));
                    patchFor(selectedProvider.id, { headerRows: next });
                },
            }), h('input', {
                className: 'pcs-control pcs-header-value',
                value: row.value, spellCheck: false, placeholder: '值', disabled: blocked,
                'aria-label': (row.name || '第 ' + (index + 1) + ' 个请求头') + ' 的取值',
                onChange: (event) => {
                    const next = headerRows.map((item, at) => (at === index ? { name: item.name, value: event.currentTarget.value } : item));
                    patchFor(selectedProvider.id, { headerRows: next });
                },
            }), h('button', {
                type: 'button', className: 'pcs-button pcs-header-remove',
                title: '删除这一行', 'aria-label': '删除 ' + (row.name || '第 ' + (index + 1) + ' 个请求头'),
                disabled: blocked,
                onClick: () => patchFor(selectedProvider.id, { headerRows: headerRows.filter((_, at) => at !== index) }),
            }, h('span', { 'aria-hidden': true }, '✕'))))
            : h('p', { className: 'pcs-headers-empty' }, '还没有自定义请求头，点下面按钮添加。')), h('div', { className: 'pcs-headers-actions' }, button('+ 添加请求头', () => patchFor(selectedProvider.id, { headerRows: [...headerRows, { name: '', value: '' }] }), { disabled: blocked })), headerProblem
            ? h('p', { className: 'pcs-field-error', role: 'alert' }, headerProblem)
            : h('p', { className: 'pcs-field-hint' }, '名称为标准 HTTP 头字段，originator、user-agent 等身份头可覆盖；连接、鉴权、Cookie 与传输层头不可覆盖，最多 64 项。')))
        : null;
    const overview = snapshot ? h('aside', { className: 'pcs-overview', 'aria-label': '运行概况' }, h('div', { className: 'pcs-overview-status ' + (transportActive ? 'is-ready' : 'is-waiting'), title: snapshot.runtime.detail }, h('span', { className: 'pcs-status-icon', 'aria-hidden': true }, transportActive ? '✓' : '·'), h('div', null, h('span', { className: 'pcs-overview-caption' }, '运行概况'), h('strong', null, statusLabel(snapshot.runtime.transport)))), h('div', { className: 'pcs-metric' }, h('span', null, '供应商'), h('strong', null, String(providers.length))), h('div', { className: 'pcs-metric' }, h('span', null, '模拟中'), h('strong', null, String(simulating.length))), h('div', { className: 'pcs-metric' }, h('span', null, '当前并发'), h('strong', null, concurrencyStat ? concurrencyStat.active + ' / ' + concurrencyStat.limit : '—'))) : null;
    return h('section', { className: 'pcs-root', 'aria-labelledby': fieldId + '-title', 'aria-busy': blocked }, h('style', null, styles_js_1.PANEL_CSS + cache_styles_js_1.CACHE_CSS), h('header', { className: 'pcs-hero' }, h('div', { className: 'pcs-brand-lockup' }, h('img', { className: 'pcs-brand-logo', src: brand_js_1.LOGO_DATA_URI, alt: '', width: 44, height: 44, draggable: false }), h('div', null, h('div', { className: 'pcs-eyebrow' }, 'DSH PLUGIN · WIRE IDENTITY'), h('h2', { className: 'pcs-title', id: fieldId + '-title' }, slots_js_1.PANEL_TITLE, h('span', { className: 'pcs-version' }, 'v' + types_js_1.PLUGIN_VERSION)), h('p', { className: 'pcs-subtitle' }, '供应商配置与缓存表现，一屏掌握。'))), h('div', { className: 'pcs-header-actions' }, notice ? h('span', { className: 'pcs-notice', role: 'status' }, notice) : null, h('button', { type: 'button', className: 'pcs-button pcs-refresh', disabled: blocked, onClick: () => { void run('refresh', { action: 'state' }); } }, busy === 'refresh' ? h('span', { className: 'pcs-spin', 'aria-hidden': true }) : h('span', { 'aria-hidden': true }, '↻'), busy === 'refresh' ? '刷新中…' : '刷新'))), snapshot ? h('div', { className: 'pcs-current' + (simulating.length ? '' : ' pcs-current-idle') }, h('span', { className: 'pcs-current-heading' }, h('span', { className: 'pcs-live-dot', 'aria-hidden': true }), '当前模拟'), simulating.length ? simulating.map(({ provider, rule }) => h('button', { type: 'button', key: provider.id, className: 'pcs-current-chip', disabled: blocked,
        'aria-pressed': provider.id === session.selectedProviderId, onClick: () => chooseProvider(provider.id) }, h('strong', null, provider.label), h('span', null, clientLabel(rule.client) + ' · ' + (rule.profile ?? '默认 profile') + (rule.concurrency ? ' · 并发 ' + rule.concurrency : ''))))
        : h('span', { className: 'pcs-muted' }, '未启用 · 添加供应商后选择客户端并保存')) : null, session.revisionStale ? h('div', { className: 'pcs-banner pcs-banner-warning', role: 'alert' }, '配置已更新，请刷新后再保存。') : null, error ? h('div', { className: 'pcs-banner pcs-banner-error', role: 'alert' }, error) : null, !snapshot ? h('div', { className: 'pcs-empty' }, h('strong', null, busy === 'refresh' ? '正在连接 DSH' : '尚未读取状态'), '正在读取供应商配置，请稍候。') : null, snapshot && !catalog.length ? h('div', { className: 'pcs-empty' }, h('strong', null, '尚未发现可用供应商'), '先在 DSH 供应商设置里配置模型连接，再刷新此面板。') : null, snapshot && catalog.length ? board : null, snapshot && catalog.length ? headersCard : null, snapshot ? h('div', { className: 'pcs-layout pcs-layout-solo' }, h('div', { className: 'pcs-dashboard' }, overview, session.selectedProviderId ? h(cache_panel_js_1.CacheInspector, { key: session.selectedProviderId, state: snapshot, providerId: session.selectedProviderId }) : null)) : null);
}
/** The main slot supplies bounded space; overflow remains available on small screens and large text. */
function ProviderClientPage(props = {}) {
    return h('div', {
        className: 'pcs-viewport', role: 'region', 'aria-label': '客户端模拟面板', tabIndex: 0,
        style: { width: '100%', height: '100%', maxHeight: '100%', minHeight: 0, minWidth: 0, flex: '1 1 0',
            overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain' },
    }, h(ProviderClientPanel, props));
}
exports.name = types_js_1.PLUGIN_NAME;
exports.inject = [slots_js_1.SLOT_SERVICE_ID];
function apply(ctx) {
    (0, slots_js_1.registerClientUi)(ctx, {
        panel: () => h(ProviderClientPanel),
        mainPanel: () => h(ProviderClientPage),
        icon: (owner) => h(SidebarIcon, { size: owner?.size ?? 16 }),
    });
}
exports.default = { name: exports.name, inject: exports.inject, apply };

},
"/client/model.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RETIRED_PROFILE_IDS = exports.MAX_PROVIDERS = exports.OFFICIAL_ADAPTER = exports.PanelRpcError = exports.DraftValidationError = exports.EDITABLE_OVERRIDE_KEYS = void 0;
exports.isRevisionConflict = isRevisionConflict;
exports.visibleOverrides = visibleOverrides;
exports.configuredProviders = configuredProviders;
exports.trackedProviders = trackedProviders;
exports.availableProviders = availableProviders;
exports.panelProviderIds = panelProviderIds;
exports.panelProviders = panelProviders;
exports.addableProviders = addableProviders;
exports.profilesForClient = profilesForClient;
exports.selectableProfiles = selectableProfiles;
exports.defaultProfileId = defaultProfileId;
exports.parseModelIds = parseModelIds;
exports.ruleToDraft = ruleToDraft;
exports.setDraftClient = setDraftClient;
exports.headerRowsFrom = headerRowsFrom;
exports.parseHeaderRows = parseHeaderRows;
exports.draftFormat = draftFormat;
exports.setDraftFormat = setDraftFormat;
exports.draftMaxOutputTokens = draftMaxOutputTokens;
exports.setDraftMaxOutputTokens = setDraftMaxOutputTokens;
exports.isDraftDirty = isDraftDirty;
exports.parseOverrides = parseOverrides;
exports.parseConcurrency = parseConcurrency;
exports.draftToRule = draftToRule;
exports.draftProblem = draftProblem;
exports.emptyEditorSession = emptyEditorSession;
exports.projectPanelState = projectPanelState;
exports.reconcileState = reconcileState;
exports.simulatingRules = simulatingRules;
exports.selectProvider = selectProvider;
exports.addProviderToPanel = addProviderToPanel;
exports.removeProviderFromPanel = removeProviderFromPanel;
exports.updateDraft = updateDraft;
exports.restoreSelectedDraft = restoreSelectedDraft;
exports.markRevisionConflict = markRevisionConflict;
exports.buildSaveRequestFor = buildSaveRequestFor;
exports.buildAddRequest = buildAddRequest;
exports.buildRemoveRequest = buildRemoveRequest;
exports.dirtyProviderIds = dirtyProviderIds;
exports.buildCommitRequest = buildCommitRequest;
exports.buildSaveRequest = buildSaveRequest;
exports.redactText = redactText;
exports.redactUrl = redactUrl;
exports.redactValue = redactValue;
exports.redactListenerEntry = redactListenerEntry;
exports.createPanelApi = createPanelApi;
const types_js_1 = require("../types.js");
const cache_model_js_1 = require("./cache-model.js");
exports.EDITABLE_OVERRIDE_KEYS = [
    'version', 'runtimeVersion', 'sdkVersion', 'beta', 'identity', 'originator',
    'metadataFormat', 'extraHeaders', 'os', 'osVersion', 'terminal', 'arch', 'cl', 'thinking', 'projectId', 'xClient', 'aim', 'path', 'format', 'maxOutputTokens',
];
const TEXT_OVERRIDES = ['version', 'runtimeVersion', 'sdkVersion', 'identity', 'originator', 'os', 'osVersion', 'terminal', 'arch', 'cl', 'projectId', 'xClient', 'aim'];
const HEADER_TEXT_OVERRIDES = ['version', 'runtimeVersion', 'sdkVersion', 'originator', 'osVersion', 'terminal'];
const PRIVATE_KEY = /authorization|cookie|apikey|token|password|secret|credential|accountid|deviceid|sessionid|requestid|userid/i;
// Match the host identity-header contract; request/session IDs are editable but still redacted in listener entries.
const CLIENT_IDENTITY_HEADER = /^(user-agent|originator|anthropic-(version|beta|client)|x-app|x-stainless-[a-z-]+|x-(claude-code-session-id|client-request-id|codex-[a-z-]+)|session_id|openai-client|x-goog-[a-z-]+|client-metadata)$/i;
const PRIVATE_IDENTITY_HEADER = /(?:^|[-_])(auth(?:orization|entication)?|api[-_]?key|token|credential|secret|password|cookie|account(?:[-_]?id)?|device(?:[-_]?id)?)(?:$|[-_])/i;
// Custom wire headers: any RFC 7230 token that is neither transport-reserved nor credential-named.
const CUSTOM_IDENTITY_HEADER = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const RESERVED_IDENTITY_HEADER = /^(host|accept|content-type|content-length|content-encoding|connection|transfer-encoding|upgrade|expect|te)$/i;
const PRIVATE_CONTENT = /^(system|instructions|messages|input|output|prompt|content|text|arguments|tools|tool_?results?|tool_?calls?)$/i;
const MASK = '[REDACTED]';
class DraftValidationError extends Error {
    constructor(message) { super(message); this.name = 'DraftValidationError'; }
}
exports.DraftValidationError = DraftValidationError;
class PanelRpcError extends Error {
    code;
    status;
    constructor(message, code = 'RPC_ERROR', status = 0) {
        super(redactText(message));
        this.name = 'PanelRpcError';
        this.code = code;
        this.status = status;
    }
}
exports.PanelRpcError = PanelRpcError;
function isRevisionConflict(error) {
    return error instanceof PanelRpcError && (error.status === 409 || /conflict|revision.*(stale|mismatch)|stale.*revision/i.test(error.code));
}
function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function privateKey(key) { return PRIVATE_KEY.test(key.replace(/[-_\s]/g, '')); }
function editableIdentityHeader(key) {
    if (PRIVATE_IDENTITY_HEADER.test(key))
        return false;
    return CLIENT_IDENTITY_HEADER.test(key) || (CUSTOM_IDENTITY_HEADER.test(key) && !RESERVED_IDENTITY_HEADER.test(key));
}
/** Display projection only: credentials and persistent account/device identity never enter the editor. */
function visibleOverrides(overrides) {
    if (!overrides)
        return {};
    const result = {};
    for (const key of TEXT_OVERRIDES)
        if (typeof overrides[key] === 'string')
            result[key] = overrides[key];
    if (Array.isArray(overrides.beta))
        result.beta = overrides.beta.filter(value => typeof value === 'string');
    if (overrides.metadataFormat === 'legacy' || overrides.metadataFormat === 'json')
        result.metadataFormat = overrides.metadataFormat;
    if (overrides.thinking === 'off' || overrides.thinking === 'minimal' || overrides.thinking === 'low' || overrides.thinking === 'medium' || overrides.thinking === 'high' || overrides.thinking === 'xhigh')
        result.thinking = overrides.thinking;
    if (typeof overrides.instructions === 'string')
        result.instructions = overrides.instructions;
    if (typeof overrides.maxOutputTokens === 'number' && Number.isInteger(overrides.maxOutputTokens)
        && overrides.maxOutputTokens >= 1 && overrides.maxOutputTokens <= 262144)
        result.maxOutputTokens = overrides.maxOutputTokens;
    if (overrides.extraHeaders && isObject(overrides.extraHeaders)) {
        result.extraHeaders = Object.fromEntries(Object.entries(overrides.extraHeaders)
            .filter(([key, value]) => editableIdentityHeader(key) && typeof value === 'string' && value.length <= 4096 && !/[\r\n]/.test(value))
            .map(([key, value]) => [key, redactText(String(value))]));
        if (!Object.keys(result.extraHeaders).length)
            delete result.extraHeaders;
    }
    return result;
}
/** DSH 官方供应商（DeepSeek 官方 / 官方账号）不能也不需要伪装，面板里不列。 */
exports.OFFICIAL_ADAPTER = /^llm-deepseek/;
function configuredProviders(providers) {
    return providers.filter(provider => provider.configured === true && !exports.OFFICIAL_ADAPTER.test(provider.adapter))
        .slice().sort((a, b) => a.label.localeCompare(b.label, 'zh-CN') || a.id.localeCompare(b.id));
}
/** Rows exist only after an explicit add: the saved rule is the membership record. */
exports.MAX_PROVIDERS = 5;
function trackedProviders(snapshot) {
    if (!snapshot)
        return [];
    return configuredProviders(snapshot.providers).filter(provider => snapshot.config.providers[provider.id] !== undefined);
}
function availableProviders(snapshot) {
    return configuredProviders(snapshot.providers).filter(provider => snapshot.config.providers[provider.id] === undefined);
}
/** Rows currently visible in the panel: saved membership minus pending removals, plus pending additions. */
function panelProviderIds(session) {
    const snapshot = session.snapshot;
    if (!snapshot)
        return [];
    const saved = trackedProviders(snapshot).map(provider => provider.id);
    const members = [...saved.filter(id => !session.removed.includes(id)), ...session.added.filter(id => !saved.includes(id))];
    return members.filter((id, index) => members.indexOf(id) === index).slice(0, exports.MAX_PROVIDERS);
}
function panelProviders(session) {
    const snapshot = session.snapshot;
    if (!snapshot)
        return [];
    const byId = new Map(configuredProviders(snapshot.providers).map(provider => [provider.id, provider]));
    return panelProviderIds(session).map(id => byId.get(id)).filter((provider) => provider !== undefined);
}
/** Providers the panel can still add, including rows removed locally but not yet saved. */
function addableProviders(session) {
    if (!session.snapshot)
        return [];
    const members = new Set(panelProviderIds(session));
    return configuredProviders(session.snapshot.providers).filter(provider => !members.has(provider.id));
}
function profilesForClient(profiles, client) {
    return profiles.filter(profile => profile.client === client);
}
/** Wire versions retired upstream: hidden from the picker, while stored rules stay resolvable. */
exports.RETIRED_PROFILE_IDS = new Set(['codex-cli/0.107.0', 'codex-tui/0.178.0']);
/** Profiles offered for a client family in the panel; source-only capture profiles are never choices. */
function selectableProfiles(profiles, client) {
    return profilesForClient(profiles, client).filter(profile => !profile.id.endsWith('-source') && !exports.RETIRED_PROFILE_IDS.has(profile.id));
}
/** The panel hides profile choice; third-party relays get the compatibility profile, not the source-only one. */
function defaultProfileId(profiles, client) {
    const all = profilesForClient(profiles, client);
    const list = all.filter(profile => !exports.RETIRED_PROFILE_IDS.has(profile.id));
    return (list.find(profile => !profile.id.endsWith('-source')) ?? list[0] ?? all.find(profile => !profile.id.endsWith('-source')) ?? all[0])?.id ?? '';
}
function parseModelIds(text) {
    return [...new Set(text.split(/[,\r\n]+/).map(value => value.trim()).filter(Boolean))];
}
function ruleToDraft(rule, profiles) {
    const client = rule?.client ?? 'none';
    const overrides = visibleOverrides(rule?.overrides);
    const instructionsText = overrides.instructions ?? '';
    delete overrides.instructions;
    // Custom headers own a dedicated row editor; keep them out of the advanced JSON so both cannot drift.
    const headerRows = headerRowsFrom(overrides.extraHeaders);
    delete overrides.extraHeaders;
    return {
        client,
        profile: client === 'none' ? '' : rule?.profile ?? defaultProfileId(profiles, client),
        restrictModels: Boolean(rule?.modelIds?.length),
        modelIdsText: rule?.modelIds?.join('\n') ?? '',
        overridesText: JSON.stringify(overrides, null, 2),
        headerRows,
        instructionsText,
        concurrencyText: rule?.concurrency ? String(rule.concurrency) : '',
        concurrencyMode: rule?.concurrencyMode === 'reject' ? 'reject' : 'queue',
    };
}
function setDraftClient(draft, client, profiles) {
    if (draft.client === client)
        return draft;
    return { ...draft, client, profile: client === 'none' ? '' : defaultProfileId(profiles, client) };
}
/** Stored custom headers become row-editor entries, sorted for a stable draft. */
function headerRowsFrom(headers) {
    if (!headers)
        return [];
    return Object.keys(headers).sort((a, b) => a.localeCompare(b)).map(name => ({ name, value: headers[name] }));
}
/** Validates the row editor; a row with both fields blank is ignored, a name without a value is not. */
function parseHeaderRows(rows) {
    const entries = [];
    const seen = new Set();
    for (const row of rows) {
        const name = row.name.trim();
        const value = row.value.trim();
        if (!name && !value)
            continue;
        if (!name)
            throw new DraftValidationError('请求头名称不能为空；请填写名称或删除这一行。');
        if (!editableIdentityHeader(name))
            throw new DraftValidationError('请求头 ' + name + ' 不是可自定义的公开头名（连接、鉴权与凭证字段不可覆盖）。');
        if (!value)
            throw new DraftValidationError('请求头 ' + name + ' 缺少取值。');
        if (value.length > 4096)
            throw new DraftValidationError('请求头 ' + name + ' 的取值超过 4096 字符。');
        if (/[\r\n]/.test(value))
            throw new DraftValidationError('请求头 ' + name + ' 的取值不能包含换行。');
        const folded = name.toLowerCase();
        if (seen.has(folded))
            throw new DraftValidationError('请求头 ' + name + ' 重复填写。');
        seen.add(folded);
        entries.push([name, value]);
    }
    if (entries.length > 64)
        throw new DraftValidationError('自定义请求头最多 64 项。');
    return entries.length ? Object.fromEntries(entries) : undefined;
}
/** Panel surface selector: stored inside the advanced overrides JSON, not a draft field of its own. */
function draftFormat(draft) {
    try {
        const parsed = JSON.parse(draft.overridesText || '{}');
        return isObject(parsed) && parsed.format === 'gemini' ? 'gemini' : 'cloudcode';
    }
    catch {
        return 'cloudcode';
    }
}
function setDraftFormat(draft, format) {
    let parsed;
    try {
        parsed = JSON.parse(draft.overridesText || '{}');
    }
    catch {
        return draft;
    }
    if (!isObject(parsed))
        return draft;
    const next = { ...parsed };
    if (format === 'cloudcode')
        delete next.format;
    else
        next.format = format;
    return { ...draft, overridesText: JSON.stringify(next, null, 2) };
}
/** Output budget typed in the panel; stored inside the advanced overrides JSON. */
function draftMaxOutputTokens(draft) {
    try {
        const parsed = JSON.parse(draft.overridesText || '{}');
        const value = isObject(parsed) ? parsed.maxOutputTokens : undefined;
        return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;
    }
    catch {
        return undefined;
    }
}
function setDraftMaxOutputTokens(draft, value) {
    let parsed;
    try {
        parsed = JSON.parse(draft.overridesText || '{}');
    }
    catch {
        return draft;
    }
    if (!isObject(parsed))
        return draft;
    const next = { ...parsed };
    if (value === undefined || !Number.isInteger(value) || value < 1)
        delete next.maxOutputTokens;
    else
        next.maxOutputTokens = value;
    return { ...draft, overridesText: JSON.stringify(next, null, 2) };
}
function headerKey(rows) {
    try {
        const parsed = parseHeaderRows(rows);
        return parsed ? Object.entries(parsed).sort(([a], [b]) => a.localeCompare(b)) : [];
    }
    catch {
        return ['invalid-headers', rows.map(row => [row.name, row.value])];
    }
}
function stableValue(value) {
    if (Array.isArray(value))
        return value.map(stableValue);
    if (isObject(value))
        return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableValue(value[key])]));
    return value;
}
function draftKey(draft) {
    const concurrency = draft.concurrencyText.trim() || '0';
    if (draft.client === 'none')
        return JSON.stringify(['none', concurrency, draft.concurrencyMode]);
    let overrides;
    try {
        overrides = stableValue(JSON.parse(draft.overridesText || '{}'));
    }
    catch {
        overrides = ['invalid-json', draft.overridesText];
    }
    return JSON.stringify([draft.client, draft.profile.trim(), draft.restrictModels,
        draft.restrictModels ? parseModelIds(draft.modelIdsText).sort() : [], overrides, headerKey(draft.headerRows),
        draft.instructionsText, concurrency, draft.concurrencyMode]);
}
function isDraftDirty(draft) { return draftKey(draft.form) !== draftKey(draft.baseline); }
function parseOverrides(text, instructions) {
    let input;
    try {
        input = JSON.parse(text.trim() || '{}');
    }
    catch {
        throw new DraftValidationError('覆盖 JSON 格式有误，请检查引号与逗号。');
    }
    if (!isObject(input))
        throw new DraftValidationError('高级覆盖应为一个 JSON 对象。');
    const allowed = new Set(exports.EDITABLE_OVERRIDE_KEYS);
    for (const key of Object.keys(input)) {
        if (!allowed.has(key))
            throw new DraftValidationError(key === 'instructions'
                ? 'instructions 请填写在完整指令模板文本框中。'
                : '高级覆盖仅支持列出的公开 profile 字段。');
    }
    const result = {};
    for (const key of TEXT_OVERRIDES) {
        const value = input[key];
        if (value === undefined)
            continue;
        if (typeof value !== 'string' || !value.trim())
            throw new DraftValidationError(key + ' 应为非空字符串。');
        if (HEADER_TEXT_OVERRIDES.includes(key) && (/[\r\n]/.test(value) || value.length > 512)) {
            throw new DraftValidationError(key + ' 应为单行版本或客户端标识。');
        }
        if ((key === 'osVersion' || key === 'terminal') && (value.length > 200 || /[\r\n\0]/.test(value)))
            throw new DraftValidationError(key + ' 应为不超过 200 字符的单行文本。');
        result[key] = key === 'identity' ? value : value.trim();
    }
    if (input.beta !== undefined) {
        if (!Array.isArray(input.beta) || input.beta.length > 64 || input.beta.some(value => typeof value !== 'string' || !value.trim() || /[\r\n]/.test(value))) {
            throw new DraftValidationError('beta 应为单行字符串数组。');
        }
        result.beta = [...new Set(input.beta.map(value => value.trim()))];
    }
    if (input.metadataFormat !== undefined) {
        if (input.metadataFormat !== 'legacy' && input.metadataFormat !== 'json')
            throw new DraftValidationError('metadataFormat 应为 legacy 或 json。');
        result.metadataFormat = input.metadataFormat;
    }
    if (input.path !== undefined) {
        const path = input.path;
        if (typeof path !== 'string' || !path.trim() || /[\r\n]/.test(path) || path.length > 2048 || !(path.trim().startsWith('/') || /^https?:\/\//i.test(path.trim()))) {
            throw new DraftValidationError('path（接口路径）应为以 / 开头的端点路径（可用 {model} 占位符）或以 http(s):// 开头的完整 URL。');
        }
        result.path = path.trim();
    }
    if (input.format !== undefined) {
        if (input.format !== 'cloudcode' && input.format !== 'gemini')
            throw new DraftValidationError('format（接口形态）应为 cloudcode 或 gemini。');
        result.format = input.format;
    }
    if (input.maxOutputTokens !== undefined) {
        if (typeof input.maxOutputTokens !== 'number' || !Number.isInteger(input.maxOutputTokens) || input.maxOutputTokens < 1 || input.maxOutputTokens > 262144) {
            throw new DraftValidationError('maxOutputTokens（输出预算）应为 1 到 262144 之间的整数。');
        }
        result.maxOutputTokens = input.maxOutputTokens;
    }
    if (input.thinking !== undefined) {
        if (typeof input.thinking !== 'string' || !['off', 'minimal', 'low', 'medium', 'high', 'xhigh'].includes(input.thinking))
            throw new DraftValidationError('thinking 应为 off/minimal/low/medium/high/xhigh。');
        result.thinking = input.thinking;
    }
    if (input.extraHeaders !== undefined) {
        if (!isObject(input.extraHeaders) || Object.keys(input.extraHeaders).length > 64)
            throw new DraftValidationError('extraHeaders 应为最多 64 项的字符串键值对象。');
        const entries = Object.entries(input.extraHeaders);
        for (const [key, value] of entries) {
            if (!editableIdentityHeader(key) || typeof value !== 'string' || value.length > 4096 || /[\r\n]/.test(value)) {
                throw new DraftValidationError('额外请求头名称应为合法单行头名且不能是凭证字段；值应为最多 4096 字符的单行字符串。');
            }
        }
        result.extraHeaders = Object.fromEntries(entries);
        if (!entries.length)
            delete result.extraHeaders;
    }
    if (instructions.trim()) {
        if (instructions.length > 250_000)
            throw new DraftValidationError('完整指令模板请控制在 250000 字符以内。');
        result.instructions = instructions;
    }
    return Object.keys(result).length ? result : undefined;
}
function parseConcurrency(text) {
    const value = text.trim();
    if (!value)
        return 0;
    if (!/^\d{1,2}$/.test(value))
        throw new DraftValidationError('并发上限应为 0-64 的整数（0 表示不限制）。');
    const limit = Number(value);
    if (limit > 64)
        throw new DraftValidationError('并发上限应为 0-64 的整数（0 表示不限制）。');
    return limit;
}
function draftToRule(draft, profiles) {
    const concurrency = parseConcurrency(draft.concurrencyText);
    const concurrencyMode = draft.concurrencyMode === 'reject' ? 'reject' : 'queue';
    if (draft.client === 'none')
        return concurrency > 0 ? { client: 'none', concurrency, ...(concurrencyMode === 'reject' ? { concurrencyMode } : {}) } : { client: 'none' };
    if (!profilesForClient(profiles, draft.client).some(profile => profile.id === draft.profile)) {
        throw new DraftValidationError('请选择与目标客户端对应的可用 profile。');
    }
    const rule = { client: draft.client, profile: draft.profile };
    if (concurrency > 0) {
        rule.concurrency = concurrency;
        if (concurrencyMode === 'reject')
            rule.concurrencyMode = concurrencyMode;
    }
    if (draft.restrictModels) {
        const models = parseModelIds(draft.modelIdsText);
        if (!models.length)
            throw new DraftValidationError('至少选择一个模型，或关闭模型限制。');
        if (models.length > 500 || models.some(model => model.length > 512))
            throw new DraftValidationError('模型限制列表过长。');
        rule.modelIds = models;
    }
    const overrides = parseOverrides(draft.overridesText, draft.instructionsText);
    const headers = parseHeaderRows(draft.headerRows);
    if (headers) {
        if (overrides?.extraHeaders)
            throw new DraftValidationError('自定义请求头请填写在「自定义请求头」行编辑器里，不要同时写进高级覆盖 JSON。');
        if (overrides) {
            overrides.extraHeaders = headers;
            rule.overrides = overrides;
        }
        else
            rule.overrides = { extraHeaders: headers };
    }
    else if (overrides)
        rule.overrides = overrides;
    return rule;
}
function draftProblem(draft, profiles) {
    if (!draft)
        return '';
    try {
        draftToRule(draft, profiles);
        return '';
    }
    catch (error) {
        return error instanceof DraftValidationError ? error.message : '请检查当前规则。';
    }
}
function emptyEditorSession() {
    return { snapshot: null, selectedProviderId: '', drafts: {}, added: [], removed: [], revisionStale: false };
}
function projectPanelState(state) {
    const rules = Object.fromEntries(Object.entries(state.config.providers).map(([id, rule]) => {
        const clean = { client: rule.client };
        if (rule.profile !== undefined)
            clean.profile = rule.profile;
        if (rule.modelIds !== undefined)
            clean.modelIds = [...rule.modelIds];
        if (rule.concurrency !== undefined && rule.concurrency > 0)
            clean.concurrency = rule.concurrency;
        if (clean.concurrency && rule.concurrencyMode === 'reject')
            clean.concurrencyMode = 'reject';
        const overrides = visibleOverrides(rule.overrides);
        if (Object.keys(overrides).length)
            clean.overrides = overrides;
        return [id, clean];
    }));
    return {
        providers: state.providers.map(provider => ({ id: provider.id, label: provider.label, adapter: provider.adapter,
            modelIds: [...provider.modelIds], configured: provider.configured, ...(provider.protocol ? { protocol: provider.protocol } : {}) })),
        config: { schemaVersion: 1, revision: state.config.revision, providers: rules,
            listener: { enabled: state.config.listener.enabled, maxEntries: state.config.listener.maxEntries } },
        runtime: { transport: state.runtime.transport, registrations: state.runtime.registrations, detail: redactText(state.runtime.detail),
            ...(state.runtime.concurrency ? { concurrency: state.runtime.concurrency.map(item => ({ providerId: item.providerId, limit: item.limit, active: item.active, queued: item.queued })) } : {}),
            ...(state.runtime.cache ? { cache: state.runtime.cache.map(item => ({ providerId: item.providerId, requests: item.requests, promptTokens: item.promptTokens, cachedTokens: item.cachedTokens, hitRate: item.hitRate })) } : {}),
            ...(state.runtime.cacheReport ? { cacheReport: (0, cache_model_js_1.projectCacheReport)(state.runtime.cacheReport) } : {}),
            ...(state.runtime.cacheDiagnostics ? { cacheDiagnostics: (0, cache_model_js_1.projectCacheDiagnostics)(state.runtime.cacheDiagnostics) } : {}) },
        profiles: state.profiles.map(profile => ({ id: profile.id, client: profile.client, version: profile.version,
            label: profile.label, evidence: redactText(profile.evidence) })),
        entries: state.entries.map(redactListenerEntry),
    };
}
/** Refresh is a rebase, never a draft reset. A successful save resets only its own provider. */
function reconcileState(previous, incoming, savedProviderId) {
    const snapshot = projectPanelState(incoming);
    const configured = new Set(Object.keys(snapshot.config.providers));
    const known = new Set(snapshot.providers.map(provider => provider.id));
    // Unsaved membership survives refreshes; entries the host already applied drop out on their own.
    const added = previous.added.filter(id => known.has(id) && !configured.has(id));
    const removed = previous.removed.filter(id => configured.has(id));
    const base = { ...previous, snapshot, added, removed, drafts: {}, revisionStale: false };
    const providers = panelProviders(base);
    const drafts = {};
    for (const provider of providers) {
        const baseline = ruleToDraft(snapshot.config.providers[provider.id], snapshot.profiles);
        const old = previous.drafts[provider.id];
        drafts[provider.id] = { baseline, form: provider.id !== savedProviderId && old && isDraftDirty(old) ? old.form : baseline };
    }
    const selectedStillTracked = providers.some(provider => provider.id === previous.selectedProviderId);
    // Fresh open (no prior selection) lands on a provider that is currently simulating a client,
    // so the panel always shows "what is being simulated right now" instead of the first row.
    const simulatingId = providers.find(provider => {
        const rule = snapshot.config.providers[provider.id];
        return rule !== undefined && rule.client !== 'none';
    })?.id;
    const fallbackId = previous.selectedProviderId === ''
        ? simulatingId ?? providers[0]?.id ?? ''
        : providers[0]?.id ?? '';
    return { snapshot, drafts, added, removed, revisionStale: false,
        selectedProviderId: selectedStillTracked ? previous.selectedProviderId : fallbackId };
}
/** Providers that currently have a non-None rule, i.e. the clients being simulated right now. */
function simulatingRules(snapshot, providers) {
    const result = [];
    for (const provider of providers) {
        const rule = snapshot.config.providers[provider.id];
        if (rule && rule.client !== 'none')
            result.push({ provider, rule });
    }
    return result;
}
function selectProvider(session, providerId) {
    if (!panelProviders(session).some(provider => provider.id === providerId))
        return session;
    return { ...session, selectedProviderId: providerId };
}
/** Adds a row to the draft panel; nothing is written to the host until the save action. */
function addProviderToPanel(session, providerId) {
    const snapshot = session.snapshot;
    if (!snapshot)
        throw new DraftValidationError('请先读取供应商状态。');
    if (!addableProviders(session).some(provider => provider.id === providerId))
        throw new DraftValidationError('该供应商已在列表中。');
    if (panelProviderIds(session).length >= exports.MAX_PROVIDERS)
        throw new DraftValidationError('面板最多添加 ' + exports.MAX_PROVIDERS + ' 个供应商。');
    const baseline = ruleToDraft(undefined, snapshot.profiles);
    return {
        ...session,
        added: [...session.added.filter(id => id !== providerId), providerId],
        removed: session.removed.filter(id => id !== providerId),
        drafts: { ...session.drafts, [providerId]: { baseline, form: baseline } },
        selectedProviderId: providerId,
    };
}
/** Removes a row from the draft panel; the host configuration changes only on save. */
function removeProviderFromPanel(session, providerId) {
    if (!panelProviderIds(session).includes(providerId))
        throw new DraftValidationError('该供应商不在列表中。');
    const drafts = { ...session.drafts };
    delete drafts[providerId];
    const wasAdded = session.added.includes(providerId);
    const saved = session.snapshot?.config.providers[providerId] !== undefined;
    const remaining = panelProviderIds(session).filter(id => id !== providerId);
    return {
        ...session,
        drafts,
        added: session.added.filter(id => id !== providerId),
        removed: !wasAdded && saved ? [...new Set([...session.removed, providerId])] : session.removed,
        selectedProviderId: session.selectedProviderId === providerId ? remaining[0] ?? '' : session.selectedProviderId,
    };
}
function updateDraft(session, providerId, patch) {
    const draft = session.drafts[providerId];
    if (!draft)
        return session;
    return { ...session, drafts: { ...session.drafts, [providerId]: { ...draft, form: { ...draft.form, ...patch } } } };
}
function restoreSelectedDraft(session) {
    const draft = session.drafts[session.selectedProviderId];
    return draft ? { ...session, drafts: { ...session.drafts, [session.selectedProviderId]: { ...draft, form: draft.baseline } } } : session;
}
function markRevisionConflict(session) { return { ...session, revisionStale: true }; }
function buildSaveRequestFor(session, providerId) {
    if (!session.snapshot)
        throw new DraftValidationError('请先读取供应商状态。');
    if (session.revisionStale)
        throw new DraftValidationError('请先刷新已保存状态；当前草稿会保留。');
    if (!trackedProviders(session.snapshot).some(provider => provider.id === providerId)) {
        throw new DraftValidationError('该供应商尚未添加到面板，请先新增。');
    }
    const draft = session.drafts[providerId];
    if (!draft)
        throw new DraftValidationError('供应商草稿不存在，请刷新后重试。');
    return { action: 'save', providerId, rule: draftToRule(draft.form, session.snapshot.profiles), revision: session.snapshot.config.revision };
}
/** Adds a panel row at the current revision; the host records a plain rule for it. */
function buildAddRequest(session, providerId) {
    if (!session.snapshot)
        throw new DraftValidationError('请先读取供应商状态。');
    if (session.revisionStale)
        throw new DraftValidationError('请先刷新已保存状态。');
    if (!availableProviders(session.snapshot).some(provider => provider.id === providerId))
        throw new DraftValidationError('该供应商已在列表中。');
    if (trackedProviders(session.snapshot).length >= exports.MAX_PROVIDERS)
        throw new DraftValidationError('面板最多添加 ' + exports.MAX_PROVIDERS + ' 个供应商。');
    return { action: 'add', providerId, revision: session.snapshot.config.revision };
}
function buildRemoveRequest(session, providerId) {
    if (!session.snapshot)
        throw new DraftValidationError('请先读取供应商状态。');
    if (session.revisionStale)
        throw new DraftValidationError('请先刷新已保存状态。');
    if (!trackedProviders(session.snapshot).some(provider => provider.id === providerId))
        throw new DraftValidationError('该供应商不在列表中。');
    return { action: 'remove', providerId, revision: session.snapshot.config.revision };
}
/** Providers whose row holds unsaved edits or membership changes, in panel order. */
function dirtyProviderIds(session) {
    const dirty = panelProviderIds(session).filter(id => session.added.includes(id) ||
        (session.drafts[id] !== undefined && isDraftDirty(session.drafts[id])));
    return [...new Set([...dirty, ...session.removed])];
}
/** One atomic write for the whole panel: membership plus every visible rule. */
function buildCommitRequest(session) {
    if (!session.snapshot)
        throw new DraftValidationError('请先读取供应商状态。');
    if (session.revisionStale)
        throw new DraftValidationError('请先刷新已保存状态；当前草稿会保留。');
    const providers = panelProviders(session);
    if (!providers.length && !session.removed.length)
        throw new DraftValidationError('没有需要保存的更改。');
    const rules = {};
    for (const provider of providers) {
        const draft = session.drafts[provider.id];
        if (!draft)
            throw new DraftValidationError('供应商草稿不存在，请刷新后重试。');
        rules[provider.id] = draftToRule(draft.form, session.snapshot.profiles);
    }
    const ids = new Set(providers.map(provider => provider.id));
    return {
        action: 'commit',
        add: session.added.filter(id => ids.has(id)),
        remove: session.removed.filter(id => !ids.has(id)),
        rules,
        revision: session.snapshot.config.revision,
    };
}
function buildSaveRequest(session) {
    return buildSaveRequestFor(session, session.selectedProviderId);
}
function redactText(text) {
    return text
        .replace(/\bBearer\s+[a-z0-9._~+/=-]+/gi, 'Bearer ' + MASK)
        .replace(/\bsk-(?:proj-)?[a-z0-9_-]{6,}/gi, MASK)
        .replace(/((?:token|api[_-]?key|password|secret|account[_-]?id|device[_-]?id)=)[^&\s]+/gi, '$1' + MASK)
        .replace(/user_[a-f0-9]+_account_[a-z0-9-]+_session_[a-z0-9-]+/gi, MASK)
        .slice(0, 4000);
}
function redactUrl(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.origin + parsed.pathname : '[endpoint hidden]';
    }
    catch {
        return '[endpoint hidden]';
    }
}
function redactValue(value, key = '', depth = 0, privateContent = false) {
    if (privateKey(key)) {
        const publicCount = /^(maxtokens|maxoutputtokens|maxcompletiontokens|inputtokens|outputtokens|totaltokens|reasoningtokens|budgettokens|cachecreationinputtokens|cachereadinputtokens)$/i;
        return typeof value === 'number' && Number.isFinite(value) && publicCount.test(key.replace(/[-_\s]/g, '')) ? value : MASK;
    }
    if (depth > 12)
        return '[nested content omitted]';
    const sensitive = privateContent || PRIVATE_CONTENT.test(key);
    if (typeof value === 'string')
        return sensitive ? '[REDACTED: ' + value.length + ' characters]' : redactText(value);
    if (value === null || typeof value === 'boolean' || typeof value === 'number')
        return value;
    if (Array.isArray(value)) {
        const items = value.slice(0, 50).map(item => redactValue(item, '', depth + 1, sensitive));
        if (value.length > 50)
            items.push('[' + (value.length - 50) + ' more items]');
        return items;
    }
    if (isObject(value))
        return Object.fromEntries(Object.entries(value).slice(0, 100).map(([name, item]) => [name, redactValue(item, name, depth + 1, sensitive)]));
    return null;
}
function redactListenerEntry(entry) {
    return { id: entry.id, time: entry.time, providerId: entry.providerId, modelId: entry.modelId,
        client: entry.client, profile: entry.profile, url: redactUrl(entry.url), protocol: entry.protocol,
        targetProtocol: entry.targetProtocol, headers: redactValue(entry.headers),
        body: redactValue(entry.body), ...(entry.status !== undefined ? { status: entry.status } : {}),
        ...(entry.requestedEffort !== undefined ? { requestedEffort: entry.requestedEffort } : {}),
        ...(entry.error ? { error: redactText(entry.error) } : {}) };
}
const PROTOCOLS = ['anthropic-messages', 'openai-responses', 'openai-chat-completions', 'gemini-generate-content'];
function stringList(value) { return Array.isArray(value) && value.every(item => typeof item === 'string'); }
function validListenerEntry(value) {
    if (!isObject(value))
        return false;
    return ['id', 'time', 'providerId', 'modelId', 'profile', 'url'].every(key => typeof value[key] === 'string')
        && (value.client === 'claude-code' || value.client === 'codex' || value.client === 'antigravity')
        && PROTOCOLS.includes(String(value.protocol)) && PROTOCOLS.includes(String(value.targetProtocol))
        && isObject(value.headers) && Object.values(value.headers).every(header => typeof header === 'string')
        && isObject(value.body) && (value.status === undefined || typeof value.status === 'number')
        && (value.error === undefined || typeof value.error === 'string')
        && (value.requestedEffort === undefined || typeof value.requestedEffort === 'string');
}
function validConcurrencyStats(value) {
    if (value === undefined)
        return true;
    return Array.isArray(value) && value.every(item => isObject(item)
        && typeof item.providerId === 'string'
        && Number.isSafeInteger(item.limit) && Number(item.limit) >= 0 && Number(item.limit) <= 64
        && Number.isSafeInteger(item.active) && Number.isSafeInteger(item.queued));
}
function validCacheStats(value) {
    if (value === undefined)
        return true;
    return Array.isArray(value) && value.every(item => isObject(item)
        && typeof item.providerId === 'string'
        && Number.isSafeInteger(item.requests) && Number(item.requests) >= 0
        && Number.isSafeInteger(item.promptTokens) && Number(item.promptTokens) >= 0
        && Number.isSafeInteger(item.cachedTokens) && Number(item.cachedTokens) >= 0
        && typeof item.hitRate === 'number' && Number.isFinite(item.hitRate) && item.hitRate >= 0 && item.hitRate <= 1);
}
function validPanelState(value) {
    if (!isObject(value) || !isObject(value.config) || !isObject(value.runtime))
        return false;
    const config = value.config;
    if (config.schemaVersion !== 1 || !Number.isSafeInteger(config.revision) || Number(config.revision) < 0
        || !isObject(config.providers) || !isObject(config.listener) || typeof config.listener.enabled !== 'boolean'
        || !Number.isSafeInteger(config.listener.maxEntries) || Number(config.listener.maxEntries) < 0
        || !['active', 'waiting', 'unsupported'].includes(String(value.runtime.transport))
        || typeof value.runtime.detail !== 'string' || !Number.isSafeInteger(value.runtime.registrations)
        || !validConcurrencyStats(value.runtime.concurrency) || !validCacheStats(value.runtime.cache)
        || !(0, cache_model_js_1.validCacheReport)(value.runtime.cacheReport) || !(0, cache_model_js_1.validCacheDiagnostics)(value.runtime.cacheDiagnostics))
        return false;
    return Object.values(config.providers).every(rule => isObject(rule) && ['none', 'claude-code', 'codex', 'antigravity'].includes(String(rule.client))
        && (rule.profile === undefined || typeof rule.profile === 'string')
        && (rule.modelIds === undefined || stringList(rule.modelIds))
        && (rule.concurrency === undefined || (Number.isSafeInteger(rule.concurrency) && Number(rule.concurrency) >= 0 && Number(rule.concurrency) <= 64))
        && (rule.concurrencyMode === undefined || ['queue', 'reject'].includes(String(rule.concurrencyMode)))
        && (rule.overrides === undefined || isObject(rule.overrides)))
        && Array.isArray(value.providers) && value.providers.every(provider => isObject(provider)
        && ['id', 'label', 'adapter'].every(key => typeof provider[key] === 'string')
        && stringList(provider.modelIds) && typeof provider.configured === 'boolean'
        && (provider.protocol === undefined || PROTOCOLS.includes(String(provider.protocol))))
        && Array.isArray(value.profiles) && value.profiles.every(profile => isObject(profile)
        && ['id', 'label', 'version', 'evidence'].every(key => typeof profile[key] === 'string')
        && (profile.client === 'claude-code' || profile.client === 'codex' || profile.client === 'antigravity'))
        && Array.isArray(value.entries) && value.entries.every(validListenerEntry);
}
function createPanelApi(fetcher) {
    return { async call(request, signal) {
            const response = await (fetcher ?? ((path, options) => fetch(path, options)))(types_js_1.API_PATH, {
                method: 'POST', mode: 'same-origin', credentials: 'same-origin', cache: 'no-store',
                headers: { 'content-type': 'application/json' }, body: JSON.stringify(request), ...(signal ? { signal } : {}),
            });
            let payload;
            try {
                payload = await response.json();
            }
            catch {
                throw new PanelRpcError('服务返回了非 JSON 响应，请刷新后重试。', 'INVALID_RESPONSE', response.status);
            }
            if (!isObject(payload))
                throw new PanelRpcError('服务响应格式有误。', 'INVALID_RESPONSE', response.status);
            if (payload.ok !== true)
                throw new PanelRpcError(typeof payload.error === 'string' ? payload.error : '请求未完成，请重试。', typeof payload.code === 'string' ? payload.code : 'RPC_ERROR', response.status);
            if (!response.ok)
                throw new PanelRpcError('请求返回 HTTP ' + response.status + '。', 'HTTP_ERROR', response.status);
            const reply = {};
            if (payload.state !== undefined) {
                if (!validPanelState(payload.state))
                    throw new PanelRpcError('服务状态格式有误。', 'INVALID_RESPONSE', response.status);
                reply.state = projectPanelState(payload.state);
            }
            if (payload.entries !== undefined) {
                if (!Array.isArray(payload.entries) || !payload.entries.every(validListenerEntry)) {
                    throw new PanelRpcError('服务监听记录格式有误。', 'INVALID_RESPONSE', response.status);
                }
                reply.entries = payload.entries.map(redactListenerEntry);
            }
            if (request.action === 'state' || request.action === 'save' || request.action === 'listener' || request.action === 'cache-reset' || request.action === 'cache-diagnostics' || request.action === 'cache-diagnostics-clear') {
                if (!reply.state)
                    throw new PanelRpcError('服务未返回最新配置状态。', 'INVALID_RESPONSE', response.status);
            }
            else if (request.action === 'logs' && !reply.state && !reply.entries) {
                throw new PanelRpcError('服务未返回监听记录。', 'INVALID_RESPONSE', response.status);
            }
            else if (request.action === 'clear' && !reply.state && !reply.entries)
                reply.entries = [];
            return reply;
        } };
}

},
"/client/slots.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PANEL_ID = exports.MAIN_SLOT_ID = exports.SIDEBAR_SLOT_ID = exports.SETTINGS_SLOT_ID = exports.SLOT_SERVICE_ID = exports.PANEL_TITLE = void 0;
exports.registerClientUi = registerClientUi;
const types_js_1 = require("../types.js");
exports.PANEL_TITLE = '客户端模拟';
exports.SLOT_SERVICE_ID = 'slots';
exports.SETTINGS_SLOT_ID = 'settings.section';
exports.SIDEBAR_SLOT_ID = 'sidebar.panellist';
exports.MAIN_SLOT_ID = 'main';
/** Stable panel identity; the sidebar row `id` and the main-panel `key` must match so a click opens the panel. */
exports.PANEL_ID = types_js_1.PLUGIN_NAME;
/**
 * Resolve the slot registry from either accessor spelling used by shipped bundles:
 * the `ctx.slots` property (dshmarket/client.js:25539 `const slots = host.slots`) and the
 * `ctx.get('slots')` service lookup. A bundle can materialize before the shell attaches the
 * registry, in which case both spellings miss and the caller must retry.
 */
function resolveSlots(ctx) {
    const attached = ctx.slots;
    if (attached && typeof attached.inject === 'function' && typeof attached.register === 'function')
        return attached;
    const viaService = ctx.get(exports.SLOT_SERVICE_ID);
    if (viaService && typeof viaService.inject === 'function' && typeof viaService.register === 'function')
        return viaService;
    return undefined;
}
function registerAll(slots, render) {
    slots.inject(exports.SETTINGS_SLOT_ID, () => slots.register({
        name: exports.SETTINGS_SLOT_ID, id: exports.PANEL_ID, order: 40, label: () => exports.PANEL_TITLE,
    }, render.panel));
    slots.inject(exports.MAIN_SLOT_ID, () => slots.register({
        name: exports.MAIN_SLOT_ID, key: exports.PANEL_ID, label: () => exports.PANEL_TITLE,
    }, render.mainPanel ?? render.panel));
    slots.inject(exports.SIDEBAR_SLOT_ID, () => slots.register({
        name: exports.SIDEBAR_SLOT_ID, id: exports.PANEL_ID, order: 30, label: () => exports.PANEL_TITLE,
    }, render.icon));
}
/**
 * The left-rail icon row, the main page it opens, and the settings section that all share one
 * panel identity.
 *
 * Ordering is cordis's job, not ours: the plugin declares `inject = ['slots']`, so `ctx.slots` is
 * ready before `apply` runs and an absent registry simply means this shell has no slot service
 * (then we register nothing and stay inert instead of inventing a mount path).
 */
function registerClientUi(ctx, render) {
    const slots = resolveSlots(ctx);
    if (!slots)
        return;
    registerAll(slots, render);
}

},
"/client/styles.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PANEL_CSS = void 0;
exports.PANEL_CSS = String.raw `
.pcs-root {
  --pcs-fg-fallback: #162d37; --pcs-muted-fallback: #5b707a; --pcs-bg-fallback: #fff; --pcs-layer-fallback: #f5f8f9; --pcs-border-fallback: #e3eaed; --pcs-brand: #0f8177; --pcs-warn: #9a6110; --pcs-error: #c04450; --pcs-shadow: 0 1px 2px #173d490a, 0 2px 12px #173d4908; --pcs-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%235b707a' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  --pcs-fg: var(--dsw-alias-label-primary, var(--pcs-fg-fallback)); --pcs-muted: var(--dsw-alias-label-secondary, var(--pcs-muted-fallback));
  --pcs-bg: var(--dsw-alias-bg-layer-1, var(--pcs-bg-fallback)); --pcs-layer: var(--dsw-alias-bg-layer-2, var(--pcs-layer-fallback)); --pcs-border: var(--dsw-alias-border-l1, var(--pcs-border-fallback));
  --pcs-button-fill: #0d8176; --pcs-soft: color-mix(in srgb, var(--pcs-brand) 7%, var(--pcs-bg)); --pcs-hover: color-mix(in srgb, var(--pcs-brand) 4%, var(--pcs-bg)); --pcs-brand-ink: color-mix(in srgb, var(--pcs-brand) 83%, var(--pcs-fg));
  --pcs-field: color-mix(in srgb, var(--pcs-layer) 45%, var(--pcs-bg)); --pcs-hover-border: color-mix(in srgb, var(--pcs-brand) 45%, var(--pcs-border));
  --pcs-ring: 0 0 0 3px color-mix(in srgb, var(--pcs-brand) 22%, transparent);
  --pcs-radius-lg: 12px; --pcs-radius: 8px; --pcs-radius-sm: 6px; --pcs-gap: 12px; --pcs-pad: 16px;
  container-type: inline-size; box-sizing: border-box; display: flex; flex-direction: column; gap: var(--pcs-gap);
  width: 100%; max-width: 1400px; margin: 0 auto; padding: 20px 24px;
  color: var(--pcs-fg); font: 13px/1.5 Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', sans-serif;
  -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
}
@media (prefers-color-scheme: dark) {
  .pcs-root { --pcs-fg-fallback: #e2ebee; --pcs-muted-fallback: #9baeb7; --pcs-bg-fallback: #18272e; --pcs-layer-fallback: #1d3038; --pcs-border-fallback: #34464e; --pcs-brand: #5dc9ba; --pcs-warn: #e8b35b; --pcs-error: #f28d98; --pcs-shadow: 0 1px 2px #0000002e, 0 4px 14px #0000001f; --pcs-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%239baeb7' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); color-scheme: dark; }
}
[data-theme="dark"] .pcs-root, .dark .pcs-root { --pcs-fg-fallback: #e2ebee; --pcs-muted-fallback: #9baeb7; --pcs-bg-fallback: #18272e; --pcs-layer-fallback: #1d3038; --pcs-border-fallback: #34464e; --pcs-brand: #5dc9ba; --pcs-warn: #e8b35b; --pcs-error: #f28d98; --pcs-shadow: 0 1px 2px #0000002e, 0 4px 14px #0000001f; --pcs-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%239baeb7' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); color-scheme: dark; }
[data-theme="light"] .pcs-root, .light .pcs-root { --pcs-fg-fallback: #162d37; --pcs-muted-fallback: #5b707a; --pcs-bg-fallback: #fff; --pcs-layer-fallback: #f5f8f9; --pcs-border-fallback: #e3eaed; --pcs-brand: #0f8177; --pcs-warn: #9a6110; --pcs-error: #c04450; --pcs-shadow: 0 1px 2px #173d490a, 0 2px 12px #173d4908; --pcs-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%235b707a' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); color-scheme: light; }
.pcs-root *, .pcs-root *::before, .pcs-root *::after { box-sizing: border-box; }
.pcs-root button, .pcs-root input, .pcs-root select { font: inherit; }
.pcs-root button { cursor: pointer; }
.pcs-root button:disabled { cursor: default; opacity: .45; }
.pcs-root :is(button, select, input):focus-visible { outline: 2px solid var(--pcs-brand); outline-offset: 2px; }
.pcs-root :is(h2, h3, p) { margin: 0; }
.pcs-root .pcs-hero { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-width: 0; padding: 2px 0; }
.pcs-root .pcs-brand-lockup { display: flex; align-items: center; gap: 14px; min-width: 0; }
.pcs-root .pcs-brand-lockup > div { min-width: 0; }
.pcs-root .pcs-brand-logo { display: block; flex: 0 0 44px; width: 44px; height: 44px; border-radius: 12px; object-fit: contain; box-shadow: 0 1px 2px #173d4914, 0 6px 18px color-mix(in srgb, var(--pcs-brand) 16%, transparent); }
.pcs-root .pcs-eyebrow { color: var(--pcs-brand); font-size: 10px; line-height: 1.4; font-weight: 700; letter-spacing: .14em; }
.pcs-root .pcs-title { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; margin-top: 1px; font-size: 21px; line-height: 1.3; font-weight: 700; letter-spacing: -.02em; }
.pcs-root .pcs-version { padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--pcs-brand) 26%, var(--pcs-border)); border-radius: 999px; color: var(--pcs-brand-ink); background: var(--pcs-soft); font: 600 10.5px/1.6 ui-monospace, 'Cascadia Mono', Consolas, monospace; letter-spacing: 0; }
.pcs-root .pcs-subtitle { margin-top: 3px; color: var(--pcs-muted); font-size: 12px; }
.pcs-root .pcs-header-actions { display: flex; align-items: center; flex-shrink: 0; gap: 10px; }
.pcs-root .pcs-notice { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border: 1px solid color-mix(in srgb, var(--pcs-brand) 22%, var(--pcs-border)); border-radius: 999px; color: var(--pcs-brand-ink); background: var(--pcs-soft); font-size: 11px; font-weight: 600; white-space: nowrap; }
.pcs-root .pcs-notice::before { content: ''; flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.pcs-root .pcs-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 5px 12px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius); color: var(--pcs-fg); background: var(--pcs-bg); box-shadow: 0 1px 1px #173d4908; line-height: 1.5; font-size: 12px; font-weight: 600; white-space: nowrap; transition: border-color .15s, background-color .15s, color .15s, box-shadow .15s; }
.pcs-root .pcs-button:hover:not(:disabled) { border-color: var(--pcs-hover-border); background: var(--pcs-soft); color: var(--pcs-brand-ink); }
.pcs-root .pcs-button:active:not(:disabled) { transform: translateY(1px); }
.pcs-root .pcs-button-primary { min-width: 92px; color: #fff; background: var(--pcs-button-fill); border-color: var(--pcs-button-fill); box-shadow: 0 1px 2px color-mix(in srgb, var(--pcs-button-fill) 35%, transparent); }
.pcs-root .pcs-button-primary:hover:not(:disabled) { color: #fff; background: color-mix(in srgb, var(--pcs-button-fill) 84%, #000); border-color: color-mix(in srgb, var(--pcs-button-fill) 84%, #000); }
.pcs-root .pcs-button-primary:disabled { opacity: 1; color: var(--pcs-muted); background: var(--pcs-layer); border-color: var(--pcs-border); box-shadow: none; }
.pcs-root .pcs-button-quiet { border-color: transparent; background: transparent; box-shadow: none; color: var(--pcs-muted); }
.pcs-root .pcs-button-quiet:hover:not(:disabled) { border-color: transparent; background: var(--pcs-layer); color: var(--pcs-fg); }
.pcs-root .pcs-refresh { min-width: 84px; }
.pcs-root .pcs-current { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 46px; padding: 7px 10px; border: 1px solid color-mix(in srgb, var(--pcs-brand) 20%, var(--pcs-border)); border-radius: var(--pcs-radius-lg); background: linear-gradient(90deg, color-mix(in srgb, var(--pcs-brand) 8%, var(--pcs-bg)), var(--pcs-bg) 72%); }
.pcs-root .pcs-current-heading { display: inline-flex; align-items: center; gap: 7px; padding: 3px 10px 3px 9px; border-radius: 999px; color: var(--pcs-brand-ink); background: color-mix(in srgb, var(--pcs-brand) 13%, var(--pcs-bg)); font-size: 11px; line-height: 1.6; font-weight: 700; white-space: nowrap; }
.pcs-root .pcs-live-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; animation: pcs-pulse 2.4s ease-out infinite; }
.pcs-root .pcs-current-chip { display: inline-flex; align-items: baseline; flex-wrap: wrap; gap: 2px 8px; min-width: 0; max-width: 100%; padding: 4px 10px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius); background: var(--pcs-bg); color: var(--pcs-fg); font-size: 11px; line-height: 1.6; text-align: left; overflow-wrap: anywhere; transition: border-color .15s, box-shadow .15s; }
.pcs-root .pcs-current-chip strong { font-size: 12px; font-weight: 650; }
.pcs-root .pcs-current-chip span { color: var(--pcs-muted); }
.pcs-root .pcs-current-chip:hover:not(:disabled) { border-color: var(--pcs-hover-border); }
.pcs-root .pcs-current-chip:hover:not(:disabled) strong { color: var(--pcs-brand-ink); }
.pcs-root .pcs-current-chip[aria-pressed="true"] { border-color: color-mix(in srgb, var(--pcs-brand) 55%, var(--pcs-border)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--pcs-brand) 13%, transparent); }
.pcs-root .pcs-current-idle { border-color: var(--pcs-border); background: var(--pcs-layer); }
.pcs-root .pcs-current-idle .pcs-current-heading { color: var(--pcs-muted); background: color-mix(in srgb, var(--pcs-fg) 7%, var(--pcs-layer)); }
.pcs-root .pcs-current-idle .pcs-live-dot { animation: none; }
.pcs-root .pcs-current-idle > .pcs-muted { font-size: 12px; }
.pcs-root .pcs-banner { padding: 9px 12px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius); font-size: 12px; overflow-wrap: anywhere; }
.pcs-root .pcs-banner-warning { color: var(--pcs-warn); background: color-mix(in srgb, var(--pcs-warn) 8%, var(--pcs-bg)); border-color: color-mix(in srgb, var(--pcs-warn) 30%, var(--pcs-border)); }
.pcs-root .pcs-banner-error { color: var(--pcs-error); background: color-mix(in srgb, var(--pcs-error) 7%, var(--pcs-bg)); border-color: color-mix(in srgb, var(--pcs-error) 28%, var(--pcs-border)); }
.pcs-root .pcs-layout { display: grid; grid-template-columns: minmax(300px, .95fr) minmax(350px, 1.3fr); gap: var(--pcs-gap); align-items: stretch; }
.pcs-root .pcs-layout-solo { grid-template-columns: minmax(0, 1fr); }
.pcs-root .pcs-dashboard { display: flex; flex-direction: column; gap: var(--pcs-gap); min-width: 0; }
.pcs-root .pcs-card { min-width: 0; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius-lg); background: var(--pcs-bg); overflow: hidden; box-shadow: var(--pcs-shadow); }
.pcs-root .pcs-card-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px 16px; padding: 12px var(--pcs-pad); border-bottom: 1px solid var(--pcs-border); }
.pcs-root .pcs-card-kicker { margin-bottom: 2px; color: var(--pcs-muted); font-size: 10px; line-height: 1.4; font-weight: 700; letter-spacing: .14em; }
.pcs-root .pcs-card-head h3 { font-size: 15px; line-height: 1.4; font-weight: 650; }
.pcs-root .pcs-card-title { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; }
.pcs-root .pcs-card-sub { margin-top: 2px; color: var(--pcs-muted); font-size: 11px; line-height: 1.5; }
.pcs-root .pcs-card-body { padding: 14px var(--pcs-pad); }
.pcs-root .pcs-count { padding: 0 7px; border: 1px solid var(--pcs-border); border-radius: 999px; color: var(--pcs-muted); background: var(--pcs-layer); font-size: 11px; line-height: 1.6; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pcs-root .pcs-badge { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--pcs-border); border-radius: 999px; padding: 2px 8px; font-size: 11px; white-space: nowrap; }
.pcs-root .pcs-badge-saved { color: var(--pcs-brand-ink); background: var(--pcs-soft); border-color: color-mix(in srgb, var(--pcs-brand) 20%, var(--pcs-border)); }
.pcs-root .pcs-badge-draft { color: var(--pcs-warn); }
.pcs-root .pcs-badge-dot { flex: none; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.pcs-root .pcs-board-actions { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.pcs-root .pcs-board-dirty { display: inline-flex; align-items: center; padding: 2px 9px; border: 1px solid color-mix(in srgb, var(--pcs-warn) 30%, var(--pcs-border)); border-radius: 999px; color: var(--pcs-warn); background: color-mix(in srgb, var(--pcs-warn) 9%, var(--pcs-bg)); font-size: 11px; font-weight: 600; white-space: nowrap; }
.pcs-root .pcs-board-synced { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.pcs-root .pcs-board-synced::before { content: ''; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--pcs-brand); }
.pcs-root .pcs-provider-table { display: flex; flex-direction: column; }
.pcs-root .pcs-provider-head, .pcs-root .pcs-provider-row { display: grid; grid-template-columns: minmax(150px, 1.6fr) 56px minmax(120px, 1fr) 164px 76px 60px; align-items: center; gap: 12px; padding: 0 var(--pcs-pad); }
.pcs-root .pcs-provider-head { min-height: 34px; padding-top: 7px; padding-bottom: 7px; color: var(--pcs-muted); font-size: 11px; font-weight: 600; letter-spacing: .04em; border-bottom: 1px solid var(--pcs-border); background: var(--pcs-layer); }
.pcs-root .pcs-provider-row { position: relative; min-height: 60px; padding-top: 10px; padding-bottom: 10px; border-bottom: 1px solid var(--pcs-border); transition: background-color .15s; }
.pcs-root .pcs-provider-row:last-child { border-bottom: 0; }
.pcs-root .pcs-provider-row::before { content: ''; position: absolute; left: 0; top: 9px; bottom: 9px; width: 3px; border-radius: 0 3px 3px 0; background: transparent; }
.pcs-root .pcs-provider-row:hover { background: var(--pcs-hover); }
.pcs-root .pcs-provider-row.is-selected { background: var(--pcs-soft); }
.pcs-root .pcs-provider-row.is-selected::before { background: var(--pcs-brand); }
.pcs-root .pcs-provider-row.is-dirty::before { background: var(--pcs-warn); }
.pcs-root .pcs-provider-name { min-width: 0; }
.pcs-root .pcs-provider-pick { display: flex; align-items: center; gap: 10px; width: 100%; min-width: 0; padding: 2px 4px 2px 0; border: 0; border-radius: var(--pcs-radius-sm); background: transparent; color: inherit; text-align: left; }
.pcs-root .pcs-provider-avatar { display: flex; align-items: center; justify-content: center; flex: 0 0 30px; width: 30px; height: 30px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius); color: var(--pcs-muted); background: var(--pcs-layer); font-size: 13px; line-height: 1; font-weight: 700; transition: color .15s, background-color .15s, border-color .15s; }
.pcs-root .pcs-provider-row.is-selected .pcs-provider-avatar { color: var(--pcs-brand-ink); background: color-mix(in srgb, var(--pcs-brand) 14%, var(--pcs-bg)); border-color: color-mix(in srgb, var(--pcs-brand) 35%, var(--pcs-border)); }
.pcs-root .pcs-provider-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.pcs-root .pcs-provider-pick strong { font-size: 13px; line-height: 1.45; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pcs-root .pcs-provider-pick:hover strong { color: var(--pcs-brand-ink); }
.pcs-root .pcs-provider-meta { color: var(--pcs-muted); font-size: 11px; line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pcs-root .pcs-provider-models { display: flex; align-items: baseline; gap: 4px; color: var(--pcs-muted); font-size: 11px; white-space: nowrap; }
.pcs-root .pcs-provider-models strong { color: var(--pcs-fg); font-size: 14px; font-weight: 650; font-variant-numeric: tabular-nums; }
.pcs-root .pcs-provider-control { min-width: 0; max-width: 340px; }
.pcs-root .pcs-provider-control .pcs-row-select { min-height: 32px; padding-top: 5px; padding-bottom: 5px; font-size: 12px; }
.pcs-root .pcs-provider-concurrency { min-width: 0; }
.pcs-root .pcs-concurrency-control { display: grid; grid-template-columns: 60px minmax(0, 1fr); align-items: center; gap: 6px; }
.pcs-root .pcs-provider-row .pcs-row-number { min-height: 32px; padding: 5px 8px; font-size: 12px; text-align: right; font-variant-numeric: tabular-nums; }
.pcs-root .pcs-provider-row .pcs-row-number.is-invalid { border-color: var(--pcs-error); color: var(--pcs-error); box-shadow: 0 0 0 3px color-mix(in srgb, var(--pcs-error) 14%, transparent); }
.pcs-root .pcs-provider-row .pcs-row-mode { min-height: 32px; padding: 5px 24px 5px 8px; background-position: right 8px center; font-size: 11px; }
.pcs-root .pcs-provider-state, .pcs-root .pcs-provider-remove { display: flex; justify-content: flex-end; }
.pcs-root .pcs-row-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; border: 1px solid var(--pcs-border); border-radius: 999px; color: var(--pcs-muted); background: var(--pcs-layer); font-size: 11px; line-height: 1.6; font-weight: 600; white-space: nowrap; }
.pcs-root .pcs-row-chip .pcs-badge-dot { width: 6px; height: 6px; }
.pcs-root .pcs-row-chip.is-live { color: var(--pcs-brand-ink); border-color: color-mix(in srgb, var(--pcs-brand) 28%, var(--pcs-border)); background: color-mix(in srgb, var(--pcs-brand) 10%, var(--pcs-bg)); }
.pcs-root .pcs-row-chip.is-dirty { color: var(--pcs-warn); border-color: color-mix(in srgb, var(--pcs-warn) 30%, var(--pcs-border)); background: color-mix(in srgb, var(--pcs-warn) 8%, var(--pcs-bg)); }
.pcs-root .pcs-remove-button { min-height: 28px; padding: 3px 10px; font-size: 11px; }
.pcs-root .pcs-remove-button:hover:not(:disabled) { color: var(--pcs-error); background: color-mix(in srgb, var(--pcs-error) 8%, var(--pcs-bg)); border-color: color-mix(in srgb, var(--pcs-error) 24%, var(--pcs-border)); }
.pcs-root .pcs-add-panel { display: flex; flex-direction: column; gap: 8px; padding: 12px var(--pcs-pad); border-bottom: 1px solid var(--pcs-border); background: var(--pcs-soft); }
.pcs-root .pcs-add-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.pcs-root .pcs-add-head strong { color: var(--pcs-fg); font-size: 12px; font-weight: 650; }
.pcs-root .pcs-add-head span { color: var(--pcs-muted); font-size: 11px; }
.pcs-root .pcs-add-options { display: flex; flex-wrap: wrap; gap: 8px; }
.pcs-root .pcs-add-option { display: flex; flex-direction: column; gap: 1px; min-width: 150px; max-width: 100%; padding: 8px 12px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius); background: var(--pcs-bg); color: inherit; text-align: left; transition: border-color .15s, box-shadow .15s; }
.pcs-root .pcs-add-option:hover:not(:disabled) { border-color: var(--pcs-hover-border); box-shadow: var(--pcs-shadow); }
.pcs-root .pcs-add-option strong { font-size: 12px; font-weight: 650; }
.pcs-root .pcs-add-option span { color: var(--pcs-muted); font-size: 11px; overflow-wrap: anywhere; }
.pcs-root .pcs-add-option:disabled { opacity: .55; }
.pcs-root .pcs-add-empty { margin: 0; font-size: 11px; }
.pcs-root .pcs-board-empty { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 22px var(--pcs-pad) 24px; }
.pcs-root .pcs-board-empty strong { font-size: 13px; }
.pcs-root .pcs-board-empty p { margin: 0 0 4px; color: var(--pcs-muted); font-size: 12px; }
.pcs-root .pcs-align-end { text-align: right; }
.pcs-root .pcs-control { display: block; width: 100%; min-width: 0; min-height: 34px; padding: 6px 10px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius); background-color: var(--pcs-field); color: var(--pcs-fg); font-size: 12px; line-height: 1.5; transition: border-color .15s, box-shadow .15s; }
.pcs-root .pcs-control:hover:not(:disabled) { border-color: var(--pcs-hover-border); }
.pcs-root .pcs-control:focus, .pcs-root .pcs-control:focus-visible { outline: none; border-color: var(--pcs-brand); box-shadow: var(--pcs-ring); }
.pcs-root select.pcs-control { -webkit-appearance: none; appearance: none; padding-right: 28px; background-image: var(--pcs-chevron); background-repeat: no-repeat; background-position: right 10px center; background-size: 10px 6px; text-overflow: ellipsis; white-space: nowrap; overflow: hidden; cursor: pointer; }
.pcs-root .pcs-control:disabled { opacity: .6; cursor: default; }
.pcs-root .pcs-help { margin-top: 6px; color: var(--pcs-muted); font-size: 11px; line-height: 1.6; overflow-wrap: anywhere; }
.pcs-root .pcs-overview { display: grid; grid-template-columns: minmax(0, 1.4fr) repeat(3, minmax(0, 1fr)); gap: 10px; min-width: 0; }
.pcs-root .pcs-overview-status, .pcs-root .pcs-metric { display: flex; align-items: center; gap: 10px; min-width: 0; min-height: 60px; padding: 10px 14px; border: 1px solid var(--pcs-border); border-radius: var(--pcs-radius-lg); background: var(--pcs-bg); box-shadow: var(--pcs-shadow); }
.pcs-root .pcs-metric { flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px; }
.pcs-root .pcs-overview-status.is-ready { border-color: color-mix(in srgb, var(--pcs-brand) 24%, var(--pcs-border)); background: linear-gradient(135deg, color-mix(in srgb, var(--pcs-brand) 9%, var(--pcs-bg)), var(--pcs-bg) 78%); }
.pcs-root .pcs-overview-status.is-waiting { border-color: color-mix(in srgb, var(--pcs-warn) 28%, var(--pcs-border)); background: color-mix(in srgb, var(--pcs-warn) 6%, var(--pcs-bg)); }
.pcs-root .pcs-overview-status > div { min-width: 0; }
.pcs-root .pcs-status-icon { display: flex; align-items: center; justify-content: center; flex: 0 0 30px; width: 30px; height: 30px; border-radius: 50%; color: var(--pcs-brand-ink); background: color-mix(in srgb, var(--pcs-brand) 14%, var(--pcs-bg)); font-size: 14px; font-weight: 700; }
.pcs-root .pcs-overview-caption, .pcs-root .pcs-metric > span { display: block; max-width: 100%; color: var(--pcs-muted); font-size: 11px; line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pcs-root .pcs-overview-status strong { display: block; color: var(--pcs-brand-ink); font-size: 13px; line-height: 1.5; font-weight: 650; white-space: nowrap; }
.pcs-root .is-waiting .pcs-status-icon { color: var(--pcs-warn); background: color-mix(in srgb, var(--pcs-warn) 14%, var(--pcs-bg)); }
.pcs-root .is-waiting strong { color: var(--pcs-warn); }
.pcs-root .pcs-metric > strong { display: block; color: var(--pcs-fg); font-size: 18px; line-height: 1.35; font-weight: 650; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
.pcs-root .pcs-empty { padding: 30px 16px; text-align: center; color: var(--pcs-muted); background: var(--pcs-layer); border: 1px dashed var(--pcs-border); border-radius: var(--pcs-radius-lg); font-size: 12px; }
.pcs-root .pcs-empty strong { display: block; margin-bottom: 6px; color: var(--pcs-fg); font-size: 14px; }
.pcs-root .pcs-muted { color: var(--pcs-muted); }
.pcs-root .pcs-small { font-size: 11px; font-weight: 400; }
.pcs-root .pcs-code { font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; }
.pcs-root .pcs-spin { display: inline-block; width: 12px; height: 12px; border: 1.7px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: pcs-spin .8s linear infinite; }
@keyframes pcs-spin { to { transform: rotate(360deg); } }
@keyframes pcs-pulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, currentColor 45%, transparent); } 70%, 100% { box-shadow: 0 0 0 5px transparent; } }
@container (max-width: 760px) {
  .pcs-root .pcs-provider-head { display: none; }
  .pcs-root .pcs-provider-row { grid-template-columns: minmax(0, 1fr) auto auto auto; grid-template-areas: "name models state remove" "control control concurrency concurrency"; row-gap: 8px; padding: 10px 14px; }
  .pcs-root .pcs-provider-name { grid-area: name; }
  .pcs-root .pcs-provider-models { grid-area: models; }
  .pcs-root .pcs-provider-control { grid-area: control; max-width: none; }
  .pcs-root .pcs-provider-concurrency { grid-area: concurrency; }
  .pcs-root .pcs-provider-state { grid-area: state; }
  .pcs-root .pcs-provider-remove { grid-area: remove; }
  .pcs-root .pcs-concurrency-control { grid-template-columns: 60px 96px; }
}
@container (max-width: 700px) {
  .pcs-root .pcs-layout { grid-template-columns: minmax(0, 1fr); }
}
@container (max-width: 520px) {
  .pcs-root .pcs-notice { display: none; }
  .pcs-root .pcs-hero { align-items: flex-start; }
  .pcs-root .pcs-brand-lockup { gap: 11px; }
  .pcs-root .pcs-brand-logo { flex-basis: 38px; width: 38px; height: 38px; border-radius: 10px; }
  .pcs-root .pcs-title { font-size: 18px; }
  .pcs-root .pcs-eyebrow { font-size: 9px; letter-spacing: .12em; }
  .pcs-root .pcs-subtitle { font-size: 11px; }
  .pcs-root .pcs-current { gap: 6px; padding: 7px 8px; }
  .pcs-root .pcs-current-chip { gap: 1px 6px; }
  .pcs-root .pcs-card-head { padding: 12px 14px; }
  .pcs-root .pcs-board-actions { flex: 1 1 100%; justify-content: flex-start; }
  .pcs-root .pcs-board-actions > :first-child { margin-right: auto; }
  .pcs-root .pcs-provider-row { grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: "name state remove" "control concurrency concurrency"; }
  .pcs-root .pcs-provider-models { display: none; }
  .pcs-root .pcs-overview { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .pcs-root .pcs-overview-status, .pcs-root .pcs-metric { min-height: 54px; padding: 9px 12px; }
  .pcs-root .pcs-status-icon { flex-basis: 26px; width: 26px; height: 26px; font-size: 13px; }
  .pcs-root .pcs-metric > strong { font-size: 17px; }
}
@container (max-width: 420px) {
  .pcs-root .pcs-provider-row { grid-template-areas: "name state remove" "control control control" "concurrency concurrency concurrency"; }
  .pcs-root .pcs-concurrency-control { grid-template-columns: 72px minmax(0, 1fr); }
  .pcs-root .pcs-refresh { min-width: 0; padding: 5px 10px; }
}
@media (max-width: 900px), (max-height: 760px) { .pcs-root { padding: 14px 18px; } }
@media (max-width: 520px) { .pcs-root { padding: 14px 12px; } }
.pcs-root .pcs-headers-body { display: flex; flex-direction: column; gap: 10px; }
.pcs-root .pcs-header-list { display: flex; flex-direction: column; gap: 6px; }
.pcs-root .pcs-header-columns, .pcs-root .pcs-header-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr) 34px; gap: 8px; align-items: center; }
.pcs-root .pcs-header-columns { padding: 0 2px 1px; color: var(--pcs-muted); font-size: 11px; letter-spacing: .02em; }
.pcs-root .pcs-header-name, .pcs-root .pcs-header-value { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.pcs-root .pcs-header-name.is-invalid { border-color: #d9534f; }
.pcs-root .pcs-header-remove { min-width: 34px; padding: 5px 0; color: var(--pcs-muted); }
.pcs-root .pcs-header-remove:hover:not(:disabled) { color: #d9534f; }
.pcs-root .pcs-format-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-start; }
.pcs-root .pcs-budget-field { flex: 0 1 190px; }
.pcs-root .pcs-budget-input { min-width: 0; }
.pcs-root .pcs-format-field { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 8px 10px; border: 1px solid var(--pcs-line); border-radius: 10px; background: var(--pcs-surface-2); }
.pcs-root .pcs-format-label { font-size: 11px; letter-spacing: .04em; color: var(--pcs-muted); text-transform: uppercase; }
.pcs-root .pcs-format-select { flex: 1 1 260px; min-width: 0; }
.pcs-root .pcs-format-hint { flex: 1 1 100%; font-size: 11px; color: var(--pcs-muted); }
.pcs-root .pcs-headers-empty { margin: 0; color: var(--pcs-muted); font-size: 11px; }
.pcs-root .pcs-headers-actions { display: flex; }
.pcs-root .pcs-field-hint { margin-top: 6px; color: var(--pcs-muted); font-size: 11px; line-height: 1.5; }
.pcs-root .pcs-field-error { margin-top: 6px; color: #d9534f; font-size: 11px; line-height: 1.5; }
@media (prefers-reduced-motion: reduce) { .pcs-root *, .pcs-root *::before, .pcs-root *::after { animation: none !important; transition: none !important; } }
`;

},
"/types.js": function(require,module,exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.API_PATH = exports.SETTINGS_NS = exports.PLUGIN_VERSION = exports.PLUGIN_NAME = void 0;
exports.PLUGIN_NAME = 'dsh-mimic';
/** Build replaces this marker with package.json version; the test suite asserts they match. */
exports.PLUGIN_VERSION = '0.9.0';
exports.SETTINGS_NS = 'dsh-mimic';
exports.API_PATH = '/dsh-mimic/api';
/** RPC: state {}; save {providerId,rule,revision}; listener {enabled,revision}; logs {}; clear {}. */

}}; const cache={};
function load(id) { if(cache[id])return cache[id].exports; if(!factories[id])return external(id); const module={exports:{}}; cache[id]=module; const local=(name)=>{ if(!name.startsWith("."))return external(name); const parts=id.split("/");parts.pop(); for(const p of name.split("/")){if(p==="..")parts.pop();else if(p!==".")parts.push(p);} return load(parts.join("/")); }; factories[id](local,module,module.exports); return module.exports;}
const entry=load("/client/index.js");return entry.default || entry;
}});
