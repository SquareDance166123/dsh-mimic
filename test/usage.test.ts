import assert from 'node:assert/strict';
import test from 'node:test';
import { UsageCollector, extractUsage, readUsage, mergeUsage } from '../src/host/usage.js';
import type { UsageObservation, UsageSample } from '../src/host/usage.js';
import type { WireProtocol } from '../src/types.js';

const encoder = new TextEncoder();
const sample = (prompt: number, cached: number, written = 0, cacheReported = true): UsageSample => ({ prompt, cached, written, cacheReported });
function collect(value: unknown, protocol: WireProtocol = 'openai-responses'): UsageObservation {
  const collector = new UsageCollector(protocol, 'application/json');
  collector.push(encoder.encode(JSON.stringify(value))); return collector.finish();
}
function frame(type: string, value: Record<string, unknown> = {}, newline = '\n'): string {
  return 'event: ' + type + newline + 'data: ' + JSON.stringify({ type, ...value }) + newline + newline;
}
function stream(text: string, protocol: WireProtocol, chunk = 13): UsageObservation {
  const bytes = encoder.encode(text), collector = new UsageCollector(protocol, 'text/event-stream; charset=utf-8');
  for (let i = 0; i < bytes.length; i += chunk) collector.push(bytes.subarray(i, i + chunk));
  return collector.finish();
}

