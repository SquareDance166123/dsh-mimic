/** Cache inspector (CC Switch style KPI tabs + bar chart). Every rule is scoped under .pcs-cache-inspector; shared tokens come from PANEL_CSS. */
export const CACHE_CSS = String.raw`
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
