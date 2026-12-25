import * as React from 'react';
import { PLUGIN_NAME, PLUGIN_VERSION } from '../types.js';
import type { ClientKind } from '../types.js';
import {
  MAX_PROVIDERS, addableProviders, addProviderToPanel, buildCommitRequest,
  configuredProviders, createPanelApi, dirtyProviderIds, emptyEditorSession, isDraftDirty,
  isRevisionConflict, markRevisionConflict, panelProviders, reconcileState, redactText,
  draftFormat, draftMaxOutputTokens, parseHeaderRows, selectableProfiles, removeProviderFromPanel, selectProvider, setDraftClient, setDraftFormat, setDraftMaxOutputTokens, simulatingRules, updateDraft,
} from './model.js';
import type { PanelApi, PanelApiRequest, RuleDraft } from './model.js';
import { PANEL_TITLE, registerClientUi, SLOT_SERVICE_ID } from './slots.js';
import type { ClientContext } from './slots.js';
import { LOGO_DATA_URI, MONO_LOGO_DATA_URI } from './brand.js';
import { PANEL_CSS } from './styles.js';
import { CACHE_CSS } from './cache-styles.js';
import { CacheInspector } from './cache-panel.js';

const h = React.createElement;
const CLIENTS: { id: ClientKind; label: string; description: string; short: string }[] = [
  { id: 'none', label: '原样请求', short: 'N', description: '保持原始请求' },
  { id: 'claude-code', label: 'Claude Code', short: 'C', description: 'Anthropic Messages' },
  { id: 'codex', label: 'Codex', short: 'C', description: 'OpenAI Responses' },
  { id: 'antigravity', label: 'Antigravity', short: 'A', description: 'Gemini GenerateContent' },
];
const clientLabel = (client: ClientKind): string => CLIENTS.find(item => item.id === client)?.label ?? client;
function hostOf(url: string | undefined): string {
  if (!url) return '默认端点';
  try { return new URL(url).host; } catch { return url; }
}
/** Decorative monogram for a provider row; the accessible name stays the provider label. */
const initialOf = (label: string): string => (Array.from(label.trim())[0] ?? '?').toUpperCase();
const SidebarIcon: React.FC<{ size?: number }> = ({ size = 16 }) => h('span', {
  className: 'pcs-sidebar-logo', 'aria-hidden': true,
  style: {
    display: 'inline-block', flexShrink: 0, backgroundColor: 'currentColor', verticalAlign: 'middle',
    width: size, height: size,
    WebkitMaskPosition: 'center', maskPosition: 'center', WebkitMaskSize: 'contain', maskSize: 'contain',
    WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
    WebkitMaskImage: `url("${MONO_LOGO_DATA_URI}")`, maskImage: `url("${MONO_LOGO_DATA_URI}")`,
  },
});
type Operation = 'refresh' | 'save' | 'add' | 'remove';
export interface ProviderClientPanelProps { api?: PanelApi }
function statusLabel(transport: string): string {
  return transport === 'active' ? '接入已就绪' : transport === 'waiting' ? '等待接入' : '暂不可用';
}

