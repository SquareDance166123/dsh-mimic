import assert from 'node:assert/strict';
import test from 'node:test';
import type { Json, JsonObject, ProfileOverrides, TransformContext, WireProtocol, WireRequest } from '../src/types.js';
import { CODEX_UPSTREAM_INSTRUCTIONS } from '../src/core/codex-prompt.js';
import { CODEX_TUI_179_PREFIX } from '../src/core/codex-tui-prefix.js';
import { listProfiles, resolveProfile } from '../src/core/profiles.js';
import { assertCanonicalExtraHeaders, validateProfileOverrides } from '../src/core/overrides.js';
import { ProtocolConversionError, transformRequest } from '../src/core/transform.js';

const SESSION = '01a2818e-058a-7d32-a98f-b1f4e00b9e2a';
const TURN = '01a2818e-058a-7d32-a98f-b1f4e00b9e2b';
const INSTALLATION = 'aaaabbba-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROFILE = 'codex-tui/0.178.0';
function context(protocol: WireProtocol = 'openai-responses', overrides?: ProfileOverrides): TransformContext {
  return {identity:{providerId:'fixture',modelId:'gpt-6.1-sol',sessionId:SESSION,requestId:TURN,url:'https://relay.example/v1/responses',protocol,reasoningEffort:'high'},
    rule:{client:'codex',profile:PROFILE,overrides},deviceId:INSTALLATION,accountId:'not-consumed'};
}
function wire(body: JsonObject, protocol: WireProtocol = 'openai-responses', headers: Record<string,string> = {}): WireRequest {
  const endpoint = protocol === 'anthropic-messages' ? 'messages' : protocol === 'openai-chat-completions' ? 'chat/completions' : 'responses';
  return {url:'https://relay.example/prefix/v1/' + endpoint + '?keep=1',method:'POST',headers:new Headers({authorization:'Bearer fixture-secret','x-business':'kept',...headers}),body};
}
function body(): JsonObject { return {model:'gpt-6.1-sol',input:[{role:'user',content:'Only OK'}],reasoning:{effort:'max'},max_output_tokens:128000}; }
function object(value: Json | undefined): JsonObject { assert.ok(value !== null && typeof value === 'object' && !Array.isArray(value)); return value as JsonObject; }
function rows(value: Json | undefined): JsonObject[] { assert.ok(Array.isArray(value)); return value.map(object); }
function text(message: JsonObject): string { return typeof message.content === 'string' ? message.content : rows(message.content).map(part => String(part.text ?? '')).join(''); }
function entries(headers: Headers): [string,string][] { return [...headers.entries()]; }
function errorCode(code: string): (error: unknown) => boolean { return error => error instanceof ProtocolConversionError && error.code === code; }

test('Codex TUI is opt-in and retains the four historical profile positions and default', () => {
  const profiles = listProfiles();
  assert.deepEqual(profiles.slice(0,4).map(profile => profile.id), ['claude-code/2.1.63-source','claude-code/2.1.63','codex-cli/0.107.0','antigravity/cli/1.5.17']);
  assert.equal(profiles[4].id, PROFILE);
  assert.equal(resolveProfile({client:'codex'}).id, 'codex-cli/0.107.0');
  const profile = resolveProfile({client:'codex',profile:PROFILE}); assert.ok(profile.client === 'codex');
  assert.equal(profile.version, '0.178.0'); assert.equal(profile.instructions, ''); assert.equal(profile.wirePolicy, 'tui-0.178');
  assert.equal(profile.evidence.captureVerified, false); assert.deepEqual(profile.evidence.capturedEvidence, {scope:'application-layer-loopback',transportVerified:false});
  assert.match(profile.label, /TLS unverified/); assert.match(profile.evidence.description, /not a full client capture-equivalence claim/);
});

