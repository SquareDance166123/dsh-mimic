import { createHash, randomUUID } from 'node:crypto';
import { array, cloneJson, isObject, object, parseToolArguments, ProtocolConversionError, text } from './json.js';
import { systemBlocks } from './content.js';
/** Effort-driven runtime model routing, mirroring pi-antigravity ANTIGRAVITY_ROUTING. */
const TIER_SUFFIX = /-(?:low|medium|high|extra-low|xhigh|max|thinking)$/;
export function requestModelId(model, effort) {
    const e = effort ?? 'off';
    if (model === 'claude-opus-4-6')
        return 'claude-opus-4-6-thinking';
    if (model === 'gemini-3.1-pro')
        return (e === 'high' || e === 'xhigh') ? 'gemini-pro-agent' : 'gemini-3.1-pro-low';
    if (model === 'gemini-3.5-flash' && !TIER_SUFFIX.test(model)) {
        if (e === 'high' || e === 'xhigh')
            return 'gemini-3-flash-agent';
        if (e === 'medium')
            return 'gemini-3.5-flash-low';
        return 'gemini-3.5-flash-extra-low';
    }
    const flash = /^gemini-3\.(?:8|7|6)-flash$/.exec(model);
    if (flash)
        return (e === 'high' || e === 'xhigh') ? model + '-high' : e === 'medium' ? model + '-medium' : model + '-low';
    return model;
}
/** outputTokens budget per runtime family (pi-antigravity RUNTIME_MAX_OUTPUT_TOKENS + getMaxOutputTokens fallback). */
export function maxOutputTokensFor(model, requested) {
    if (requested !== undefined && Number.isInteger(requested) && requested > 0)
        return requested;
    if (model.startsWith('claude-')) {
        if (/claude-(?:opus|sonnet|haiku|fable|mythos)-5|claude-5-/.test(model))
            return 128000;
        return 64000;
    }
    if (model.startsWith('gpt-oss-'))
        return 32768;
    if (/^gemini-4-(?:neon|hydrogen)/.test(model))
        return 262144;
    if (/^gemini-(?:3\.1-pro|pro-agent)/.test(model))
        return 65535;
    if (model.startsWith('gemini-'))
        return 65536;
    return 8192;
}
/** thinkingConfig per family (pi-antigravity getThinkingConfig). */
export function thinkingConfigFor(model, effort) {
    const e = effort ?? 'off';
    if (model.startsWith('claude-'))
        return (e === 'off' || e === 'minimal') ? { includeThoughts: false } : { includeThoughts: true, thinkingBudget: 1024 };
    if (model.startsWith('gpt-oss-'))
        return { includeThoughts: true, thinkingBudget: 8192 };
    if (/^gemini-(?:3\.5-flash|3-flash-agent)/.test(model)) {
        const budget = (e === 'high' || e === 'xhigh') ? 10000 : e === 'medium' ? 4000 : 1000;
        return { includeThoughts: true, thinkingBudget: budget };
    }
    if (/^gemini-(?:3\.1-pro|pro-agent)/.test(model))
        return { includeThoughts: true, thinkingBudget: (e === 'high' || e === 'xhigh') ? 10001 : 1001 };
    if (model.startsWith('gemini-')) {
        if (e === 'off' || e === 'minimal')
            return undefined;
        const budget = (e === 'high' || e === 'xhigh') ? -1 : e === 'medium' ? 4000 : 1000;
        return { includeThoughts: true, thinkingBudget: budget };
    }
    return undefined;
}
function isGemini3Plus(model) {
    const m = /^gemini-(\d+)/.exec(model);
    return !!m && Number(m[1]) >= 3;
}
function toolCallIdNeeded(model, runtimeModel) {
    // Gemini ids are only wired for the Claude/gpt-oss models whose tools rely on them.
    return runtimeModel.startsWith('claude-') || runtimeModel.startsWith('gpt-oss-') || model.startsWith('claude-') || model.startsWith('gpt-oss-');
}
function modelUsage(model) {
    return { usedClaude: model.startsWith('claude-') ? 'true' : 'false', usedNonGemini: model.startsWith('gemini-') ? 'false' : 'true' };
}
function stableProjectId(seed) {
    const bytes = createHash('sha1').update('antigravity:' + seed).digest().subarray(0, 16);
    bytes[6] = (bytes[6] & 0x0f) | 0x50;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytes.toString('hex');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}
