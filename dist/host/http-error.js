const MAX_BYTES = 8 * 1024;
const REDACTED = '[redacted]';
const TECHNICAL_KEYS = new Set(['type', 'role', 'model', 'name', 'ttl', 'effort', 'verbosity', 'format', 'encoding', 'mime_type', 'mediatype']);
const IDENTITY_KEY = /device|account|session|request|trace|thread|user|project|client|organization|tenant|workspace/i;
const CREDENTIAL_KEY = /authorization|cookie|(?:api[-_]?|access[-_]?|refresh[-_]?)?key|token|secret|pass(?:word|wd)/i;
function privateValues(request) {
    const values = [];
    const exact = new Set(), insensitive = new Set();
    const add = (value, credential) => {
        if (!value)
            return;
        const key = credential ? value.toLowerCase() : value;
        const seen = credential ? insensitive : exact;
        if (!seen.has(key)) {
            seen.add(key);
            values.push({ value: key, insensitive: credential });
        }
    };
    try {
        request.headers.forEach((value, name) => {
            const credential = CREDENTIAL_KEY.test(name);
            add(value, credential);
            if (/authorization/i.test(name)) {
                const token = /^\S+\s+(.+)$/.exec(value);
                if (token)
                    add(token[1], true);
            }
            if (/cookie/i.test(name))
                for (const item of value.split(';')) {
                    const equals = item.indexOf('=');
                    if (equals >= 0)
                        add(item.slice(equals + 1).trim(), true);
                }
        });
        const pending = [{ value: request.body, key: '', identity: false, credential: false }];
        const seen = new WeakSet();
        while (pending.length) {
            const item = pending.pop();
            const identity = item.identity || IDENTITY_KEY.test(item.key);
            const credential = item.credential || CREDENTIAL_KEY.test(item.key);
            if (typeof item.value === 'string') {
                if (identity || credential || !TECHNICAL_KEYS.has(item.key.toLowerCase()))
                    add(item.value, credential);
            }
            else if (typeof item.value === 'number' && identity)
                add(String(item.value), false);
            else if (item.value && typeof item.value === 'object' && !seen.has(item.value)) {
                seen.add(item.value);
                for (const [key, value] of Object.entries(item.value))
                    pending.push({ value, key: Array.isArray(item.value) ? item.key : key, identity, credential });
            }
        }
        return { values, complete: true };
    }
    catch {
        return { values, complete: false };
    }
}
function highEntropy(value) {
    for (const token of value.match(/[A-Za-z0-9_+\/=-]{24,}/g) ?? []) {
        const counts = new Map();
        for (const char of token)
            counts.set(char, (counts.get(char) ?? 0) + 1);
        let entropy = 0;
        for (const count of counts.values()) {
            const p = count / token.length;
            entropy -= p * Math.log2(p);
        }
        if (entropy >= 3.5 && counts.size >= 12)
            return true;
    }
    return false;
}
/** Best-effort redaction, not a reversible anonymization scheme or a guarantee that
 * arbitrary upstream prose is non-sensitive. Never persist raw request/response data. */
