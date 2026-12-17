import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveProviderBaseUrl } from '../src/host/providers.js';
import type { LlmDirectory, SettingsHost } from '../src/host/contracts.js';

function fixture(baseURL: unknown, fallback?: string) {
  const projections: unknown[] = [];
  const section = { baseURL };
  const llm: LlmDirectory = {
    listProviders: () => [{ id: 'chosen', name: 'Chosen' }],
    listModels: async () => [],
    listConfigurableProviders: () => [{ provider: 'chosen', settingsNs: 'adapter', settingsPath: ['channels', 'chosen'], defaultBaseURL: fallback }],
  };
  const settings: SettingsHost = {
    describe: options => { projections.push(options); return [{ ns: "adapter", revision: 1, value: { channels: { chosen: section } } }]; },
    configure: () => () => {}, replace: async () => {},
  };
  return { llm, settings, section, projections };
}

test('direct egress resolves only the selected provider from a redacted settings projection', () => {
  const f = fixture('https://chosen.invalid/proxy/v1?private=not-imported');
  assert.equal(resolveProviderBaseUrl(f.llm, f.settings, 'chosen'), 'https://chosen.invalid/proxy/v1');
  assert.deepEqual(f.projections, [{ redactSecrets: true }]);
  assert.equal(resolveProviderBaseUrl(f.llm, f.settings, 'other'), undefined);
});

test('direct endpoint follows configuration updates and declared adapter defaults', () => {
  const f = fixture(undefined, 'https://default.invalid/v1');
  assert.equal(resolveProviderBaseUrl(f.llm, f.settings, 'chosen'), 'https://default.invalid/v1');
  f.section.baseURL = 'http://127.0.0.1:12345/v2';
  assert.equal(resolveProviderBaseUrl(f.llm, f.settings, 'chosen'), 'http://127.0.0.1:12345/v2');
});

test('invalid or credential-bearing configured endpoints fail closed without a URL in errors', () => {
  for (const url of ['file:///tmp/data', 'https://user:diagnostic-dummy@chosen.invalid/v1', 'not a url']) {
    const f = fixture(url);
    assert.equal(resolveProviderBaseUrl(f.llm, f.settings, 'chosen'), undefined);
  }
});

test('official adapters are never imported as simulator endpoints', () => {
  const f = fixture('https://official.invalid');
  f.llm.listConfigurableProviders = () => [{ provider: 'chosen', settingsNs: 'llm-deepseek-account', defaultBaseURL: 'https://official.invalid' }];
  assert.equal(resolveProviderBaseUrl(f.llm, f.settings, 'chosen'), undefined);
  assert.deepEqual(f.projections, []);
});