test('Codex TUI emits the observed static controls and preserves credentials, route and method', () => {
  const input = wire(body(), 'openai-responses', {'session_id':'stale','session-id':'stale','thread-id':'stale','accept-encoding':'br','x-openai-internal-codex-responses-lite':'false'});
  const result = transformRequest(input,context());
  assert.equal(result.profile, PROFILE); assert.equal(result.url,input.url); assert.equal(result.method,input.method);
  assert.equal(result.headers.get('authorization'),'Bearer fixture-secret'); assert.equal(result.headers.get('x-business'),'kept');
  assert.equal(result.headers.get('originator'),'codex-tui');
  assert.equal(result.headers.get('user-agent'),'codex-tui/0.178.0 (Windows 10.0.28000; x86_64) unknown (codex-tui; 0.178.0)');
  assert.equal(result.headers.get('content-type'),'application/json'); assert.equal(result.headers.get('accept'),'text/event-stream');
  assert.equal(result.headers.get('accept-encoding'),'zstd,gzip'); assert.equal(result.headers.get('session_id'),null);
  assert.equal(result.headers.get('x-codex-exclude-stream-fields'),'delta.sequence_number,reasoning.added.encrypted_content');
  assert.equal(result.headers.get('x-codex-exclude'),'tools,usage.attribution'); assert.equal(result.headers.get('x-codex-beta-features'),'remote_compaction_v2');
  assert.equal(result.headers.get('x-openai-internal-codex-responses-lite'),'true');
});

test('Codex TUI header/body dynamic identity is one consistent session and turn tuple', () => {
  const result = transformRequest(wire(body()),context()), metadata = object(result.body.client_metadata);
  const serialized = result.headers.get('x-codex-turn-metadata'); assert.ok(serialized); const turn = JSON.parse(serialized) as Record<string,unknown>;
  for (const name of ['session-id','thread-id','x-client-request-id']) assert.equal(result.headers.get(name),SESSION);
  assert.equal(result.body.prompt_cache_key,SESSION); assert.equal(result.headers.get('x-codex-window-id'),SESSION + ':0');
  assert.equal(metadata['x-codex-turn-metadata'],serialized); assert.equal(metadata['x-codex-installation-id'],INSTALLATION);
  assert.equal(metadata.session_id,SESSION); assert.equal(metadata.thread_id,SESSION); assert.equal(metadata.turn_id,TURN); assert.equal(metadata.root_turn_id,TURN);
  assert.equal(metadata['x-codex-window-id'],SESSION + ':0');
  assert.deepEqual({...turn,context_window_id:'variable'}, {installation_id:INSTALLATION,session_id:SESSION,thread_id:SESSION,agent_name:'/root',turn_id:TURN,window_id:SESSION + ':0',window_number:0,context_window_id:'variable',request_kind:'turn',history_initialization:'new',root_turn_id:TURN,thread_source:'user',turn_trigger:'user',analytics_enabled:false,model:'gpt-6.1-sol',reasoning_effort:'max'});
  assert.match(String(turn.context_window_id),UUID); assert.notEqual(turn.context_window_id,SESSION);
  for (const name of ['sandbox','sandbox_mode','auto_review_enabled','node_repl_auto_review_required','node_repl_disabled','turn_started_at_unix_ms']) assert.equal(turn[name],undefined);
});

test('Codex TUI retains source instructions and base instructions as developer messages without the old prompt', () => {
  const input = body(); input.instructions = 'business instructions'; input.base_instructions = 'legacy business instructions';
  input.metadata = {source:'business',session_id:'business-session',cwd:'business-cwd',nested:{kept:true}};
  input.client_metadata = {custom_business:'kept',session_id:'stale',turn_id:'stale'};
  const before = JSON.stringify(input), result = transformRequest(wire(input),context());
  assert.equal(JSON.stringify(input),before); assert.equal(result.body.instructions,undefined); assert.equal(result.body.base_instructions,undefined);
  assert.deepEqual(rows(result.body.input).map(text),['business instructions','legacy business instructions','Only OK']);
  assert.deepEqual(result.body.metadata,input.metadata); assert.equal(object(result.body.client_metadata).custom_business,'kept');
  assert.equal(object(result.body.client_metadata).session_id,SESSION); assert.ok(!JSON.stringify(result.body).includes(CODEX_UPSTREAM_INSTRUCTIONS));
});