test('Responses and Chat use standard cache details and total input as denominator (75%)', () => {
  for (const [protocol, usage] of [
    ['openai-responses', { input_tokens: 1000, input_tokens_details: { cached_tokens: 750 } }],
    ['openai-chat-completions', { prompt_tokens: 1000, prompt_tokens_details: { cached_tokens: 750 } }],
  ] as const) {
    const result = collect({ usage }, protocol);
    assert.deepEqual(result, { sample: sample(1000, 750), state: 'complete', malformed: false, limitExceeded: false });
    assert.equal(result.sample!.cached / result.sample!.prompt, 0.75);
  }
});
test('Claude denominator includes uncached, read and written input (980/992)', () => {
  assert.deepEqual(collect({ usage: { input_tokens: 10, cache_read_input_tokens: 980, cache_creation_input_tokens: 2 } }, 'anthropic-messages').sample, sample(992, 980, 2));
});
test('Claude zero uncached input still reports all cached input', () => {
  assert.deepEqual(collect({ usage: { input_tokens: 0, cache_read_input_tokens: 980 } }, 'anthropic-messages').sample, sample(980, 980));
});
test('Claude pure cache writes keep the total while cache read remains unknown', () => {
  assert.deepEqual(collect({ usage: { input_tokens: 0, cache_creation_input_tokens: 980 } }, 'anthropic-messages').sample, sample(980, 0, 980, false));
});
test('unknown cache field differs from explicit zero and top-level fallback is supported', () => {
  assert.deepEqual(collect({ usage: { input_tokens: 10 } }).sample, sample(10, 0, 0, false));
  assert.deepEqual(collect({ usage: { input_tokens: 10, input_tokens_details: { cached_tokens: 0 } } }).sample, sample(10, 0));
  assert.deepEqual(collect({ usage: { input_tokens: 10, cached_tokens: 4 } }).sample, sample(10, 4));
  assert.deepEqual(collect({ usage: { input_tokens: 10, cached_tokens: 8, input_tokens_details: { cached_tokens: 0 } } }).sample, sample(10, 0));
});
test('only finite, nonnegative safe integer token fields enter samples', () => {
  for (const invalid of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, '10', null, true]) {
    assert.equal(collect({ usage: { input_tokens: invalid, cached_tokens: 0 } }).sample, undefined);
    assert.deepEqual(collect({ usage: { input_tokens: 10, cached_tokens: invalid } }).sample, sample(10, 0, 0, false));
  }
  assert.deepEqual(readUsage({ input_tokens: Infinity, cached_tokens: NaN }, 'openai-responses'), {});
  assert.equal(collect({ usage: { input_tokens: Number.MAX_SAFE_INTEGER, cache_read_input_tokens: 1 } }, 'anthropic-messages').sample, undefined);
});
test('Claude later partial snapshots overwrite counters and recalculate once', () => {
  const text = frame('message_start', { message: { usage: { input_tokens: 8, cache_read_input_tokens: 980, cache_creation_input_tokens: 2 } } })
    + frame('message_delta', { usage: { cache_read_input_tokens: 4, output_tokens: 9 } }) + frame('message_stop');
  assert.deepEqual(stream(text, 'anthropic-messages').sample, { ...sample(14, 4, 2), output: 9 });
  assert.equal(stream(text, 'anthropic-messages').state, 'complete');
  const empty = { input: 0, output: 0, cached: 0, cacheWrite: 0, reasoning: 0 };
  const first = mergeUsage(empty, readUsage({ input_tokens: 8, cache_read_input_tokens: 980, cache_creation_input_tokens: 2 }, 'anthropic-messages'));
  assert.equal(mergeUsage(first, readUsage({ cache_read_input_tokens: 4 }, 'anthropic-messages')).input, 14);
});
test('streaming snapshots replace rather than sum or take a maximum frame', () => {
  const text = frame('response.created', { response: { usage: { input_tokens: 100, input_tokens_details: { cached_tokens: 75 } } } })
    + frame('response.completed', { response: { usage: { input_tokens: 20, input_tokens_details: { cached_tokens: 4 } } } });
  assert.deepEqual(stream(text, 'openai-responses').sample, sample(20, 4));
});
test('JSON only reads root usage and never samples nested tool or content objects', () => {
  const fake = { input_tokens: 1000, input_tokens_details: { cached_tokens: 999 } };
  const value = { output: [{ arguments: { usage: fake }, content: [{ usage: fake }] }], message: { usage: fake }, 'response.usage': fake, metadata: { usage: fake } };
  assert.equal(collect(value).sample, undefined);
  assert.deepEqual(collect({ ...value, usage: { input_tokens: 10, cached_tokens: 2 } }).sample, sample(10, 2));
  assert.equal(collect({ output: [{ usage: { prompt_tokens: 99, cached_tokens: 98 } }] }, 'openai-chat-completions').sample, undefined);
});
test('SSE observes only each selected protocol usage paths', () => {
  const fake = { input_tokens: 999, prompt_tokens: 999, cached_tokens: 998 };
  const responses = frame('response.completed', { usage: fake, message: { usage: fake }, item: { usage: fake }, 'response.usage': fake });
  assert.equal(stream(responses, 'openai-responses').sample, undefined);
  const anthropic = frame('message_stop', { delta: { usage: { input_tokens: 999, cache_read_input_tokens: 998 } }, response: { usage: fake } });
  assert.equal(stream(anthropic, 'anthropic-messages').sample, undefined);
  const chat = 'data: ' + JSON.stringify({ choices: [{ delta: { tool_calls: [{ function: { arguments: JSON.stringify({ usage: fake }) } }], usage: fake } }], message: { usage: fake } }) + '\n\ndata: [DONE]\n\n';
  assert.equal(stream(chat, 'openai-chat-completions').sample, undefined);
});
test('split UTF-8, CRLF, multiline SSE data, comments and unterminated EOF frame', () => {
  const text = ':心跳\r\nevent: response.completed\r\ndata: {"type":"response.completed","response":{\r\ndata: "output":[{"text":"🧠你好"}],"usage":{"input_tokens":100,"input_tokens_details":{"cached_tokens":75}}}}';
  assert.deepEqual(stream(text, 'openai-responses', 1), { sample: sample(100, 75), state: 'complete', malformed: false, limitExceeded: false });
});
test('JSON large content is discarded incrementally and usage after 4 MiB is read', () => {
  const collector = new UsageCollector('openai-responses', 'application/json');
  collector.push(encoder.encode('{"output":[{"content":"'));
  const part = encoder.encode('x'.repeat(64 * 1024));
  for (let i = 0; i < 81; i++) collector.push(part);
  collector.push(encoder.encode('"}],"usage":{"input_tokens":1000,"input_tokens_details":{"cached_tokens":750}}}'));
  assert.deepEqual(collector.finish(), { sample: sample(1000, 750), state: 'complete', malformed: false, limitExceeded: false });
});
test('SSE total body above 4 MiB still observes its trailing usage event', () => {
  const collector = new UsageCollector('openai-responses', 'text/event-stream');
  const delta = encoder.encode(frame('response.output_text.delta', { delta: '🧠'.repeat(20000) }));
  for (let i = 0; i < 65; i++) collector.push(delta);
  collector.push(encoder.encode(frame('response.completed', { response: { usage: { input_tokens: 1000, input_tokens_details: { cached_tokens: 750 } } } })));
  assert.deepEqual(collector.finish(), { sample: sample(1000, 750), state: 'complete', malformed: false, limitExceeded: false });
});
test('JSON usage object limit is reported and does not invent a zero sample', () => {
  const result = collect({ usage: { input_tokens: 100, padding: 'x'.repeat(70 * 1024), cached_tokens: 75 } });
  assert.equal(result.limitExceeded, true); assert.equal(result.sample, undefined); assert.equal(result.malformed, false);
});
test('SSE event limit is reported and framing resumes for a later usage event', () => {
  const text = frame('response.output_text.delta', { delta: 'x'.repeat(1024 * 1024) })
    + frame('response.completed', { response: { usage: { input_tokens: 100, cached_tokens: 75 } } });
  const result = stream(text, 'openai-responses', 8191);
  assert.equal(result.limitExceeded, true); assert.equal(result.malformed, false); assert.deepEqual(result.sample, sample(100, 75));
});
test('excessive nesting is bounded and reported', () => {
  const collector = new UsageCollector('openai-responses', 'application/json');
  collector.push(encoder.encode('{"output":' + '['.repeat(140) + '0' + ']'.repeat(140) + '}'));
  assert.equal(collector.finish().limitExceeded, true);
});
test('valid JSON keys with escapes resolve while dotted key impostors do not', () => {
  const collector = new UsageCollector('openai-responses', 'application/json');
  collector.push(encoder.encode('{"us\\u0061ge":{"input_tokens":8,"cached_tokens":4}}'));
  assert.deepEqual(collector.finish().sample, sample(8, 4));
  assert.equal(stream(frame('response.completed', { 'response.usage': { input_tokens: 8, cached_tokens: 4 } }), 'openai-responses').sample, undefined);
});
test('duplicate envelope properties follow JSON last-property-wins semantics', () => {
  const json = new UsageCollector('openai-responses', 'application/json');
  json.push(encoder.encode('{"usage":{"input_tokens":100,"cached_tokens":75},"usage":null}'));
  assert.equal(json.finish().sample, undefined);
  const text = 'event: response.completed\ndata: {"response":{"usage":{"input_tokens":100,"cached_tokens":75}},"response":{}}\n\n';
  assert.equal(stream(text, 'openai-responses').sample, undefined);
  assert.equal(collect({ error: 'x'.repeat(1000) }).state, 'failed');
});
test('malformed JSON is signalled without retaining a sample from an invalid envelope', () => {
  for (const text of ['{"usage":{"input_tokens":10}} trailing', '{"usage":{"input_tokens":10},}', '{"usage":{"input_tokens":10}', '{"x":"bad\\q"}', '{"x":01}', '{"x":[1,]}', '']) {
    const collector = new UsageCollector('openai-responses', 'application/json'); collector.push(encoder.encode(text));
    const result = collector.finish(); assert.equal(result.malformed, true, text); assert.equal(result.sample, undefined, text);
  }
});
test('malformed event does not prevent later valid SSE sampling', () => {
  const result = stream('data: {oops}\n\n' + frame('response.completed', { response: { usage: { input_tokens: 10, cached_tokens: 5 } } }), 'openai-responses');
  assert.equal(result.malformed, true); assert.deepEqual(result.sample, sample(10, 5));
});
test('bad UTF-8 is reported as malformed', () => {
  const collector = new UsageCollector('openai-responses', 'application/json'); collector.push(Uint8Array.of(0xff));
  assert.equal(collector.finish().malformed, true);
});
test('failed/cancelled/incomplete business states stay distinct and can keep valid usage', () => {
  for (const state of ['failed', 'cancelled', 'incomplete'] as const) {
    assert.equal(collect({ status: state, usage: { input_tokens: 10, cached_tokens: 5 } }).state, state);
    const result = stream(frame('response.' + state, { response: { status: state, usage: { input_tokens: 10, cached_tokens: 5 } } }), 'openai-responses');
    assert.equal(result.state, state); assert.deepEqual(result.sample, sample(10, 5));
  }
  assert.equal(collect({ error: { message: 'upstream error' } }).state, 'failed');
  assert.equal(stream(frame('error', { error: { message: 'upstream error' } }), 'anthropic-messages').state, 'failed');
  assert.equal(stream('data: {"error":{"message":"upstream error"}}\n\ndata: [DONE]\n\n', 'openai-chat-completions').state, 'failed');
});
test('SSE missing protocol terminal marker remains incomplete even with usage', () => {
  assert.equal(stream(frame('response.created', { response: { usage: { input_tokens: 10, cached_tokens: 5 } } }), 'openai-responses').state, 'incomplete');
  assert.equal(stream(frame('message_delta', { usage: { input_tokens: 10, cache_read_input_tokens: 5 } }), 'anthropic-messages').state, 'incomplete');
  const chat = 'data: {"choices":[{"finish_reason":"stop"}],"usage":{"prompt_tokens":10,"cached_tokens":5}}\n\n';
  assert.equal(stream(chat, 'openai-chat-completions').state, 'incomplete');
  assert.equal(stream(chat + 'data: [DONE]\n\n', 'openai-chat-completions').state, 'complete');
});
test('finish is idempotent and returned observations do not expose mutable internal samples', () => {
  const collector = new UsageCollector('openai-responses', 'application/json'); collector.push(encoder.encode('{"usage":{"input_tokens":10,"cached_tokens":5}}'));
  const first = collector.finish(); first.sample!.cached = 99; collector.push(encoder.encode('garbage'));
  assert.deepEqual(collector.finish().sample, sample(10, 5));
});
test('legacy extractUsage detects protocol from actual usage and supports explicit protocol', () => {
  assert.deepEqual(extractUsage('{"usage":{"prompt_tokens":100,"prompt_tokens_details":{"cached_tokens":75}}}'), sample(100, 75));
  assert.deepEqual(extractUsage('{"usage":{"input_tokens":10,"cache_read_input_tokens":980,"cache_creation_input_tokens":2}}'), sample(992, 980, 2));
  assert.deepEqual(extractUsage(frame('response.completed', { response: { usage: { input_tokens: 100, cached_tokens: 75 } } }), 'openai-responses'), sample(100, 75));
  assert.equal(extractUsage('{"arguments":{"usage":{"prompt_tokens":100,"cached_tokens":75}}}'), undefined);
});
test('output tokens are sampled for every protocol from JSON replies and invalid counts are dropped', () => {
  for (const [protocol, usage] of [
    ['openai-responses', { input_tokens: 100, input_tokens_details: { cached_tokens: 75 }, output_tokens: 30 }],
    ['openai-chat-completions', { prompt_tokens: 100, prompt_tokens_details: { cached_tokens: 75 }, completion_tokens: 30 }],
    ['anthropic-messages', { input_tokens: 25, cache_read_input_tokens: 75, output_tokens: 30 }],
  ] as const) assert.deepEqual(collect({ usage }, protocol).sample, { ...sample(100, 75), output: 30 }, protocol);
  assert.deepEqual(collect({ usage: { input_tokens: 10, cached_tokens: 0, output_tokens: 0 } }).sample, { ...sample(10, 0), output: 0 });
  for (const invalid of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, '10', null, true]) {
    assert.deepEqual(collect({ usage: { input_tokens: 10, cached_tokens: 0, output_tokens: invalid } }).sample, sample(10, 0));
  }
});
test('streamed output tokens use the final snapshot for every protocol', () => {
  const responses = frame('response.created', { response: { usage: { input_tokens: 100, input_tokens_details: { cached_tokens: 75 }, output_tokens: 0 } } })
    + frame('response.output_text.delta', { delta: '你好' })
    + frame('response.completed', { response: { usage: { input_tokens: 100, input_tokens_details: { cached_tokens: 75 }, output_tokens: 42 } } });
  assert.deepEqual(stream(responses, 'openai-responses').sample, { ...sample(100, 75), output: 42 });
  const chat = 'data: ' + JSON.stringify({ choices: [{ delta: { content: 'hi' } }] }) + '\n\n'
    + 'data: ' + JSON.stringify({ choices: [], usage: { prompt_tokens: 100, prompt_tokens_details: { cached_tokens: 75 }, completion_tokens: 42 } }) + '\n\ndata: [DONE]\n\n';
  assert.deepEqual(stream(chat, 'openai-chat-completions').sample, { ...sample(100, 75), output: 42 });
  // message_start carries a provisional output count; the cumulative message_delta value replaces it rather than adding to it.
  const claude = frame('message_start', { message: { usage: { input_tokens: 8, cache_read_input_tokens: 980, cache_creation_input_tokens: 2, output_tokens: 1 } } })
    + frame('content_block_delta', { delta: { text: '字节' } }) + frame('message_delta', { usage: { output_tokens: 57 } }) + frame('message_stop');
  assert.deepEqual(stream(claude, 'anthropic-messages', 5).sample, { ...sample(990, 980, 2), output: 57 });
  const early = frame('message_start', { message: { usage: { input_tokens: 8, cache_read_input_tokens: 0, output_tokens: 1 } } }) + frame('message_stop');
  assert.deepEqual(stream(early, 'anthropic-messages').sample, { ...sample(8, 0), output: 1 });
});
test('legacy extractUsage keeps its detection and also carries output tokens', () => {
  assert.deepEqual(extractUsage('{"usage":{"prompt_tokens":100,"prompt_tokens_details":{"cached_tokens":75},"completion_tokens":7}}'), { ...sample(100, 75), output: 7 });
  assert.deepEqual(extractUsage(frame('message_start', { message: { usage: { input_tokens: 12, cache_read_input_tokens: 980 } } }) + frame('message_delta', { usage: { output_tokens: 5 } })), { ...sample(992, 980), output: 5 });
});

