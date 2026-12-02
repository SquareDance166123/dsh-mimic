import * as React from 'react';
import type { CacheCounters, CacheDimensionStat, CacheProviderReport, PanelState } from '../types.js';
import { cacheDimensionKey, combineCounters } from './cache-model.js';
import type { COUNTER_KEYS } from './cache-model.js';
import { CACHE_METRIC_INFO, CACHE_METRICS, buildCacheChart, cacheKpis, exactNumber, outputReported } from './cache-format.js';
import type { CacheMetric } from './cache-format.js';
import { CacheChart } from './cache-chart.js';
const h = React.createElement;
const dimensionKey = (value: CacheDimensionStat): string => cacheDimensionKey(value);
const dimensionLabel = (value: CacheDimensionStat): string => [value.modelId || '未知模型', value.profile, value.protocol, value.purpose].filter(Boolean).join(' · ');
const FLAGS: [string, (typeof COUNTER_KEYS)[number]][] = [['缺 usage', 'missingUsageRequests'], ['字段未知', 'unknownCacheRequests'], ['用量异常', 'invalidUsageRequests'],
  ['首次观测', 'coldRequests'], ['会话回退', 'fallbackRequests'], ['同轮多次', 'retryRequests']];
type ChangeEvent = { currentTarget: { value: string } };
export function selectCacheCounters(report: CacheProviderReport, view: string, sessionTag: string, model: string): CacheCounters {
  if (view !== 'session' && !model) return view === 'recent' ? report.recent : report.lifetime;
  const rows = view === 'session' ? report.sessions.filter(item => item.sessionTag === sessionTag) : report.models;
  return combineCounters(rows.filter(item => !model || dimensionKey(item) === model).map(item => view === 'recent' ? item.recent : item.counters));
}
/** CC Switch style: filter toolbar, four KPI tabs that switch the chart metric, collapsible bar chart, data-quality footer. */
export function CacheInspector({ state, providerId }: {
  state: Pick<PanelState, 'runtime'>; providerId: string;
}) {
  const [view, setView] = React.useState('recent');
  const [sessionChoice, setSessionChoice] = React.useState('');
  const [modelChoice, setModelChoice] = React.useState('');
  const [metric, setMetric] = React.useState<CacheMetric>('total');
  const [chartOpen, setChartOpen] = React.useState(true);
  const uid = 'pcs-cache-' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const report = state.runtime.cacheReport;
  const provider = report?.providers.find(item => item.providerId === providerId);
  const sessions = [...new Set(provider?.sessions.map(item => item.sessionTag!).filter(Boolean) ?? [])];
  const chosenSession = sessions.includes(sessionChoice) ? sessionChoice : provider?.latestSessionTag ?? sessions[0] ?? '';
  const model = provider?.models.some(item => dimensionKey(item) === modelChoice) ? modelChoice : '';
  const counters = provider ? selectCacheCounters(provider, view, chosenSession, model) : combineCounters([]);
  const windowSize = report?.windowSize ?? 20;
  const chart = buildCacheChart(provider, { view, sessionTag: chosenSession, model, now: Date.now(), hours: report?.hourlyWindow ?? 24, windowSize });
  // 0.5 hosts omit outputTokens: the total then covers input only and output reads — instead of 0.
  const kpis = cacheKpis(counters, outputReported(report));
  const onTabKey = (event: { key: string; preventDefault(): void; currentTarget: { querySelectorAll(selector: string): ArrayLike<{ focus(): void }> } }) => {
    const index = CACHE_METRICS.indexOf(metric), count = CACHE_METRICS.length;
    const next = event.key === 'ArrowRight' ? (index + 1) % count : event.key === 'ArrowLeft' ? (index + count - 1) % count : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1;
    if (next < 0) return;
    event.preventDefault(); setMetric(CACHE_METRICS[next]!);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  };
  const filter = (label: string, control: React.ReactElement, className = '') => h('label', { className: 'pcs-cache-filter' + className }, h('span', null, label), control);
  const extra = (counters.cancelled ? ' · 取消 ' + counters.cancelled : '') + (counters.incomplete ? ' · 未完整 ' + counters.incomplete : '');
  return h('article', { className: 'pcs-card pcs-cache-inspector', 'aria-label': '缓存统计' },
    h('div', { className: 'pcs-card-head' }, h('div', null, h('div', { className: 'pcs-card-kicker' }, 'CACHE INSIGHTS'), h('h3', null, '缓存统计')),
      h('span', { className: 'pcs-small pcs-muted' }, '每 5 秒自动更新')),
    h('div', { className: 'pcs-card-body' },
      h('div', { className: 'pcs-cache-toolbar' },
        filter('统计范围', h('select', { className: 'pcs-control', 'aria-label': '缓存统计范围', value: view, onChange: (e: ChangeEvent) => setView(e.currentTarget.value) },
          h('option', { value: 'recent' }, '最近 ' + windowSize + ' 次 HTTP'), h('option', { value: 'lifetime' }, '本次运行累计'), h('option', { value: 'session' }, '指定会话累计'))),
        filter('模型维度', h('select', { className: 'pcs-control', 'aria-label': '缓存模型维度', value: model, onChange: (e: ChangeEvent) => setModelChoice(e.currentTarget.value) },
          h('option', { value: '' }, '全部模型 / 身份 / 协议'), ...(provider?.models.map(item => h('option', { key: dimensionKey(item), value: dimensionKey(item) }, dimensionLabel(item))) ?? []))),
        view === 'session' ? filter('会话摘要', h('select', { className: 'pcs-control pcs-code', 'aria-label': '缓存会话摘要', value: chosenSession, onChange: (e: ChangeEvent) => setSessionChoice(e.currentTarget.value) },
          !sessions.length ? h('option', { value: '' }, '暂无会话') : null,
          ...sessions.map(tag => h('option', { value: tag, key: tag }, (tag === provider?.latestSessionTag ? '最近活动 · ' : '') + tag))), ' is-session') : null,
        h('span', { className: 'pcs-cache-requests', title: '计数均为上游 HTTP 尝试（含重试），不是对话轮次。成功 ' + counters.success + ' · 失败 ' + counters.failed + ' · 取消 ' + counters.cancelled + ' · 未完整 ' + counters.incomplete },
          h('strong', null, exactNumber(counters.requests)), ' 次 HTTP · 成功 ' + counters.success + ' · 失败 ' + counters.failed + extra)),
      h('div', { className: 'pcs-cache-board' + (chartOpen ? '' : ' is-collapsed') },
        h('div', { className: 'pcs-cache-kpis', role: 'tablist', 'aria-label': '缓存图表指标', onKeyDown: onTabKey },
          ...CACHE_METRICS.map(id => {
            const selected = id === metric, info = CACHE_METRIC_INFO[id], kpi = kpis[id];
            return h('button', { key: id, type: 'button', role: 'tab', id: uid + '-tab-' + id, className: 'pcs-cache-kpi is-' + id + (selected ? ' is-selected' : ''),
              'aria-selected': selected, 'aria-controls': uid + '-chart', 'aria-describedby': uid + '-help-' + id, tabIndex: selected ? 0 : -1, onClick: () => setMetric(id) },
              h('span', { className: 'pcs-cache-kpi-label' }, info.label, h('span', { className: 'pcs-cache-help', title: info.help, 'aria-hidden': true }, '?')),
              h('strong', { className: 'pcs-cache-kpi-value', title: kpi.title }, kpi.text),
              h('small', { className: 'pcs-cache-kpi-detail', title: kpi.detailTitle }, ...(kpi.compact ? [h('span', { key: 'full', className: 'pcs-cache-kpi-full' }, kpi.detail),
                h('span', { key: 'compact', className: 'pcs-cache-kpi-compact' }, kpi.compact)] : [kpi.detail])),
              h('span', { className: 'pcs-cache-sr', id: uid + '-help-' + id }, kpi.title + '。' + kpi.detailTitle + '。' + info.help));
          })),
        h('div', { className: 'pcs-cache-seam' }, h('button', { type: 'button', className: 'pcs-cache-toggle', 'aria-expanded': chartOpen, 'aria-controls': uid + '-chart',
          'aria-label': chartOpen ? '收起图表' : '展开图表', title: chartOpen ? '收起图表' : '展开图表', onClick: () => setChartOpen(open => !open) },
          h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true, focusable: 'false' },
            h('path', { d: 'M4 6l4 4 4-4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' })))),
        h(CacheChart, { id: uid + '-chart', labelledBy: uid + '-tab-' + metric, hidden: !chartOpen, metric, data: chart })),
      h('div', { className: 'pcs-cache-foot' },
        h('span', { className: 'pcs-cache-foot-title' }, '数据质量'),
        ...FLAGS.map(([label, key]) => h('span', { key, className: 'pcs-cache-flag' + (counters[key] ? '' : ' is-zero') }, label, h('strong', null, String(counters[key])))),
        h('span', { className: 'pcs-cache-foot-note', title: '命中率 = 缓存读取 Token / 已明确报告缓存字段的总输入 Token；Claude 总输入含普通输入、缓存读取和写入。' }, '缺少缓存字段记为未知；明确返回 0 才计零命中。'))));
}