test('Codex TUI defaults are fill-only and no old metadata or instructions are manufactured', () => {
  const result = transformRequest(wire({model:'model',input:'OK'}),context());
  assert.equal(result.body.store,false); assert.equal(result.body.stream,true); assert.equal(result.body.tool_choice,'auto'); assert.equal(result.body.parallel_tool_calls,true);
  assert.deepEqual(result.body.include,['reasoning.encrypted_content']); assert.equal(result.body.metadata,undefined); assert.equal(result.body.instructions,undefined);
  assert.equal(result.body.tools,undefined); assert.equal(result.body.reasoning,undefined); assert.equal(result.body.max_output_tokens,undefined);
});

test('Codex TUI never replaces explicit generation options, effort, output budgets or business metadata', () => {
  const input = body(); Object.assign(input,{stream:false,store:true,include:[],parallel_tool_calls:false,tool_choice:'none',reasoning:{effort:'max',summary:'concise',context:'all_turns'},text:{verbosity:'low'},stream_options:{reasoning_summary_delivery:'sequential_cutoff'}});
  const result = transformRequest(wire(input),context());
  for (const key of ['stream','store','include','parallel_tool_calls','tool_choice','reasoning','max_output_tokens','text','stream_options']) assert.deepEqual(result.body[key],input[key],key);
  const explicitNulls = transformRequest(wire({model:'model',input:[],stream:null,store:null,include:null,parallel_tool_calls:null,tool_choice:null}),context());
  for (const key of ['stream','store','include','parallel_tool_calls','tool_choice']) assert.equal(explicitNulls.body[key],null,key);
});

test('Codex TUI preserves native tools, call names, opaque items and existing message IDs', () => {
  const input = body(); input.tools = [{type:'function',name:'host_tool',description:'host semantics',parameters:{type:'object',properties:{value:{type:'string'}}},strict:false},{type:'web_search',external_web_access:false}];
  const opaque: Json[] = [{type:'additional_tools',role:'developer',tools:[{type:'function',name:'existing'}]},{type:'function_call',call_id:'call1',name:'host_tool',arguments:'{}'},{type:'function_call_output',call_id:'call1',output:'OK'},{type:'reasoning',id:'rs_original',encrypted_content:'opaque'},{type:'item_reference',id:'ref1'},'opaque-string',42,{type:'unknown',role:'user',content:'opaque'}];
  input.input = [{type:'message',id:'msg_existing',role:'user',content:[{type:'input_text',text:'OK'}],custom:'kept'},...opaque];
  const result = transformRequest(wire(input),context()); assert.deepEqual(result.body.tools,input.tools); assert.deepEqual(result.toolNames,{});
  const output = result.body.input as Json[]; assert.deepEqual(output[0],(input.input as Json[])[0]); assert.deepEqual(output.slice(1),opaque);
});

test('Codex TUI fills message type/IDs only on messages and preserves content and extension fields', () => {
  const messages: Json[] = [{role:'developer',content:[{type:'input_text',text:'policy'}],custom:true},{role:'user',content:'OK'},{type:'message',role:'assistant',content:[{type:'output_text',text:'prior'}]},{role:'user',custom:'no-content'},{type:'function_call',role:'user',content:'not-a-message'}];
  const input: JsonObject = {model:'model',input:messages};
  const result = transformRequest(wire(input),context()), output = rows(result.body.input);
  for (const message of output.slice(0,3)) { assert.equal(message.type,'message'); assert.match(String(message.id),/^msg_[0-9a-f-]{36}$/i); }
  assert.equal(output[0].custom,true); assert.deepEqual(output[0].content,object(messages[0]).content); assert.equal(output[1].content,'OK');
  assert.deepEqual(output[3],messages[3]); assert.deepEqual(output[4],messages[4]);
});