test('Gemini usage counts candidates plus thoughts as output and cached content as read', () => {
  const meta = { promptTokenCount: 1000, cachedContentTokenCount: 750, candidatesTokenCount: 200, thoughtsTokenCount: 50, totalTokenCount: 1250 };
  assert.deepEqual(collect({ usageMetadata: meta }, 'gemini-generate-content'), { sample: { ...sample(1000, 750), output: 250 }, state: 'complete', malformed: false, limitExceeded: false });
  assert.deepEqual(readUsage(meta, 'gemini-generate-content'), { input: 1000, cached: 750, output: 250, reasoning: 50 });
});
test('Gemini SSE ends complete at EOF without a terminal frame', () => {
  const data = { response: { candidates: [{ content: { parts: [{ text: 'hi' }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 4 } } };
  const obs = stream('data: ' + JSON.stringify(data) + '\n\n', 'gemini-generate-content');
  assert.equal(obs.state, 'complete');
  assert.deepEqual(obs.sample, { ...sample(10, 0, 0, false), output: 4 });
});
test('Gemini unsafe token counts stay absent', () => {
  assert.deepEqual(readUsage({ promptTokenCount: 1.5, candidatesTokenCount: -1, thoughtsTokenCount: 2 }, 'gemini-generate-content'), { output: 2, reasoning: 2 });
});

function observeDiagnostics(text: string, protocol: WireProtocol = 'openai-responses', contentType?: string, chunk = 7) {
  const collector = new UsageCollector(protocol, contentType), bytes = encoder.encode(text);
  for (let i = 0; i < bytes.length; i += chunk) collector.push(bytes.subarray(i, i + chunk));
  const observation = collector.finish();
  return { collector, observation, diagnostic: collector.diagnostics() };
}

test('diagnostics distinguish actual Responses incomplete reasons with zero or absent usage', () => {
  for (const reason of ['max_output_tokens', 'content_filter'] as const) {
    const { observation, diagnostic } = observeDiagnostics(JSON.stringify({
      status: 'incomplete', incomplete_details: { reason }, max_output_tokens: 4096,
      usage: { input_tokens: 0, output_tokens: 0, input_tokens_details: { cached_tokens: 0 } },
    }), 'openai-responses', 'application/json', 1);
    assert.deepEqual(observation, { sample: { ...sample(0, 0), output: 0 }, state: 'incomplete', malformed: false, limitExceeded: false });
    assert.deepEqual(diagnostic, { format: 'json', state: 'incomplete', terminal: true, malformed: false, limitExceeded: false, events: 0, status: 'incomplete', incompleteReason: reason });
    const missing = observeDiagnostics(JSON.stringify({ status: 'incomplete', incomplete_details: { reason } }));
    assert.deepEqual(missing.observation, { state: 'incomplete', malformed: false, limitExceeded: false });
    assert.equal(missing.diagnostic.incompleteReason, reason);
  }
});
test('nested Responses SSE diagnostics survive every UTF-8 byte split and EOF framing', () => {
  for (const reason of ['max_output_tokens', 'content_filter'] as const) {
    const text = frame('response.created', { response: { status: 'queued' } }, '\r\n')
      + frame('response.incomplete', { response: { status: 'incomplete', incomplete_details: { reason }, output: [{ text: '🧠你好秘密' }] } }, '\r\n').trimEnd();
    const { observation, diagnostic } = observeDiagnostics(text, 'openai-responses', 'text/event-stream', 1);
    assert.deepEqual(observation, { state: 'incomplete', malformed: false, limitExceeded: false });
    assert.deepEqual(diagnostic, { format: 'sse', state: 'incomplete', terminal: true, malformed: false, limitExceeded: false, events: 2, firstEvent: 'response.created', lastEvent: 'response.incomplete', status: 'incomplete', incompleteReason: reason });
    assert.doesNotMatch(JSON.stringify(diagnostic), /秘密|你好|🧠/u);
  }
});
test('completed diagnostics do not infer token exhaustion from request-like budget fields', () => {
  const { observation, diagnostic } = observeDiagnostics(JSON.stringify({ status: 'completed', max_output_tokens: 8192, output: [{ text: 'private-output' }], usage: { input_tokens: 4, output_tokens: 0 } }), 'openai-responses', undefined, 1);
  assert.deepEqual(observation, { sample: { ...sample(4, 0, 0, false), output: 0 }, state: 'complete', malformed: false, limitExceeded: false });
  assert.deepEqual(diagnostic, { format: 'json', state: 'complete', terminal: true, malformed: false, limitExceeded: false, events: 0, status: 'completed' });
  assert.doesNotMatch(JSON.stringify(diagnostic), /private-output|max_output_tokens/);
});
test('unknown event names, status and reasons emit only other, never secret-like strings', () => {
  const secret = 'sk-' + 'fake-private-test-marker', text = frame(secret, {
    response: { status: secret, incomplete_details: { reason: secret }, id: secret, output: [{ text: secret }] },
    headers: { authorization: secret }, request: { prompt: secret }, id: secret,
  });
  const { observation, diagnostic } = observeDiagnostics(text, 'openai-responses', 'text/event-stream', 1);
  assert.deepEqual(observation, { state: 'incomplete', malformed: false, limitExceeded: false });
  assert.deepEqual(diagnostic, { format: 'sse', state: 'incomplete', terminal: false, malformed: false, limitExceeded: false, events: 1, firstEvent: 'other', lastEvent: 'other', status: 'other', incompleteReason: 'other' });
  assert.doesNotMatch(JSON.stringify(diagnostic), /sk-|secret|authorization|prompt|output|headers|request|id/);
  assert.equal(JSON.stringify(diagnostic).includes(secret), false);
  const long = observeDiagnostics(JSON.stringify({ status: secret.repeat(100), incomplete_details: { reason: secret.repeat(100) } }));
  assert.equal(long.diagnostic.status, 'other'); assert.equal(long.diagnostic.incompleteReason, 'other');
  assert.doesNotMatch(JSON.stringify(long.diagnostic), /sk-|secret/);
});
test('diagnostic enum mapping is exact for statuses and non-string or unknown reasons', () => {
  for (const status of ['queued', 'in_progress', 'completed', 'incomplete', 'failed', 'cancelled'] as const) {
    assert.equal(observeDiagnostics(JSON.stringify({ status })).diagnostic.status, status);
  }
  for (const value of [null, false, 17, {}, [], 'max_output_tokens ', 'CONTENT_FILTER', 'private-secret']) {
    const { diagnostic } = observeDiagnostics(JSON.stringify({ status: value, incomplete_details: { reason: value } }));
    assert.equal(diagnostic.status, 'other'); assert.equal(diagnostic.incompleteReason, 'other');
    assert.doesNotMatch(JSON.stringify(diagnostic), /private-secret|CONTENT_FILTER|max_output_tokens /);
  }
});
test('event diagnostics use an exact protocol allowlist and fall back only to root type', () => {
  const known = observeDiagnostics('data: ' + JSON.stringify({ type: 'response.in_progress' }) + '\n\n', 'openai-responses', 'text/event-stream');
  assert.equal(known.diagnostic.firstEvent, 'response.in_progress');
  for (const type of ['response.completed.private-secret', 'Response.Completed', 'response.completed ', 'message_stop']) {
    assert.equal(observeDiagnostics(frame(type), 'openai-responses', 'text/event-stream').diagnostic.firstEvent, 'other');
  }
  const wrongProtocol = observeDiagnostics(frame('response.output_text.delta'), 'anthropic-messages', 'text/event-stream');
  assert.equal(wrongProtocol.diagnostic.firstEvent, 'other');
  const nestedType = observeDiagnostics('data: ' + JSON.stringify({ response: { type: 'response.completed' } }) + '\n\n', 'openai-responses', 'text/event-stream');
  assert.equal(nestedType.diagnostic.firstEvent, 'other');
  const header = observeDiagnostics('event: private-secret\ndata: {"type":"response.completed"}\n\n', 'openai-responses', 'text/event-stream');
  assert.equal(header.diagnostic.firstEvent, 'other'); assert.equal(header.observation.state, 'complete');
});
test('SSE DONE is diagnostic done while the legacy Chat finish shape stays unchanged', () => {
  const text = 'data: {"choices":[{"delta":{"content":"private-output"}}]}\n\ndata: [DONE]\n\n';
  const { observation, diagnostic } = observeDiagnostics(text, 'openai-chat-completions', undefined, 1);
  assert.deepEqual(observation, { state: 'complete', malformed: false, limitExceeded: false });
  assert.deepEqual(diagnostic, { format: 'sse', state: 'complete', terminal: true, malformed: false, limitExceeded: false, events: 2, firstEvent: 'other', lastEvent: 'done' });
});
test('diagnostics preserve terminal-free EOF semantics including Gemini completion', () => {
  const response = observeDiagnostics(frame('response.created', { response: { status: 'in_progress' } }), 'openai-responses', 'text/event-stream');
  assert.deepEqual(response.diagnostic, { format: 'sse', state: 'incomplete', terminal: false, malformed: false, limitExceeded: false, events: 1, firstEvent: 'response.created', lastEvent: 'response.created', status: 'in_progress' });
  const gemini = observeDiagnostics('data: {"response":{"usageMetadata":{"promptTokenCount":0}}}\n\n', 'gemini-generate-content', 'text/event-stream');
  assert.deepEqual(gemini.observation, { sample: sample(0, 0, 0, false), state: 'complete', malformed: false, limitExceeded: false });
  assert.equal(gemini.diagnostic.state, 'complete'); assert.equal(gemini.diagnostic.terminal, false);
});
test('diagnostics are passive cloned snapshots and never add fields to finish output', () => {
  const collector = new UsageCollector('openai-responses');
  assert.deepEqual(collector.diagnostics(), { format: 'unknown', state: 'incomplete', terminal: false, malformed: false, limitExceeded: false, events: 0 });
  collector.push(encoder.encode('{"status":"completed"}'));
  assert.equal(collector.diagnostics().state, 'incomplete'); assert.equal(collector.diagnostics().terminal, false);
  const expected = { state: 'complete', malformed: false, limitExceeded: false };
  assert.deepEqual(collector.finish(), expected);
  const before = collector.diagnostics(), copy = collector.diagnostics();
  assert.notEqual(copy, before); copy.events = 99; copy.status = 'failed'; copy.firstEvent = 'private-secret';
  collector.push(encoder.encode('bad trailing bytes'));
  assert.deepEqual(collector.diagnostics(), before); assert.deepEqual(collector.finish(), expected);
});
test('diagnostics after finish include pending UTF-8 decoder failures and malformed empty bodies', () => {
  const collector = new UsageCollector('openai-responses', 'application/json');
  collector.push(encoder.encode('{"status":"completed"}')); collector.push(Uint8Array.of(0xe4));
  assert.equal(collector.diagnostics().malformed, false);
  const observation = collector.finish(); assert.equal(observation.malformed, true);
  assert.deepEqual(collector.diagnostics(), { format: 'json', state: observation.state, terminal: true, malformed: true, limitExceeded: false, events: 0, status: 'completed' });
  const empty = observeDiagnostics('');
  assert.deepEqual(empty.observation, { state: 'incomplete', malformed: true, limitExceeded: false });
  assert.equal(empty.diagnostic.format, 'unknown'); assert.equal(empty.diagnostic.malformed, true);
});
test('diagnostics count bounded malformed and limited SSE frames without retaining their content', () => {
  const text = 'event: private-secret\ndata: {oops}\n\n'
    + frame('response.output_text.delta', { delta: 'x'.repeat(1024 * 1024) })
    + frame('response.completed', { response: { status: 'completed' } });
  const { observation, diagnostic } = observeDiagnostics(text, 'openai-responses', 'text/event-stream', 8191);
  assert.deepEqual(observation, { state: 'complete', malformed: true, limitExceeded: true });
  assert.deepEqual(diagnostic, { format: 'sse', state: 'complete', terminal: true, malformed: true, limitExceeded: true, events: 3, firstEvent: 'other', lastEvent: 'response.completed', status: 'completed' });
  assert.doesNotMatch(JSON.stringify(diagnostic), /private-secret|oops|xxx/);
  const collector = new UsageCollector('openai-responses', 'text/event-stream');
  const bounded = collector as unknown as { eventCount: number }; bounded.eventCount = Number.MAX_SAFE_INTEGER;
  collector.push(encoder.encode(frame('response.created'))); collector.finish();
  assert.equal(collector.diagnostics().events, Number.MAX_SAFE_INTEGER);
});
test('diagnostic metadata uses selected envelope paths and duplicate-property replacement', () => {
  const ignored = observeDiagnostics(JSON.stringify({ 'response.status': 'private-secret', 'incomplete_details.reason': 'private-secret', output: [{ status: 'failed', incomplete_details: { reason: 'max_output_tokens' } }] }));
  assert.equal(ignored.diagnostic.status, undefined); assert.equal(ignored.diagnostic.incompleteReason, undefined);
  const replaced = observeDiagnostics('{"status":"completed","incomplete_details":{"reason":"max_output_tokens"},"incomplete_details":{}}');
  assert.equal(replaced.diagnostic.status, 'completed'); assert.equal(replaced.diagnostic.incompleteReason, undefined);
});