export function ProviderClientPanel({ api: providedApi }: ProviderClientPanelProps = {}) {
  const api = React.useMemo(() => providedApi ?? createPanelApi(), [providedApi]);
  const [session, setSession] = React.useState(emptyEditorSession);
  const [busy, setBusy] = React.useState<Operation | null>(null);
  const [adding, setAdding] = React.useState(false);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const alive = React.useRef(false);
  const sequence = React.useRef(0);
  const pending = React.useRef(false);
  const abort = React.useRef<AbortController | null>(null);
  const current = React.useRef(session);
  current.current = session;
  const fieldId = 'pcs-' + React.useId().replace(/:/g, '');

  const run = React.useCallback(async (operation: Operation, request: PanelApiRequest, savedProviderId?: string, success?: string) => {
    if (pending.current || !alive.current) return;
    pending.current = true;
    const ticket = ++sequence.current;
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 20_000);
    setBusy(operation); setError(''); setNotice('');
    try {
      const reply = await api.call(request, controller.signal);
      if (!alive.current || ticket !== sequence.current) return;
      if (!reply.state) throw new Error('服务未返回最新状态。');
      setSession(previous => {
        const next = reconcileState(previous, reply.state!, savedProviderId);
        const added = savedProviderId !== undefined && request.action === 'add' && next.drafts[savedProviderId] !== undefined;
        return added ? { ...next, selectedProviderId: savedProviderId } : next;
      });
      setAdding(false);
      setNotice(success ?? (operation === 'save' ? '已保存，立即生效。' : '已读取最新状态。'));
    } catch (failure) {
      if (!alive.current || ticket !== sequence.current) return;
      if (isRevisionConflict(failure)) {
        setSession(markRevisionConflict);
        setError('配置已在别处更新，请先刷新，再重新保存。');
      } else {
        setError(timedOut ? '读取超时，请重试。'
          : redactText(failure instanceof Error ? failure.message : '请求未完成，请重试。'));
      }
    } finally {
      clearTimeout(timeout);
      if (alive.current && ticket === sequence.current) { pending.current = false; abort.current = null; setBusy(null); }
    }
  }, [api]);

  /** Commits membership plus rule edits for the whole panel in one revision. */
  const commitChanges = React.useCallback(async () => {
    if (pending.current || !alive.current) return;
    pending.current = true;
    const ticket = ++sequence.current;
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 20_000);
    setBusy('save'); setError(''); setNotice('');
    try {
      const request = buildCommitRequest(current.current);
      const reply = await api.call(request, controller.signal);
      if (!alive.current || ticket !== sequence.current) return;
      if (!reply.state) throw new Error('服务未返回最新状态。');
      setSession(reconcileState(current.current, reply.state));
      setNotice('已保存，立即生效。');
    } catch (failure) {
      if (!alive.current || ticket !== sequence.current) return;
      if (isRevisionConflict(failure)) {
        setSession(markRevisionConflict);
        setError('配置已在别处更新，请先刷新，再重新保存。');
      } else {
        setError(timedOut ? '读取超时，请重试。'
          : redactText(failure instanceof Error ? failure.message : '请求未完成，请重试。'));
      }
    } finally {
      clearTimeout(timeout);
      if (alive.current && ticket === sequence.current) { pending.current = false; abort.current = null; setBusy(null); }
    }
  }, [api]);

  React.useEffect(() => {
    alive.current = true;
    void run('refresh', { action: 'state' });
    return () => { alive.current = false; sequence.current++; pending.current = false; abort.current?.abort(); };
  }, [run]);

  React.useEffect(() => {
    let disposed = false, polling = false;
    let controller: AbortController | undefined;
    const timer = setInterval(() => {
      if (polling || pending.current || !current.current.snapshot || document.visibilityState === 'hidden') return;
      polling = true;
      const ticket = sequence.current;
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 4500);
      void api.call({ action: 'state' }, controller.signal).then(reply => {
        if (disposed || !alive.current || pending.current || ticket !== sequence.current || !reply.state) return;
        // Refresh only runtime so polling preserves the draft, baseline and configuration revision.
        setSession(previous => previous.snapshot ? { ...previous, snapshot: { ...previous.snapshot, runtime: reply.state!.runtime } } : previous);
      }).catch(() => { /* manual refresh reports connectivity errors */ }).finally(() => { clearTimeout(timeout); polling = false; });
    }, 5000);
    return () => { disposed = true; clearInterval(timer); controller?.abort(); };
  }, [api]);

  const snapshot = session.snapshot;
  const providers = panelProviders(session);
  const catalog = snapshot ? configuredProviders(snapshot.providers) : [];
  const available = snapshot ? addableProviders(session) : [];
  const transportActive = snapshot?.runtime.transport === 'active';
  const simulating = snapshot ? simulatingRules(snapshot, providers) : [];
  const dirtyIds = snapshot ? dirtyProviderIds(session) : [];
  const blocked = busy !== null;
  const patchFor = (providerId: string, change: Partial<RuleDraft>) => {
    if (pending.current) return;
    setError(''); setNotice('');
    setSession(previous => updateDraft(previous, providerId, change));
  };
  const chooseProvider = (id: string) => {
    if (pending.current) return;
    setError(''); setNotice(''); setSession(previous => selectProvider(previous, id));
  };
  const saveAll = () => {
    try {
      if (!dirtyProviderIds(current.current).length) return;
      void commitChanges();
    } catch (failure) { setError(failure instanceof Error ? failure.message : '请检查规则。'); }
  };
  const addProviderRow = (id: string) => {
    setError(''); setNotice('');
    setAdding(false);
    setSession(previous => addProviderToPanel(previous, id));
  };
  const removeProviderRow = (id: string) => {
    setError(''); setNotice('');
    setSession(previous => removeProviderFromPanel(previous, id));
  };
  const button = (text: string, onClick: () => void, options: { disabled?: boolean; primary?: boolean; className?: string } = {}) =>
    h('button', { type: 'button', className: 'pcs-button' + (options.primary ? ' pcs-button-primary' : '') + (options.className ? ' ' + options.className : ''),
      onClick, disabled: blocked || options.disabled }, text);
  const concurrencyStat = snapshot?.runtime.concurrency?.find(item => item.providerId === session.selectedProviderId);

  const board = snapshot ? h('article', { className: 'pcs-card pcs-provider-board', 'aria-labelledby': fieldId + '-board' },
    h('div', { className: 'pcs-card-head' },
      h('div', null,
        h('div', { className: 'pcs-card-kicker' }, 'PROVIDERS'),
        h('div', { className: 'pcs-card-title' },
          h('h3', { id: fieldId + '-board' }, '供应商与模拟客户端'),
          h('span', { className: 'pcs-count', title: '已添加 ' + providers.length + ' / 上限 ' + MAX_PROVIDERS }, providers.length + ' / ' + MAX_PROVIDERS)),
        h('p', { className: 'pcs-card-sub' }, '按需添加要模拟的供应商，每行独立选择客户端；最多 ' + MAX_PROVIDERS + ' 个。')),
      h('div', { className: 'pcs-board-actions' },
        dirtyIds.length ? h('span', { className: 'pcs-board-dirty' }, dirtyIds.length + ' 项待保存') : h('span', { className: 'pcs-muted pcs-small pcs-board-synced' }, '全部已同步'),
        button(adding ? '收起' : '新增供应商', () => { setError(''); setNotice(''); setAdding(value => !value); },
          { disabled: !available.length || providers.length >= MAX_PROVIDERS }),
        button(busy === 'save' ? '保存中…' : dirtyIds.length > 1 ? `保存全部 ${dirtyIds.length}` : '保存更改',
          saveAll, { primary: true, disabled: !dirtyIds.length || session.revisionStale }))),
    adding ? h('div', { className: 'pcs-add-panel' },
      h('div', { className: 'pcs-add-head' },
        h('strong', null, '选择要添加的供应商'),
        h('span', null, '已添加 ' + providers.length + ' / ' + MAX_PROVIDERS)),
      available.length ? h('div', { className: 'pcs-add-options' },
        ...available.map(provider => h('button', { key: provider.id, type: 'button', className: 'pcs-add-option',
          disabled: blocked || providers.length >= MAX_PROVIDERS, onClick: () => addProviderRow(provider.id) },
          h('strong', null, provider.label),
          h('span', null, provider.modelIds.length + ' 模型 · ' + hostOf(provider.baseUrl)))))
        : h('p', { className: 'pcs-muted pcs-add-empty' }, providers.length >= MAX_PROVIDERS ? '已达上限，先移除一个再添加。' : '没有可添加的供应商。')) : null,
    providers.length ? h('div', { className: 'pcs-provider-table', role: 'table', 'aria-label': '供应商模拟客户端列表' },
      h('div', { className: 'pcs-provider-head', role: 'row' },
        h('span', { role: 'columnheader' }, '供应商'),
        h('span', { role: 'columnheader' }, '模型'),
        h('span', { role: 'columnheader' }, '模拟客户端'),
        h('span', { role: 'columnheader' }, '并发上限'),
        h('span', { role: 'columnheader', className: 'pcs-align-end' }, '状态'),
        h('span', { role: 'columnheader', className: 'pcs-align-end' }, '操作')),
      ...providers.map(provider => {
        const rowDraft = session.drafts[provider.id];
        const rowForm = rowDraft?.form;
        const rowDirty = rowDraft ? isDraftDirty(rowDraft) : false;
        const concurrencyText = rowForm?.concurrencyText.trim() ?? '';
        const concurrencyInvalid = concurrencyText !== '' && (!/^\d+$/.test(concurrencyText) || Number(concurrencyText) > 64);
        const rowSaved = snapshot.config.providers[provider.id];
        const live = rowSaved !== undefined && rowSaved.client !== 'none';
        const state = rowDirty ? '未保存' : live ? '模拟中' : '原样';
        const stateClass = rowDirty ? 'is-dirty' : live ? 'is-live' : '';
        return h('div', { key: provider.id, role: 'row',
          className: 'pcs-provider-row' + (provider.id === session.selectedProviderId ? ' is-selected' : '') + (rowDirty ? ' is-dirty' : '') },
        h('div', { role: 'cell', className: 'pcs-provider-name' },
          h('button', { type: 'button', className: 'pcs-provider-pick', 'aria-pressed': provider.id === session.selectedProviderId,
            onClick: () => chooseProvider(provider.id) },
          h('span', { className: 'pcs-provider-avatar', 'aria-hidden': true }, initialOf(provider.label)),
          h('span', { className: 'pcs-provider-text' },
            h('strong', null, provider.label),
            h('span', { className: 'pcs-provider-meta', title: provider.baseUrl ?? '' }, hostOf(provider.baseUrl) + ' · ' + provider.adapter)))),
        h('div', { role: 'cell', className: 'pcs-provider-models' },
          h('strong', null, String(provider.modelIds.length)), h('span', null, '模型')),
        h('div', { role: 'cell', className: 'pcs-provider-control' },
          h('select', { className: 'pcs-control pcs-row-select', 'aria-label': provider.label + ' 的模拟客户端',
            title: '选择要模拟的客户端档案；同名客户端可能提供多个版本',
            value: rowForm ? (rowForm.client === 'none' ? 'none' : rowForm.profile) : 'none', disabled: blocked || !rowForm,
            onChange: (event: { currentTarget: { value: string } }) => {
              if (!rowForm) return;
              const value = event.currentTarget.value;
              const profile = snapshot.profiles.find(item => item.id === value);
              if (!profile) { patchFor(provider.id, setDraftClient(rowForm, 'none', snapshot.profiles)); return; }
              patchFor(provider.id, { ...setDraftClient(rowForm, profile.client, snapshot.profiles), profile: profile.id });
            } },
          ...CLIENTS.flatMap(client => client.id === 'none'
            ? [h('option', { key: 'none', value: 'none' }, client.label)]
            : selectableProfiles(snapshot.profiles, client.id).map(profile =>
              h('option', { key: profile.id, value: profile.id, title: profile.label }, client.label + ' · ' + profile.id))))),
        h('div', { role: 'cell', className: 'pcs-provider-concurrency' },
          h('div', { className: 'pcs-concurrency-control' },
            h('input', { className: 'pcs-control pcs-row-number' + (concurrencyInvalid ? ' is-invalid' : ''), type: 'number', inputMode: 'numeric',
              min: 0, max: 64, step: 1, value: rowForm?.concurrencyText ?? '', placeholder: '0', title: '并发上限，0 = 不限制（1–64）',
              'aria-label': provider.label + ' 的并发上限', 'aria-invalid': concurrencyInvalid ? 'true' : undefined,
              disabled: blocked || !rowForm,
              onChange: (event: { currentTarget: { value: string } }) => {
                if (rowForm) patchFor(provider.id, { concurrencyText: event.currentTarget.value });
              } }),
            h('select', { className: 'pcs-control pcs-row-mode', value: rowForm?.concurrencyMode ?? 'queue',
              title: '超出并发上限时：排队等待或直接报错', 'aria-label': provider.label + ' 超出并发上限时',
              disabled: blocked || !rowForm,
              onChange: (event: { currentTarget: { value: string } }) => {
                if (rowForm) patchFor(provider.id, { concurrencyMode: event.currentTarget.value === 'reject' ? 'reject' : 'queue' });
              } },
            h('option', { value: 'queue' }, '排队'), h('option', { value: 'reject' }, '报错')))),
        h('div', { role: 'cell', className: 'pcs-provider-state' },
          h('span', { className: 'pcs-row-chip ' + stateClass }, h('span', { className: 'pcs-badge-dot', 'aria-hidden': true }), state)),
        h('div', { role: 'cell', className: 'pcs-provider-remove' },
          button('移除', () => removeProviderRow(provider.id), { className: 'pcs-button-quiet pcs-remove-button', disabled: blocked })));
      }))
      : h('div', { className: 'pcs-board-empty' },
        h('strong', null, '还没有添加供应商'),
        h('p', null, '点「新增供应商」从 DSH 已有的 ' + catalog.length + ' 个供应商中选择，最多 ' + MAX_PROVIDERS + ' 个。'),
        button('新增供应商', () => setAdding(true), { primary: true, disabled: !available.length || blocked }))) : null;

  const selectedProvider = providers.find(provider => provider.id === session.selectedProviderId);
  const selectedDraft = selectedProvider ? session.drafts[selectedProvider.id] : undefined;
  const headerRows = selectedDraft ? selectedDraft.form.headerRows : [];
  const headerProblem = (() => {
    if (!selectedDraft) return '';
    try { parseHeaderRows(selectedDraft.form.headerRows); return ''; }
    catch (failure) { return failure instanceof Error ? failure.message : '请检查自定义请求头。'; }
  })();
  const headersCard = selectedProvider && selectedDraft && snapshot
    ? h('article', { className: 'pcs-card pcs-headers-card', 'aria-labelledby': fieldId + '-headers' },
      h('div', { className: 'pcs-card-head' },
        h('div', null,
          h('div', { className: 'pcs-card-kicker' }, 'CUSTOM HEADERS'),
          h('h3', { id: fieldId + '-headers' }, '自定义请求头'),
          h('p', { className: 'pcs-card-sub' }, '按「名称 / 值」逐行填写，随 ' + clientLabel(selectedDraft.form.client) + ' 伪装请求一起发送。')),
        h('span', { className: 'pcs-count', title: '当前选中的供应商' }, selectedProvider.label)),
      h('div', { className: 'pcs-card-body pcs-headers-body' },
        selectedDraft.form.client === 'antigravity'
          ? h('div', { className: 'pcs-format-row' },
            h('label', { className: 'pcs-format-field' },
              h('span', { className: 'pcs-format-label' }, '接口形态'),
              h('select', { className: 'pcs-control pcs-format-select', value: draftFormat(selectedDraft.form), disabled: blocked,
                'aria-label': selectedProvider.label + ' 的 antigravity 接口形态',
                onChange: (event: { currentTarget: { value: string } }) => {
                  patchFor(selectedProvider.id, setDraftFormat(selectedDraft.form, event.currentTarget.value === 'gemini' ? 'gemini' : 'cloudcode'));
                } },
              h('option', { value: 'cloudcode' }, 'Cloud Code · /v1internal（原生 Antigravity）'),
              h('option', { value: 'gemini' }, 'Gemini 原生 · /v1beta（第三方中转）')),
              h('span', { className: 'pcs-format-hint' }, '中转站只提供 Gemini 原生接口时选第二项。')),
            h('label', { className: 'pcs-format-field pcs-budget-field' },
              h('span', { className: 'pcs-format-label' }, '输出预算'),
              h('input', { className: 'pcs-control pcs-budget-input', type: 'number', min: 1, max: 262144, step: 1,
                value: draftMaxOutputTokens(selectedDraft.form) ?? '', placeholder: '默认（模型上限）', disabled: blocked,
                'aria-label': selectedProvider.label + ' 的单次输出 token 预算',
                onChange: (event: { currentTarget: { value: string } }) => {
                  const raw = event.currentTarget.value.trim();
                  const parsed = raw ? Number(raw) : undefined;
                  patchFor(selectedProvider.id, setDraftMaxOutputTokens(selectedDraft.form, parsed !== undefined && Number.isFinite(parsed) ? Math.trunc(parsed) : undefined));
                } }),
              h('span', { className: 'pcs-format-hint' }, '留空按模型上限；配额紧张时填 8192 / 16384。'))
          )
          : null,
        h('div', { className: 'pcs-header-list' },
          h('div', { className: 'pcs-header-columns', 'aria-hidden': true },
            h('span', null, '请求头'), h('span', null, '值'), h('span', null, '')),
          headerRows.length
            ? headerRows.map((row, index) => h('div', { className: 'pcs-header-row', key: 'custom-header-' + index },
              h('input', {
                className: 'pcs-control pcs-header-name' + (headerProblem ? ' is-invalid' : ''),
                value: row.name, spellCheck: false, placeholder: 'originator', disabled: blocked,
                'aria-label': '第 ' + (index + 1) + ' 个请求头名称',
                onChange: (event: { currentTarget: { value: string } }) => {
                  const next = headerRows.map((item, at) => (at === index ? { name: event.currentTarget.value, value: item.value } : item));
                  patchFor(selectedProvider.id, { headerRows: next });
                },
              }),
              h('input', {
                className: 'pcs-control pcs-header-value',
                value: row.value, spellCheck: false, placeholder: '值', disabled: blocked,
                'aria-label': (row.name || '第 ' + (index + 1) + ' 个请求头') + ' 的取值',
                onChange: (event: { currentTarget: { value: string } }) => {
                  const next = headerRows.map((item, at) => (at === index ? { name: item.name, value: event.currentTarget.value } : item));
                  patchFor(selectedProvider.id, { headerRows: next });
                },
              }),
              h('button', {
                type: 'button', className: 'pcs-button pcs-header-remove',
                title: '删除这一行', 'aria-label': '删除 ' + (row.name || '第 ' + (index + 1) + ' 个请求头'),
                disabled: blocked,
                onClick: () => patchFor(selectedProvider.id, { headerRows: headerRows.filter((_, at) => at !== index) }),
              }, h('span', { 'aria-hidden': true }, '✕'))))
            : h('p', { className: 'pcs-headers-empty' }, '还没有自定义请求头，点下面按钮添加。')),
        h('div', { className: 'pcs-headers-actions' },
          button('+ 添加请求头', () => patchFor(selectedProvider.id, { headerRows: [...headerRows, { name: '', value: '' }] }), { disabled: blocked })),
        headerProblem
          ? h('p', { className: 'pcs-field-error', role: 'alert' }, headerProblem)
          : h('p', { className: 'pcs-field-hint' }, '名称为标准 HTTP 头字段，originator、user-agent 等身份头可覆盖；连接、鉴权、Cookie 与传输层头不可覆盖，最多 64 项。')))
    : null;

  const overview = snapshot ? h('aside', { className: 'pcs-overview', 'aria-label': '运行概况' },
    h('div', { className: 'pcs-overview-status ' + (transportActive ? 'is-ready' : 'is-waiting'), title: snapshot.runtime.detail },
      h('span', { className: 'pcs-status-icon', 'aria-hidden': true }, transportActive ? '✓' : '·'),
      h('div', null, h('span', { className: 'pcs-overview-caption' }, '运行概况'), h('strong', null, statusLabel(snapshot.runtime.transport)))),
    h('div', { className: 'pcs-metric' }, h('span', null, '供应商'), h('strong', null, String(providers.length))),
    h('div', { className: 'pcs-metric' }, h('span', null, '模拟中'), h('strong', null, String(simulating.length))),
    h('div', { className: 'pcs-metric' }, h('span', null, '当前并发'), h('strong', null, concurrencyStat ? concurrencyStat.active + ' / ' + concurrencyStat.limit : '—'))) : null;

  return h('section', { className: 'pcs-root', 'aria-labelledby': fieldId + '-title', 'aria-busy': blocked },
    h('style', null, PANEL_CSS + CACHE_CSS),
    h('header', { className: 'pcs-hero' },
      h('div', { className: 'pcs-brand-lockup' }, h('img', { className: 'pcs-brand-logo', src: LOGO_DATA_URI, alt: '', width: 44, height: 44, draggable: false }), h('div', null,
        h('div', { className: 'pcs-eyebrow' }, 'DSH PLUGIN · WIRE IDENTITY'),
        h('h2', { className: 'pcs-title', id: fieldId + '-title' }, PANEL_TITLE, h('span', { className: 'pcs-version' }, 'v' + PLUGIN_VERSION)),
        h('p', { className: 'pcs-subtitle' }, '供应商配置与缓存表现，一屏掌握。'))),
      h('div', { className: 'pcs-header-actions' }, notice ? h('span', { className: 'pcs-notice', role: 'status' }, notice) : null,
        h('button', { type: 'button', className: 'pcs-button pcs-refresh', disabled: blocked, onClick: () => { void run('refresh', { action: 'state' }); } },
          busy === 'refresh' ? h('span', { className: 'pcs-spin', 'aria-hidden': true }) : h('span', { 'aria-hidden': true }, '↻'), busy === 'refresh' ? '刷新中…' : '刷新'))),
    snapshot ? h('div', { className: 'pcs-current' + (simulating.length ? '' : ' pcs-current-idle') },
      h('span', { className: 'pcs-current-heading' }, h('span', { className: 'pcs-live-dot', 'aria-hidden': true }), '当前模拟'),
      simulating.length ? simulating.map(({ provider, rule }) => h('button', { type: 'button', key: provider.id, className: 'pcs-current-chip', disabled: blocked,
        'aria-pressed': provider.id === session.selectedProviderId, onClick: () => chooseProvider(provider.id) },
        h('strong', null, provider.label), h('span', null, clientLabel(rule.client) + ' · ' + (rule.profile ?? '默认 profile') + (rule.concurrency ? ' · 并发 ' + rule.concurrency : ''))))
        : h('span', { className: 'pcs-muted' }, '未启用 · 添加供应商后选择客户端并保存')) : null,
    session.revisionStale ? h('div', { className: 'pcs-banner pcs-banner-warning', role: 'alert' }, '配置已更新，请刷新后再保存。') : null,
    error ? h('div', { className: 'pcs-banner pcs-banner-error', role: 'alert' }, error) : null,
    !snapshot ? h('div', { className: 'pcs-empty' }, h('strong', null, busy === 'refresh' ? '正在连接 DSH' : '尚未读取状态'), '正在读取供应商配置，请稍候。') : null,
    snapshot && !catalog.length ? h('div', { className: 'pcs-empty' }, h('strong', null, '尚未发现可用供应商'), '先在 DSH 供应商设置里配置模型连接，再刷新此面板。') : null,
    snapshot && catalog.length ? board : null,
    snapshot && catalog.length ? headersCard : null,
    snapshot ? h('div', { className: 'pcs-layout pcs-layout-solo' },
      h('div', { className: 'pcs-dashboard' }, overview, session.selectedProviderId ? h(CacheInspector, { key: session.selectedProviderId, state: snapshot, providerId: session.selectedProviderId }) : null)) : null);
}

/** The main slot supplies bounded space; overflow remains available on small screens and large text. */
export function ProviderClientPage(props: ProviderClientPanelProps = {}) {
  return h('div', {
    className: 'pcs-viewport', role: 'region', 'aria-label': '客户端模拟面板', tabIndex: 0,
    style: { width: '100%', height: '100%', maxHeight: '100%', minHeight: 0, minWidth: 0, flex: '1 1 0',
      overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain' },
  }, h<ProviderClientPanelProps>(ProviderClientPanel, props));
}

export const name = PLUGIN_NAME;
export const inject = [SLOT_SERVICE_ID];
export function apply(ctx: ClientContext): void {
  registerClientUi(ctx, {
    panel: () => h(ProviderClientPanel),
    mainPanel: () => h(ProviderClientPage),
    icon: (owner) => h(SidebarIcon, { size: owner?.size ?? 16 }),
  });
}
export default { name, inject, apply };