test('Codex TUI generated message identity is stable across turns and history append', () => {
  const source = body(), first = transformRequest(wire(source),context()), nextContext = context(); nextContext.identity.requestId = 'next-host-turn';
  const nextBody = body(); (nextBody.input as Json[]).push({role:'user',content:'next'});
  const next = transformRequest(wire(nextBody),nextContext); assert.equal(rows(first.body.input)[0].id,rows(next.body.input)[0].id);
  assert.equal(first.body.prompt_cache_key,next.body.prompt_cache_key); assert.notEqual(object(first.body.client_metadata).turn_id,object(next.body.client_metadata).turn_id);
});

test('Codex TUI source message IDs survive added or removed instruction prefixes', () => {
  const ctx = context(), originalUser = {role:'user',content:'Only OK'};
  const first = transformRequest(wire({model:'model',instructions:'policy',input:[originalUser]}),ctx);
  const second = transformRequest(wire({model:'model',instructions:'policy',base_instructions:'legacy',input:[originalUser,{role:'user',content:'next'}]}),ctx);
  const noPrefix = transformRequest(wire({model:'model',input:[originalUser]}),ctx);
  assert.equal(rows(first.body.input)[1].id,rows(second.body.input)[2].id);
  assert.equal(rows(first.body.input)[1].id,rows(noPrefix.body.input)[0].id);
});

test('Codex TUI transformation is repeatable for original, transformed and serialized replay inputs', () => {
  const source = wire({...body(),instructions:'policy'}), ctx = context(undefined,{instructions:'custom TUI instructions'});
  const first = transformRequest(source,ctx), second = transformRequest(source,ctx), repeated = transformRequest(first,ctx);
  const serialized = transformRequest({...first,headers:new Headers(first.headers),body:JSON.parse(JSON.stringify(first.body)) as JsonObject},ctx);
  for (const result of [second,repeated,serialized]) { assert.deepEqual(result.body,first.body); assert.deepEqual(entries(result.headers),entries(first.headers)); }
  assert.equal(rows(first.body.input).filter(message => text(message) === 'custom TUI instructions').length,1);
});

test('Codex TUI host IDs map deterministically to UUIDs without a clock or false UUIDv7 claim', () => {
  const ctx = context(); ctx.identity.sessionId = 'host-session'; ctx.identity.requestId = 'host-request'; ctx.deviceId = 'host-device';
  const first = transformRequest(wire(body()),ctx), second = transformRequest(wire(body()),ctx);
  assert.deepEqual(first.body,second.body); assert.deepEqual(entries(first.headers),entries(second.headers));
  const metadata = object(first.body.client_metadata); assert.match(String(metadata.session_id),UUID); assert.match(String(metadata.turn_id),UUID); assert.match(String(metadata['x-codex-installation-id']),UUID);
  assert.equal(String(metadata.session_id).split('-')[2][0],'5');
});

test('Codex TUI only includes a turn timestamp supplied by the host and rejects invalid clocks', () => {
  const ctx = context(); ctx.identity.turnStartedAtUnixMs = 1797427460688;
  const result = transformRequest(wire(body()),ctx), metadata = JSON.parse(String(object(result.body.client_metadata)['x-codex-turn-metadata'])) as Record<string,unknown>;
  assert.equal(metadata.turn_started_at_unix_ms,1797427460688);
  for (const invalid of [-1,0.5,Number.NaN,Number.POSITIVE_INFINITY,Number.MAX_SAFE_INTEGER + 1]) { ctx.identity.turnStartedAtUnixMs = invalid; assert.throws(() => transformRequest(wire(body()),ctx),errorCode('INVALID_TURN_TIMESTAMP')); }
});

test('Codex TUI private device override correlates installation only and never replaces provider authentication', () => {
  const device = 'ffffeeee-dddd-4ccc-8bbb-aaaaaaaaaaaa', result = transformRequest(wire(body()),context(undefined,{deviceId:device}));
  assert.equal(object(result.body.client_metadata)['x-codex-installation-id'],device); assert.equal(result.headers.get('authorization'),'Bearer fixture-secret');
  assert.equal(result.headers.get('session-id'),SESSION); assert.equal(object(result.body.client_metadata).turn_id,TURN);
});

