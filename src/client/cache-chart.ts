import * as React from 'react';
import { CACHE_METRIC_INFO, CACHE_TONE_LABELS, axisTicks, barIndex, chartAxis, chartNote, chartSummary, metricSegments, metricTones, tipRows } from './cache-format.js';
import type { CacheChartData, CacheMetric } from './cache-format.js';
const h = React.createElement;
const swatch = (tone: string) => h('i', { className: 'pcs-cache-swatch is-' + tone, 'aria-hidden': true });

/** CSS bar chart (no chart library): three gridlines, stacked or single-tone bars, hover/keyboard tooltip with exact values. */
export function CacheChart({ id, labelledBy, hidden, metric, data }: {
  id: string; labelledBy: string; hidden: boolean; metric: CacheMetric; data: CacheChartData;
}) {
  // Highlight by bar key so a 5 s poll that slides the window keeps the same request highlighted (or clears it once it left).
  const [active, setActive] = React.useState<string | null>(null);
  const bars = data.bars ?? [];
  const found = barIndex(bars, active), current = found < 0 ? null : found;
  React.useEffect(() => { if (active !== null && found < 0) setActive(null); }, [active, found]);
  const info = CACHE_METRIC_INFO[metric];
  const axis = chartAxis(metric, bars);
  const note = chartNote(metric, bars);
  const ticks = axisTicks(bars.map(bar => bar.axis));
  const onKeyDown = (event: { key: string; preventDefault(): void }) => {
    if (event.key === 'Escape') { setActive(null); return; }
    const last = bars.length - 1;
    const next = event.key === 'ArrowLeft' ? (current ?? last + 1) - 1 : event.key === 'ArrowRight' ? (current ?? -1) + 1 : event.key === 'Home' ? 0 : event.key === 'End' ? last : null;
    if (next === null || last < 0) return;
    event.preventDefault(); setActive(bars[Math.max(0, Math.min(last, next))]!.key);
  };
  const bar = current === null ? undefined : bars[current];
  const tip = bar && current !== null ? h('div', {
    className: 'pcs-cache-tip', role: 'status',
    style: (current + 0.5) / bars.length <= 0.5 ? { left: 'calc(' + (current + 1) / bars.length * 100 + '% + 6px)' } : { right: 'calc(' + (bars.length - current) / bars.length * 100 + '% + 6px)' },
  }, h('strong', null, bar.heading), bar.meta ? h('span', null, bar.meta) : null,
    h('dl', null, ...tipRows(metric, bar.parts).flatMap(row => [
      h('dt', { key: row.label + '-t', className: row.current ? 'is-current' : undefined }, row.tone ? swatch(row.tone) : null, row.label),
      h('dd', { key: row.label + '-d', className: row.current ? 'is-current' : undefined }, row.value)]))) : null;
  return h('div', { id, role: 'tabpanel', 'aria-labelledby': labelledBy, hidden, className: 'pcs-cache-chart' },
    h('div', { className: 'pcs-cache-chart-head' },
      h('div', { className: 'pcs-cache-chart-title' }, h('strong', null, info.chart + ' · ' + (data.kind === 'hourly' ? '按小时' : '按请求')), h('span', null, data.scope)),
      h('ul', { className: 'pcs-cache-legend', 'aria-label': '图例' }, ...metricTones(metric).map(tone => h('li', { key: tone }, swatch(tone), CACHE_TONE_LABELS[tone])),
        metric === 'rate' && bars.some(item => item.requests > 0 && item.parts.hitRate === null) ? h('li', { key: 'none' }, h('i', { className: 'pcs-cache-swatch is-none', 'aria-hidden': true }), '无缓存字段') : null)),
    !bars.length ? h('p', { className: 'pcs-cache-chart-empty' }, data.empty) : h('div', { className: 'pcs-cache-plot' },
      h('div', { className: 'pcs-cache-yaxis', 'aria-hidden': true }, ...axis.labels.map((label, index) => h('span', { key: index, style: { bottom: index * 50 + '%' } }, label))),
      h('div', { className: 'pcs-cache-area' },
        h('div', {
          className: 'pcs-cache-canvas', role: 'img', tabIndex: 0, 'aria-label': chartSummary(metric, data) + '。按左右方向键查看每根柱的精确值。',
          onKeyDown, onMouseLeave: () => setActive(null), onBlur: () => setActive(null), onFocus: () => setActive(value => barIndex(bars, value) >= 0 ? value : bars[bars.length - 1]!.key),
        },
          ...[0, 50, 100].map(level => h('span', { key: 'g' + level, className: 'pcs-cache-gridline' + (level ? '' : ' is-base'), style: { bottom: level + '%' } })),
          h('div', { className: 'pcs-cache-bars' }, ...bars.map((item, index) => {
            const segments = metricSegments(metric, item.parts).filter(segment => segment.value > 0);
            const total = segments.reduce((sum, segment) => sum + segment.value, 0);
            const unknownRate = metric === 'rate' && item.requests > 0 && item.parts.hitRate === null;
            return h('div', { key: item.key, className: 'pcs-cache-bar' + (index === current ? ' is-active' : ''), onMouseEnter: () => setActive(item.key) },
              unknownRate ? h('span', { className: 'pcs-cache-stack is-none' }) : h('span', { className: 'pcs-cache-stack' + (total > 0 ? ' has-value' : ''), style: { height: Math.min(100, total / axis.max * 100) + '%' } },
                ...segments.map(segment => h('span', { key: segment.tone, className: 'pcs-cache-seg is-' + segment.tone, style: { height: segment.value / total * 100 + '%' } }))));
          }))),
        tip,
        note ? h('p', { className: 'pcs-cache-chart-note' }, note) : null),
      h('div', { className: 'pcs-cache-xaxis', 'aria-hidden': true }, ...ticks.map((tick, index) => h('span', { key: bars[index]!.key, className: tick?.minor ? 'is-minor' : undefined }, tick?.text ?? '')))));
}