function safeField(value, privacy, max) {
    if (typeof value !== 'string')
        return undefined;
    if (!privacy.complete)
        return REDACTED;
    const lower = value.toLowerCase();
    for (const secret of privacy.values) {
        if ((secret.insensitive ? lower : value).includes(secret.value))
            return REDACTED;
    }
    // Redact the whole field instead of leaving fragments of a credential or identity.
    if (/\b(?:Bearer|Basic)\s+\S+|\bsk-[^\s<>]+/i.test(value)
        || /\b[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}\b/.test(value)
        || /[^\s<>"']+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(value)
        || /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i.test(value)
        || /\b[a-z][a-z0-9+.-]*:\/\/[^\s<>]+|\bwww\.[^\s<>]+/i.test(value)
        || /(?:[A-Za-z]:[\\/]|\\\\)[^\s]+/.test(value)
        || /\b(?:cookie|authorization|(?:[a-z0-9]+[-_])*(?:key|token|secret)|pass(?:word|wd))\b["']?\s*[:=]\s*\S+/i.test(value)
        || highEntropy(value))
        return REDACTED;
    return value.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max);
}
function summarize(bytes, contentType, privacy) {
    const text = new TextDecoder().decode(bytes).trim();
    if (!text)
        return { format: 'empty' };
    if (/html|xhtml/i.test(contentType) || /^<(?:!doctype\b|[a-z][\w:-]*(?:\s|\/?>))/i.test(text))
        return { format: 'html' };
    let parsed;
    try {
        parsed = JSON.parse(text);
    }
    catch {
        return { format: /json/i.test(contentType) ? 'json' : 'text' };
    }
    const summary = { format: 'json' };
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
        return summary;
    const root = parsed;
    const error = root.error && typeof root.error === 'object' && !Array.isArray(root.error) ? root.error : {};
    const code = safeField(typeof error.code === 'string' ? error.code : root.code, privacy, 120);
    const type = safeField(typeof error.type === 'string' ? error.type : root.type, privacy, 120);
    const message = safeField(typeof root.error === 'string' ? root.error : typeof error.message === 'string' ? error.message : root.message, privacy, 300);
    if (code !== undefined)
        summary.code = code;
    if (type !== undefined)
        summary.type = type;
    if (message !== undefined)
        summary.message = message;
    return summary;
}
/** Observe only bytes requested by the consumer: no clone/tee, eager reads or extra pulls.
 * HTML/text, over-limit bodies and stream failures never contribute raw snippets. */
export function observeHttpError(response, request, complete) {
    if (response.ok)
        return response;
    const privacy = privateValues(request);
    const source = response.body;
    const contentType = response.headers.get('content-type') ?? '';
    let notified = false, cancelled = false, length = 0;
    let captured = new Uint8Array(MAX_BYTES);
    let reader;
    const notify = (summary) => {
        if (notified)
            return;
        notified = true;
        captured = undefined;
        privacy.values.length = 0;
        try {
            const result = complete(summary);
            // A caller may supply an async callback despite the void contract.
            if (result && typeof result.then === 'function')
                void Promise.resolve(result).catch(() => { });
        }
        catch { /* Diagnostics must never change the consumer's stream. */ }
    };
    const release = () => { try {
        reader?.releaseLock();
    }
    catch { /* Preserve the original stream result. */ } };
    if (!source) {
        notify({ format: response.type === 'error' ? 'unavailable' : 'empty' });
        return response;
    }
    if (source.locked || response.bodyUsed) {
        notify({ format: 'unavailable' });
        return response;
    }
    const stream = new ReadableStream({
        async pull(controller) {
            try {
                reader ??= source.getReader();
                const part = await reader.read();
                if (cancelled)
                    return;
                if (part.done) {
                    if (!notified) {
                        notify(summarize(captured.subarray(0, length), contentType, privacy));
                    }
                    controller.close();
                    release();
                }
                else {
                    if (!notified) {
                        if (part.value.byteLength >= MAX_BYTES - length)
                            notify({ format: 'truncated' });
                        else {
                            captured.set(part.value, length);
                            length += part.value.byteLength;
                        }
                    }
                    controller.enqueue(part.value);
                }
            }
            catch (error) {
                if (!cancelled) {
                    notify({ format: 'unavailable' });
                    controller.error(error);
                }
                release();
            }
        },
        async cancel(reason) {
            cancelled = true;
            notify({ format: 'unavailable' });
            try {
                reader ??= source.getReader();
                await reader.cancel(reason);
            }
            finally {
                release();
            }
        },
    }, { highWaterMark: 0 });
    const observed = new Response(stream, { status: response.status, statusText: response.statusText, headers: response.headers });
    Object.defineProperties(observed, {
        url: { value: response.url }, redirected: { value: response.redirected }, type: { value: response.type },
    });
    return observed;
}