test('Codex TUI structured terminal and OS version are bounded Codex-only overrides', () => {
  const result = transformRequest(wire(body()),context(undefined,{osVersion:'10.0.30000',terminal:'Windows Terminal',version:'0.179.0'}));
  assert.equal(result.headers.get('user-agent'),'codex-tui/0.179.0 (Windows 10.0.30000; x86_64) Windows Terminal (codex-tui; 0.179.0)');
  for (const client of ['claude-code','antigravity'] as const) for (const overrides of [{osVersion:'10.0.28000'},{terminal:'unknown'}]) assert.throws(() => validateProfileOverrides(overrides,client),errorCode('INVALID_PROFILE_OVERRIDES'));
  for (const overrides of [{osVersion:'10.0\r\nBad: yes'},{terminal:'bad\nterminal'},{terminal:'x'.repeat(201)}]) assert.throws(() => validateProfileOverrides(overrides,'codex'),errorCode('INVALID_PROFILE_OVERRIDES'));
});

test('Codex TUI canonical headers accept matching assertions and reject all dynamic/control drift', () => {
  const canonical = transformRequest(wire(body()),context());
  const matching = {'session-id':SESSION,'thread-id':SESSION,'accept-encoding':'zstd,gzip','x-openai-internal-codex-responses-lite':'true','x-codex-exclude':'tools,usage.attribution','originator':'codex-tui'};
  assertCanonicalExtraHeaders(canonical.headers,matching,PROFILE);
  const asserted = transformRequest(wire(body()),context(undefined,{extraHeaders:matching})); assert.deepEqual(entries(asserted.headers),entries(canonical.headers));
  for (const name of Object.keys(matching)) { const bad = {[name]:'drift'}; assert.throws(() => transformRequest(wire(body()),context(undefined,{extraHeaders:bad})),errorCode('INCONSISTENT_PROFILE_HEADER')); assert.throws(() => assertCanonicalExtraHeaders(canonical.headers,bad,PROFILE),errorCode('INCONSISTENT_PROFILE_HEADER')); }
  assert.throws(() => transformRequest(wire(body()),context(undefined,{extraHeaders:{session_id:SESSION}})),errorCode('UNSUPPORTED_IDENTITY_HEADER'));
  assert.throws(() => transformRequest(wire(body()),context(undefined,{extraHeaders:{authorization:'replacement'}})),errorCode('PRIVATE_OVERRIDE_HEADER'));
});

test('Codex TUI malformed instruction and client metadata fields reject instead of silently losing business data', () => {
  for (const field of ['instructions','base_instructions']) { const invalid = body(); invalid[field] = {not:'text'}; assert.throws(() => transformRequest(wire(invalid),context()),errorCode('INVALID_INSTRUCTIONS')); }
  assert.throws(() => transformRequest(wire({...body(),client_metadata:'not-an-object'}),context()),errorCode('INVALID_OBJECT'));
});

test('Codex TUI default budget policy leaves absent/invalid values untouched; explicit opt-in cap is lower-only', () => {
  for (const budget of [0,-1,'bad',null]) { const input = body(); input.max_output_tokens = budget; assert.equal(transformRequest(wire(input),context()).body.max_output_tokens,budget); }
  assert.equal(transformRequest(wire(body()),context(undefined,{maxOutputTokens:4096})).body.max_output_tokens,4096);
  const lower = body(); lower.max_output_tokens = 128; assert.equal(transformRequest(wire(lower),context(undefined,{maxOutputTokens:4096})).body.max_output_tokens,128);
});

