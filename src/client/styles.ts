export const PANEL_CSS = String.raw`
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