function imagePart(url) {
    const data = /^data:(image\/[a-z+.-]+);base64,([\s\S]*)$/i.exec(url);
    if (data)
        return { inlineData: { mimeType: data[1].toLowerCase(), data: data[2] } };
    if (/^https?:\/\//i.test(url))
        return { fileData: { mimeType: 'image/png', fileUri: url } };
    throw new ProtocolConversionError('UNSUPPORTED_IMAGE', 'Gemini images need a base64 data URL or HTTP(S) URL');
}
function pushText(b, value) {
    if (value)
        b.parts.push({ text: value });
}
function pushTextParts(b, blocks) {
    for (const raw of blocks) {
        const p = object(raw, 'content block');
        if (p.type === 'text' || p.type === 'input_text' || p.type === 'output_text')
            pushText(b, text(p.text, 'text'));
        else if (p.type === 'refusal')
            pushText(b, text(p.refusal, 'refusal'));
        else if (p.type === 'image' || p.type === 'image_url') {
            if (p.type === 'image') {
                const src = object(p.source, 'image.source');
                if (src.type === 'base64')
                    b.parts.push({ inlineData: { mimeType: text(src.media_type, 'media_type'), data: text(src.data, 'data') } });
                else
                    b.parts.push(imagePart(text(src.url, 'url')));
            }
            else {
                const url = typeof p.image_url === 'string' ? p.image_url : text(object(p.image_url, 'image_url').url, 'image_url.url');
                b.parts.push(imagePart(url));
            }
        }
        else if (p.type === 'input_image') {
            b.parts.push(imagePart(text(p.image_url, 'input_image.image_url')));
        }
        // thinking / redacted_thinking / server_tool_use carry provider state and are skipped.
    }
}
function pushToolCall(b, id, name, args) {
    const call = { name, args: cloneJson(args) };
    if (b.needsId)
        call.id = id;
    b.parts.push({ functionCall: call });
    b.ids.set(id, name);
}
function pushToolResult(b, id, output) {
    const name = b.ids.get(id);
    const response = { output };
    if (name === undefined)
        throw new ProtocolConversionError('UNMATCHED_TOOL_RESULT', 'tool result ' + id + ' has no preceding tool call');
    const part = { name, response };
    if (b.needsId)
        part.id = id;
    b.parts.push({ functionResponse: part });
}
function appendTurn(contents, role, parts) {
    if (!parts.length)
        return;
    const last = contents[contents.length - 1];
    if (last && last.role === role && Array.isArray(last.parts))
        last.parts.push(...parts);
    else
        contents.push({ role, parts });
}
function fromAnthropic(body, b) {
    const contents = [];
    for (const raw of array(body.messages, 'messages')) {
        const m = object(raw, 'message'), role = text(m.role, 'message.role');
        if (role !== 'user' && role !== 'assistant')
            throw new ProtocolConversionError('UNSUPPORTED_ROLE', role);
        if (typeof m.content === 'string') {
            pushText(b, m.content);
            appendTurn(contents, role === 'assistant' ? 'model' : role, b.parts.splice(0));
            continue;
        }
        for (const rawBlock of array(m.content, 'message.content')) {
            const p = object(rawBlock, 'content block');
            if (p.type === 'tool_use')
                pushToolCall(b, text(p.id, 'tool_use.id'), text(p.name, 'tool_use.name'), object(p.input, 'tool_use.input'));
            else if (p.type === 'tool_result') {
                const content = typeof p.content === 'string' ? p.content : JSON.stringify(p.content ?? '');
                const output = p.is_error === true ? JSON.stringify({ content: p.content ?? '', is_error: true }) : content;
                pushToolResult(b, text(p.tool_use_id, 'tool_result.tool_use_id'), output);
            }
            else if (p.type === 'text')
                pushText(b, text(p.text, 'text'));
            else if (p.type === 'image') {
                const src = object(p.source, 'image.source');
                if (src.type === 'base64')
                    b.parts.push({ inlineData: { mimeType: text(src.media_type, 'media_type'), data: text(src.data, 'data') } });
                else
                    b.parts.push(imagePart(text(src.url, 'url')));
            }
        }
        appendTurn(contents, role === 'assistant' ? 'model' : role, b.parts.splice(0));
    }
    return contents;
}
function fromChat(body, b) {
    const contents = [], system = [];
    for (const raw of array(body.messages, 'messages')) {
        const m = object(raw, 'message'), role = text(m.role, 'message.role');
        if (role === 'system' || role === 'developer') {
            system.push(typeof m.content === 'string' ? m.content : '');
            continue;
        }
        if (role === 'tool') {
            const id = text(m.tool_call_id, 'tool_call_id');
            pushToolResult(b, id, typeof m.content === 'string' ? m.content : JSON.stringify(m.content ?? ''));
            appendTurn(contents, 'user', b.parts.splice(0));
            continue;
        }
        if (role !== 'user' && role !== 'assistant')
            throw new ProtocolConversionError('UNSUPPORTED_ROLE', role);
        pushTextParts(b, typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : array(m.content, 'message.content'));
        if (Array.isArray(m.tool_calls))
            for (const rawCall of m.tool_calls) {
                const call = object(rawCall, 'tool_call'), f = object(call.function, 'tool_call.function');
                pushToolCall(b, text(call.id, 'tool_call.id'), text(f.name, 'tool_call.name'), parseToolArguments(f.arguments));
            }
        appendTurn(contents, role === 'assistant' ? 'model' : role, b.parts.splice(0));
    }
    return { contents, system };
}
function fromResponses(body, b) {
    const contents = [], system = [];
    if (typeof body.instructions === 'string')
        system.push(body.instructions);
    if (typeof body.base_instructions === 'string')
        system.push(body.base_instructions);
    if (typeof body.input === 'string') {
        appendTurn(contents, 'user', [{ text: body.input }]);
        return { contents, system };
    }
    for (const raw of array(body.input, 'input')) {
        const item = object(raw, 'input item');
        if (item.type === 'function_call') {
            pushToolCall(b, text(item.call_id, 'call_id'), text(item.name, 'name'), parseToolArguments(item.arguments));
            appendTurn(contents, 'model', b.parts.splice(0));
        }
        else if (item.type === 'function_call_output') {
            pushToolResult(b, text(item.call_id, 'call_id'), typeof item.output === 'string' ? item.output : JSON.stringify(item.output ?? ''));
            appendTurn(contents, 'user', b.parts.splice(0));
        }
        else if (item.type === 'reasoning')
            continue;
        else if (item.type === undefined || item.type === 'message') {
            const role = text(item.role, 'input.role');
            if (role === 'system' || role === 'developer') {
                system.push(...toSystemTexts(item.content));
                continue;
            }
            const parts = [];
            for (const part of toParts(item.content))
                parts.push(part);
            appendTurn(contents, role === 'assistant' ? 'model' : role, parts);
        }
        else
            throw new ProtocolConversionError('NONPORTABLE_INPUT_ITEM', String(item.type));
    }
    return { contents, system };
}
function toSystemTexts(value) {
    if (typeof value === 'string')
        return [value];
    const out = [];
    if (!Array.isArray(value))
        return out;
    for (const raw of value) {
        const p = object(raw, 'content');
        if (p.type === 'text' || p.type === 'input_text') {
            const t = text(p.text, 'text');
            if (t)
                out.push(t);
        }
    }
    return out;
}
function toParts(value) {
    if (typeof value === 'string')
        return [{ text: value }];
    const out = [];
    if (!Array.isArray(value))
        return out;
    for (const raw of value) {
        const p = object(raw, 'content');
        if (p.type === 'text' || p.type === 'input_text' || p.type === 'output_text') {
            const t = text(p.text, 'text');
            if (t)
                out.push({ text: t });
        }
        else if (p.type === 'refusal') {
            const t = text(p.refusal, 'refusal');
            if (t)
                out.push({ text: t });
        }
        else if (p.type === 'input_image')
            out.push(imagePart(text(p.image_url, 'image_url')));
        else if (p.type === 'image') {
            const src = object(p.source, 'image.source');
            if (src.type === 'base64')
                out.push({ inlineData: { mimeType: text(src.media_type, 'media_type'), data: text(src.data, 'data') } });
            else
                out.push(imagePart(text(src.url, 'url')));
        }
    }
    return out;
}
function geminiTools(body, source) {
    const declarations = body.tools ?? (Array.isArray(body.functions) ? body.functions.map(f => ({ type: 'function', function: f })) : undefined);
    if (declarations === undefined)
        return undefined;
    const flat = [];
    for (const raw of array(declarations, 'tools')) {
        const tool = object(raw, 'tool');
        if (source === 'anthropic-messages') {
            const out = { name: text(tool.name, 'tool.name'), parameters: cloneJson(object(tool.input_schema ?? { type: 'object', properties: {} }, 'tool.input_schema')) };
            if (typeof tool.description === 'string')
                out.description = tool.description;
            flat.push(out);
        }
        else {
            if (tool.type !== 'function' && tool.type !== undefined)
                throw new ProtocolConversionError('UNSUPPORTED_TOOL_TYPE', String(tool.type));
            const f = isObject(tool.function) ? tool.function : tool;
            const out = { name: text(f.name, 'tool.name'), parameters: cloneJson(object(f.parameters ?? { type: 'object', properties: {} }, 'tool.parameters')) };
            if (typeof f.description === 'string')
                out.description = f.description;
            if (typeof f.strict === 'boolean')
                out.strict = f.strict;
            flat.push(out);
        }
    }
    return [{ functionDeclarations: flat }];
}
function geminiToolConfig(choice) {
    if (choice === undefined || choice === null)
        return undefined;
    const anyMode = choice === 'any' || choice === 'required' || (isObject(choice) && (choice.type === 'any' || choice.type === 'required' || choice.type === 'tool' || choice.type === 'function'));
    const noneMode = choice === 'none' || (isObject(choice) && choice.type === 'none');
    return { functionCallingConfig: { mode: anyMode ? 'ANY' : noneMode ? 'NONE' : 'AUTO' } };
}
function clampNativeMaxOutputTokens(target, maxOutputTokens) {
    if (maxOutputTokens === undefined)
        return;
    const gc = isObject(target.generationConfig) ? target.generationConfig : (target.generationConfig = {});
    const requested = typeof gc.maxOutputTokens === 'number' && Number.isFinite(gc.maxOutputTokens) && gc.maxOutputTokens > 0 ? Math.trunc(gc.maxOutputTokens) : undefined;
    gc.maxOutputTokens = requested === undefined ? maxOutputTokens : Math.min(requested, maxOutputTokens);
}
export function toGemini(body, source, profile, session, request, fallbackModel, explicitFormat) {
    if (source === 'gemini-generate-content') {
        const nativeBody = cloneJson(body);
        const isEnvelope = isObject(nativeBody.request) && Array.isArray(nativeBody.request.contents);
        if (isEnvelope) {
            const inner = nativeBody.request;
            clampNativeMaxOutputTokens(inner, profile.maxOutputTokens);
            if (explicitFormat === 'gemini') {
                const plain = cloneJson(inner);
                delete plain.sessionId;
                delete plain.labels;
                return plain;
            }
            return nativeBody;
        }
        clampNativeMaxOutputTokens(nativeBody, profile.maxOutputTokens);
        if (explicitFormat === 'cloudcode') {
            const model = typeof nativeBody.model === 'string' && nativeBody.model ? nativeBody.model : fallbackModel || 'gemini-3.8-flash';
            const runtimeModel = requestModelId(model, profile.thinking);
            const contents = Array.isArray(nativeBody.contents) ? nativeBody.contents : [];
            const requestObj = { ...nativeBody, sessionId: session, labels: { last_step_index: String(Math.max(1, contents.length - 1)), request_id: request, trajectory_id: session, ...modelUsage(model) } };
            delete requestObj.model;
            const project = profile.projectId || stableProjectId('antigravity-default');
            return {
                project,
                model: runtimeModel,
                requestType: 'agent',
                userAgent: 'antigravity',
                requestId: 'agent/' + randomUUID() + '/' + Date.now() + '/' + session + '/' + String(Math.max(1, contents.length)),
                request: requestObj,
            };
        }
        return nativeBody;
    }
    const model = typeof body.model === 'string' && body.model ? body.model : 'gemini-3.8-flash';
    const effort = profile.thinking;
    const runtimeModel = requestModelId(model, effort);
    const b = { parts: [], ids: new Map(), model, runtimeModel, needsId: toolCallIdNeeded(model, runtimeModel) };
    let contents, system;
    if (source === 'anthropic-messages') {
        contents = fromAnthropic(body, b);
        system = systemBlocks(body.system).map(blk => String(blk.text));
    }
    else if (source === 'openai-chat-completions') {
        const r = fromChat(body, b);
        contents = r.contents;
        system = r.system;
    }
    else {
        const r = fromResponses(body, b);
        contents = r.contents;
        system = r.system;
    }
    // pi-antigravity appends a bridge user turn when the last turn is a model turn with tool calls but no results are present.
    if (!contents.length)
        contents.push({ role: 'user', parts: [{ text: 'Continue the active task using the available instructions and context.' }] });
    const requestObj = { contents, generationConfig: {} };
    const gc = object(requestObj.generationConfig, 'generationConfig');
    if (typeof body.temperature === 'number')
        gc.temperature = body.temperature;
    const max = maxOutputTokensFor(model);
    const requestedMax = typeof body.max_output_tokens === 'number' ? body.max_output_tokens : typeof body.max_tokens === 'number' ? body.max_tokens : typeof body.max_completion_tokens === 'number' ? body.max_completion_tokens : undefined;
    // DSH forwards its provider-level maxTokens, which is often far above the runtime cap; quota-metered
    // relays reject or pre-charge the oversized budget, so clamp whatever the caller asked for.
    const budget = profile.maxOutputTokens ?? requestedMax;
    gc.maxOutputTokens = budget === undefined ? max : Math.min(Math.max(1, Math.trunc(budget)), max);
    const tc = thinkingConfigFor(model, effort);
    if (tc !== undefined)
        gc.thinkingConfig = tc;
    const tools = geminiTools(body, source);
    if (tools !== undefined)
        requestObj.tools = tools;
    const tcfg = geminiToolConfig(body.tool_choice);
    if (tcfg !== undefined)
        requestObj.toolConfig = tcfg;
    // Gemini native surface (/v1beta): relays reject the Cloud Code envelope, so send plain generateContent.
    if (profile.format === 'gemini') {
        const plain = { contents, generationConfig: gc };
        if (tools !== undefined)
            plain.tools = tools;
        if (tcfg !== undefined)
            plain.toolConfig = tcfg;
        if (system.length)
            plain.systemInstruction = { role: 'user', parts: system.map(t => ({ text: t })) };
        return plain;
    }
    requestObj.sessionId = session;
    const labels = { last_step_index: String(Math.max(1, contents.length - 1)), request_id: request, trajectory_id: session, ...modelUsage(model) };
    requestObj.labels = labels;
    if (system.length)
        requestObj.systemInstruction = { role: 'user', parts: system.map(t => ({ text: t })) };
    const project = profile.projectId || stableProjectId('antigravity-default');
    const step = String(Math.max(1, contents.length));
    return {
        project,
        model: runtimeModel,
        requestType: 'agent',
        userAgent: 'antigravity',
        requestId: 'agent/' + randomUUID() + '/' + Date.now() + '/' + session + '/' + step,
        request: requestObj,
    };
}