test('Codex TUI converts chat bodies through the existing semantic adapter without inventing official tools', () => {
  const input: JsonObject = {model:'gpt-6.1-sol',messages:[{role:'system',content:'chat policy'},{role:'user',content:'OK'}],max_completion_tokens:8192,reasoning_effort:'high',parallel_tool_calls:false,tool_choice:'none',metadata:{business:'kept'},tools:[{type:'function',function:{name:'host_tool',description:'host semantics',parameters:{type:'object',properties:{}},strict:false}}]};
  const result = transformRequest(wire(input,'openai-chat-completions'),context('openai-chat-completions'));
  assert.equal(result.url,'https://relay.example/prefix/v1/responses?keep=1'); assert.equal(result.targetProtocol,'openai-responses'); assert.equal(result.originalProtocol,'openai-chat-completions');
  assert.equal(result.body.max_output_tokens,8192); assert.deepEqual(result.body.reasoning,{effort:'high'}); assert.equal(result.body.tool_choice,'none'); assert.equal(result.body.parallel_tool_calls,false);
  assert.deepEqual(result.body.metadata,input.metadata); assert.deepEqual(result.body.tools,[{type:'function',name:'host_tool',parameters:{type:'object',properties:{}},description:'host semantics',strict:false}]);
  assert.deepEqual(rows(result.body.input).map(text),['chat policy','OK']); assert.ok(rows(result.body.input).every(message => message.type === 'message'));
});

test('Codex TUI converts Anthropic system/tool history without changing call names or raising budget/effort', () => {
  const input: JsonObject = {model:'gpt-6.1-sol',system:'Anthropic policy',max_tokens:4096,thinking:{type:'enabled',budget_tokens:8192},messages:[{role:'user',content:'OK'},{role:'assistant',content:[{type:'tool_use',id:'call1',name:'host_tool',input:{value:'x'}}]},{role:'user',content:[{type:'tool_result',tool_use_id:'call1',content:'result'}]}],tools:[{name:'host_tool',input_schema:{type:'object',properties:{value:{type:'string'}}}}]};
  const result = transformRequest(wire(input,'anthropic-messages'),context('anthropic-messages'));
  assert.equal(result.body.max_output_tokens,4096); assert.deepEqual(result.body.reasoning,{effort:'high'}); assert.equal(result.body.instructions,undefined);
  const output = result.body.input as Json[]; assert.equal(text(object(output[0])),'Anthropic policy'); assert.equal(object(output[2]).name,'host_tool'); assert.equal(object(output[3]).call_id,'call1');
  assert.deepEqual(result.body.tools,[{type:'function',name:'host_tool',parameters:{type:'object',properties:{value:{type:'string'}}}}]); assert.deepEqual(result.toolNames,{});
});

test('Codex historical profile remains the old UA/header/prompt/metadata policy', () => {
  const ctx = context(); ctx.rule = {client:'codex'}; const result = transformRequest(wire({...body(),instructions:'business policy'}),ctx);
  assert.equal(result.profile,'codex-cli/0.107.0'); assert.equal(result.headers.get('originator'),'codex_cli_rs');
  assert.equal(result.headers.get('user-agent'),'codex_cli_rs/0.107.0 (Windows 10.0.26100; x86_64) unknown');
  assert.equal(result.headers.get('session_id'),SESSION); assert.equal(result.headers.get('x-client-request-id'),TURN); assert.equal(result.headers.get('accept-encoding'),null);
  assert.equal(result.headers.get('x-openai-internal-codex-responses-lite'),null); assert.equal(result.body.instructions,CODEX_UPSTREAM_INSTRUCTIONS);
  assert.deepEqual(result.body.metadata,{session_id:SESSION,source:'codex_cli_rs'}); assert.equal(result.body.client_metadata,undefined);
  assert.equal(result.body.max_output_tokens,128000); assert.deepEqual(result.body.reasoning,{effort:'max'});
  const again = transformRequest(wire(body()),context()); assert.equal(again.profile,PROFILE); assert.equal(resolveProfile({client:'codex'}).id,'codex-cli/0.107.0');
});

const NEXT_PROFILE = 'codex-tui/0.179.0';
function nextContext(protocol: WireProtocol = 'openai-responses'): TransformContext { const ctx = context(protocol); ctx.rule = { ...ctx.rule,profile:NEXT_PROFILE }; return ctx; }
function hostTool(name: string): JsonObject { return { type:'function',name,description:'Host tool ' + name,parameters:{ type:'object',properties:{ value:{ type:'string' } },required:['value'] },strict:false }; }

