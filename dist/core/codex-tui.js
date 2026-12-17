import { createHash } from 'node:crypto';
import { developerMessage } from './content.js';
import { array, isObject, object, ProtocolConversionError } from './json.js';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_NAMESPACE = '6ba7b8109dad11d180b400c04fd430c8';
/** Stable host-ID mapping, not a claim to reproduce the native UUIDv7 clock. */
function stableUuid(value, purpose) {
    if (UUID.test(value))
        return value;
    const bytes = createHash('sha1').update(Buffer.from(UUID_NAMESPACE, 'hex')).update('dsh-codex-tui:' + purpose + ':' + value).digest().subarray(0, 16);
    bytes[6] = (bytes[6] & 0x0f) | 0x50;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytes.toString('hex');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}
function hasDeveloperText(input, value) {
    return input.some(item => isObject(item) && (item.type === undefined || item.type === 'message') && item.role === 'developer' &&
        Array.isArray(item.content) && item.content.length === 1 && isObject(item.content[0]) && item.content[0].type === 'input_text' && item.content[0].text === value);
}
function messageWithStableId(item, index, session) {
    if (!isObject(item) || (item.type !== undefined && item.type !== 'message') ||
        typeof item.role !== 'string' || !['system', 'developer', 'user', 'assistant'].includes(item.role) ||
        (typeof item.content !== 'string' && !Array.isArray(item.content)))
        return item;
    const output = { ...item };
    if (output.type === undefined)
        output.type = 'message';
    if (output.id === undefined) {
        const { id: ignoredId, type: ignoredType, ...identityContent } = item;
        output.id = 'msg_' + stableUuid(session + ':' + index + ':' + JSON.stringify(identityContent), 'message');
    }
    return output;
}
/**
 * Observed TUI application-layer compatibility policy. Preserve the host tool
 * contract: native additional_tools envelopes cannot be fabricated losslessly
 * without runtime tool support, so declared top-level tools stay unchanged.
 */
export function codexTuiBody(body, profile, context, session, turn) {
    if (profile.maxOutputTokens !== undefined) {
        const max = body.max_output_tokens;
        if (max === undefined)
            body.max_output_tokens = profile.maxOutputTokens;
        else if (typeof max === 'number' && Number.isSafeInteger(max) && max >= 0)
            body.max_output_tokens = Math.min(max, profile.maxOutputTokens);
    }
    const originalInstructions = body.instructions, legacyInstructions = body.base_instructions;
    if (originalInstructions !== undefined && originalInstructions !== null && typeof originalInstructions !== 'string')
        throw new ProtocolConversionError('INVALID_INSTRUCTIONS', 'Responses instructions must be text');
    if (legacyInstructions !== undefined && legacyInstructions !== null && typeof legacyInstructions !== 'string')
        throw new ProtocolConversionError('INVALID_INSTRUCTIONS', 'base_instructions must be text');
    const input = typeof body.input === 'string' ? [{ role: 'user', content: body.input }] : body.input === undefined ? [] : array(body.input, 'input');
    const instructionTexts = [];
    if (profile.instructions && !hasDeveloperText(input, profile.instructions))
        instructionTexts.push(profile.instructions);
    if (typeof originalInstructions === 'string' && originalInstructions.length && !instructionTexts.includes(originalInstructions))
        instructionTexts.push(originalInstructions);
    if (typeof legacyInstructions === 'string' && legacyInstructions.length && legacyInstructions !== originalInstructions && !instructionTexts.includes(legacyInstructions))
        instructionTexts.push(legacyInstructions);
    const prefix = instructionTexts.map(text => developerMessage([{ type: 'text', text }]));
    // Source-history identity must not move when the optional instruction prefix grows.
    body.input = [...prefix.map((item, index) => messageWithStableId(item, index, session + ':instructions')),
        ...input.map((item, index) => messageWithStableId(item, index, session))];
    delete body.instructions;
    delete body.base_instructions;
    body.prompt_cache_key = session;
    if (body.store === undefined)
        body.store = false;
    if (body.include === undefined)
        body.include = ['reasoning.encrypted_content'];
    if (body.stream === undefined)
        body.stream = true;
    if (body.tool_choice === undefined)
        body.tool_choice = 'auto';
    if (body.parallel_tool_calls === undefined)
        body.parallel_tool_calls = true;
    const installation = stableUuid(context.rule.overrides?.deviceId ?? context.deviceId, 'installation');
    const windowId = session + ':0';
    const model = typeof body.model === 'string' ? body.model : context.identity.modelId;
    const effort = isObject(body.reasoning) && typeof body.reasoning.effort === 'string' ? body.reasoning.effort : context.identity.reasoningEffort;
    const turnMetadata = {
        installation_id: installation, session_id: session, thread_id: session,
        agent_name: '/root', turn_id: turn, window_id: windowId, window_number: 0,
        context_window_id: stableUuid('context-window:' + session, 'context-window'),
        request_kind: 'turn', history_initialization: 'new', root_turn_id: turn,
        thread_source: 'user', turn_trigger: 'user', analytics_enabled: false, model,
        ...(effort === undefined ? {} : { reasoning_effort: effort }),
    };
    if (context.identity.turnStartedAtUnixMs !== undefined) {
        const at = context.identity.turnStartedAtUnixMs;
        if (!Number.isSafeInteger(at) || at < 0)
            throw new ProtocolConversionError('INVALID_TURN_TIMESTAMP', 'turnStartedAtUnixMs must be a nonnegative safe integer');
        turnMetadata.turn_started_at_unix_ms = at;
    }
    const serializedTurnMetadata = JSON.stringify(turnMetadata);
    const existing = body.client_metadata === undefined || body.client_metadata === null ? {} : object(body.client_metadata, 'client_metadata');
    body.client_metadata = {
        ...existing, 'x-codex-installation-id': installation, thread_id: session, session_id: session,
        'x-codex-window-id': windowId, root_turn_id: turn, turn_id: turn,
        'x-codex-turn-metadata': serializedTurnMetadata,
    };
    return serializedTurnMetadata;
}
/** HTTP representation only: Node transport is not the native Rust TLS stack. */
export function applyCodexTuiHeaders(headers, profile, session, turnMetadata) {
    headers.delete('session_id');
    headers.set('originator', profile.originator);
    headers.set('user-agent', profile.originator + '/' + profile.version + ' (' + profile.os + ' ' + profile.osVersion + '; ' + profile.arch + ') ' + profile.terminal + ' (' + profile.originator + '; ' + profile.version + ')');
    headers.set('session-id', session);
    headers.set('thread-id', session);
    headers.set('x-client-request-id', session);
    headers.set('accept', 'text/event-stream');
    headers.set('accept-encoding', 'zstd,gzip');
    headers.set('x-codex-exclude-stream-fields', 'delta.sequence_number,reasoning.added.encrypted_content');
    headers.set('x-codex-exclude', 'tools,usage.attribution');
    headers.set('x-codex-beta-features', profile.betaFeatures);
    headers.set('x-codex-window-id', session + ':0');
    headers.set('x-codex-turn-metadata', turnMetadata);
    headers.set('x-openai-internal-codex-responses-lite', 'true');
}