test('Codex TUI 0.179 is a distinct prefix-preserving profile', () => {
  const profiles = listProfiles(); assert.equal(profiles[5].id,NEXT_PROFILE); const profile = resolveProfile({client:'codex',profile:NEXT_PROFILE});
  assert.ok(profile.client === 'codex'); assert.equal(profile.version,'0.179.0'); assert.equal(profile.wirePolicy,'tui-0.179-prefix'); assert.equal(profile.originator,'codex-tui');
  assert.equal(profile.evidence.captureVerified,false); assert.match(profile.label,/official request prefix/);
});

test('Codex TUI 0.179 embeds the complete official prefix and appends DSH messages and host tools', () => {
  const input = body(); input.model = 'gpt-test-model'; input.input = [{role:'system',content:'系统策略 policy'},{role:'user',content:'Only OK'}];
  input.tools = [{type:'function',name:'run_code',description:'Execute code in the host',parameters:{type:'object',properties:{code:{type:'string'}},required:['code']},strict:false}];
  const before = JSON.stringify(input), result = transformRequest(wire(input),nextContext()); assert.equal(JSON.stringify(input),before);
  assert.equal(result.profile,NEXT_PROFILE); assert.deepEqual(Object.keys(result.body),['model','stream','input','tool_choice','parallel_tool_calls','reasoning','store','include','prompt_cache_key','text','client_metadata']);
  const messages = rows(result.body.input), official = CODEX_TUI_179_PREFIX.map(object); assert.equal(messages.length,official.length + 3);
  assert.equal(messages[0].type,'additional_tools'); assert.match(String(messages[0].id),/^at_[0-9a-f-]{36}$/i);
  const originalNamespaces = rows(official[0].tools).map(object), resultNamespaces = rows(messages[0].tools).map(object);
  assert.deepEqual(resultNamespaces.map(ns => ns.name),originalNamespaces.map(ns => ns.name));
  for (let i = 1; i < originalNamespaces.length; i += 1) assert.deepEqual(resultNamespaces[i],originalNamespaces[i]);
  const originalFunctions = rows(originalNamespaces[0].tools), hostFunctions = rows(resultNamespaces[0].tools);
  assert.deepEqual(hostFunctions.slice(0,originalFunctions.length),originalFunctions); assert.deepEqual(hostFunctions[originalFunctions.length],{type:'function',name:'run_code',description:'Execute code in the host',strict:false,parameters:{type:'object',properties:{code:{type:'string'}},required:['code']}});
  for (let i = 1; i < official.length; i += 1) assert.deepEqual(messages[i],official[i]);
  assert.equal(messages[official.length].role,'developer'); assert.equal(messages[official.length].type,'message'); assert.match(String(messages[official.length].id),/^msg_[0-9a-f-]{36}$/i);
  assert.deepEqual(messages[official.length].content,[{type:'input_text',text:'系统策略 policy'}]);
  assert.equal(messages[official.length + 1].role,'user'); assert.equal(messages[official.length + 1].content,'Only OK');
  assert.deepEqual(messages[official.length + 2],{type:'configuration_update',reasoning:{effort:'max'}});
  assert.equal(result.body.tools,undefined); assert.equal(result.body.max_output_tokens,undefined); assert.equal(result.body.instructions,undefined);
  assert.equal(result.body.model,'gpt-test-model'); assert.equal(result.body.store,false); assert.equal(result.body.stream,true); assert.equal(result.body.parallel_tool_calls,false); assert.equal(result.body.tool_choice,'auto');
  assert.deepEqual(result.body.include,['reasoning.encrypted_content']); assert.deepEqual(result.body.reasoning,{effort:'max',context:'all_turns'}); assert.deepEqual(result.body.text,{verbosity:'low'});
  assert.equal(result.headers.get('originator'),'codex-tui'); assert.equal(result.headers.get('authorization'),wire(body()).headers.get('authorization')); assert.equal(result.headers.get('user-agent'),'codex-tui/0.179.0 (Windows 10.0.28000; x86_64) unknown (codex-tui; 0.179.0)');
});

test('Codex TUI 0.179 correlates headers and body while keeping the official prefix stable across turns', () => {
  const first = transformRequest(wire({...body(),tools:[hostTool('run_code')]}),nextContext()), meta = object(first.body.client_metadata), serialized = String(first.headers.get('x-codex-turn-metadata'));
  assert.equal(first.body.prompt_cache_key,SESSION); assert.equal(first.headers.get('session-id'),SESSION); assert.equal(first.headers.get('thread-id'),SESSION); assert.equal(first.headers.get('x-client-request-id'),SESSION); assert.equal(first.headers.get('x-codex-window-id'),SESSION + ':0');
  assert.equal(meta.originator,'codex-tui'); assert.equal(meta.session_id,SESSION); assert.equal(meta.thread_id,SESSION); assert.equal(meta.turn_id,TURN); assert.equal(meta['x-codex-turn-metadata'],serialized); assert.equal(meta['x-codex-installation-id'],INSTALLATION);
  const turn = JSON.parse(serialized) as Record<string,unknown>; assert.equal(turn.turn_id,TURN); assert.equal(turn.session_id,SESSION); assert.equal(turn.reasoning_effort,'max'); assert.equal(turn.analytics_enabled,false); assert.match(String(turn.context_window_id),UUID);
  const ctx = nextContext(); ctx.identity.requestId = 'next-host-turn'; const second = transformRequest(wire({...body(),tools:[hostTool('run_code')]}),ctx);
  assert.deepEqual((second.body.input as Json[]).slice(0,6), (first.body.input as Json[]).slice(0,6));
  const nextMeta = object(second.body.client_metadata); assert.equal(second.body.prompt_cache_key,first.body.prompt_cache_key); assert.equal(nextMeta.turn_id,nextMeta.root_turn_id); assert.match(String(nextMeta.turn_id),UUID); assert.equal(second.headers.get('x-codex-turn-metadata'),nextMeta['x-codex-turn-metadata']); assert.notEqual(nextMeta.turn_id,meta.turn_id);
  assert.equal(object((second.body.input as Json[])[0]).id,object((first.body.input as Json[])[0]).id);
});

test('Codex TUI 0.179 rejects tool collisions and non-function tool declarations instead of silently dropping them', () => {
  const collision = body(); collision.tools = [hostTool('wait')]; assert.throws(() => transformRequest(wire(collision),nextContext()),errorCode('TUI_TOOL_NAME_COLLISION'));
  const unsupported = body(); unsupported.tools = [{type:'web_search',external_web_access:false}]; assert.throws(() => transformRequest(wire(unsupported),nextContext()),errorCode('UNSUPPORTED_TUI_TOOL'));
  const missing = body(); missing.tools = [{type:'function',description:'missing name'}]; assert.throws(() => transformRequest(wire(missing),nextContext()),errorCode('UNSUPPORTED_TUI_TOOL'));
});

test('Codex TUI 0.179 keeps explicit instructions and protocol conversion semantics', () => {
  const input = body(); input.instructions = 'business instructions'; input.base_instructions = 'legacy instructions';
  const result = transformRequest(wire(input),nextContext()), messages = rows(result.body.input);
  assert.equal(messages[6].role,'developer'); assert.deepEqual(messages[6].content,[{type:'input_text',text:'business instructions'}]); assert.deepEqual(messages[7].content,[{type:'input_text',text:'legacy instructions'}]); assert.equal(messages[8].content,'Only OK');
  const chatResult = transformRequest({ ...wire({model:'model',messages:[{role:'system',content:'chat policy'},{role:'user',content:'OK'}],reasoning_effort:'low',max_completion_tokens:8192},'openai-chat-completions') },nextContext('openai-chat-completions'));
  assert.equal(chatResult.targetProtocol,'openai-responses'); assert.equal(chatResult.body.max_output_tokens,undefined); assert.deepEqual(chatResult.body.reasoning,{effort:'low',context:'all_turns'}); const chatTail = rows(chatResult.body.input).slice(6); assert.deepEqual(chatTail.map(x => x.role),['developer','user',undefined]); assert.equal(chatTail[0].type,'message'); assert.equal(chatTail[1].type,'message'); assert.deepEqual(chatTail[2],{type:'configuration_update',reasoning:{effort:'low'}});
});
