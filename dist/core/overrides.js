import { ProtocolConversionError } from './json.js';
// Match the host boundary, including sensitive suffixes inside SDK-family names.
const IDENTITY_HEADER = /^(user-agent|originator|anthropic-(version|beta|client)|x-app|x-stainless-[a-z-]+|x-(claude-code-session-id|client-request-id|codex-[a-z-]+)|session_id|openai-client|x-goog-[a-z-]+|client-metadata)$/i;
// Custom headers: any RFC 7230 token not in the identity allow-list, not transport-reserved,
// and not a credential-suffixed private name.
const CUSTOM_HEADER = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const RESERVED_HEADER = /^(host|accept|content-type|content-length|content-encoding|connection|transfer-encoding|upgrade|expect|te)$/i;
const PRIVATE_HEADER = /(?:^|[-_])(auth(?:orization|entication)?|api[-_]?key|token|credential|secret|password|cookie|account(?:[-_]?id)?|device(?:[-_]?id)?)(?:$|[-_])/i;
const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const RUNTIME_VERSION = /^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const TOKEN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
// Host-private IDs persist across client switches; Codex does not consume them.
const COMMON = new Set(['version', 'extraHeaders', 'accountId', 'deviceId']);
const CLAUDE = new Set(['runtimeVersion', 'sdkVersion', 'beta', 'identity', 'metadataFormat']);
const CODEX = new Set(['originator', 'instructions', 'maxOutputTokens', 'osVersion', 'terminal']);
const ANTI = new Set(['os', 'arch', 'cl', 'thinking', 'projectId', 'xClient', 'aim', 'path', 'format', 'maxOutputTokens']);
function record(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function fail(field) {
    throw new ProtocolConversionError('INVALID_PROFILE_OVERRIDES', 'invalid or inactive structured override: ' + field);
}
export function isIdentityHeader(name, profileId) {
    return IDENTITY_HEADER.test(name) || ((profileId === 'codex-tui/0.178.0' || profileId === 'codex-tui/0.179.0') && /^(session-id|thread-id|accept-encoding|x-openai-internal-codex-responses-lite)$/i.test(name));
}
export function isPrivateHeader(name) { return PRIVATE_HEADER.test(name); }
export function extraEntries(value) {
    if (!record(value) || Object.keys(value).length > 64)
        throw new ProtocolConversionError('INVALID_EXTRA_HEADERS', 'identity extraHeaders must be a bounded string record');
    const entries = [];
    for (const [name, val] of Object.entries(value)) {
        if (isPrivateHeader(name))
            throw new ProtocolConversionError('PRIVATE_OVERRIDE_HEADER', 'private fields belong to the configured provider, not extraHeaders: ' + name);
        if (typeof val !== 'string' || val.length > 4096 || /[\r\n\0]/.test(val) || val.trim() !== val)
            throw new ProtocolConversionError('INVALID_EXTRA_HEADERS', 'invalid extraHeader: ' + name);
        if (!isIdentityHeader(name) && (!CUSTOM_HEADER.test(name) || RESERVED_HEADER.test(name)))
            throw new ProtocolConversionError('INVALID_EXTRA_HEADERS', 'unknown or reserved extraHeader: ' + name);
        entries.push([name, val]);
    }
    return entries;
}
/** Independent core callers receive the same bounds as the host plus profile semantics. */
export function validateProfileOverrides(value, client) {
    if (value === undefined)
        return;
    if (!record(value))
        throw new ProtocolConversionError('INVALID_PROFILE_OVERRIDES', 'overrides must be an object');
    const specific = client === 'claude-code' ? CLAUDE : client === 'codex' ? CODEX : ANTI;
    for (const [key, val] of Object.entries(value)) {
        if (!COMMON.has(key) && !specific.has(key))
            fail(key);
        if (key === 'extraHeaders') {
            extraEntries(val);
            continue;
        }
        if (key === 'beta') {
            if (!Array.isArray(val) || val.length > 64 || val.some(v => typeof v !== 'string' || !v.length || v.length > 200 || !TOKEN.test(v)) || new Set(val).size !== val.length)
                fail(key);
            continue;
        }
        if (key === 'metadataFormat') {
            if (val !== 'legacy' && val !== 'json')
                fail(key);
            continue;
        }
        if (key === 'thinking') {
            if (!['off', 'minimal', 'low', 'medium', 'high', 'xhigh'].includes(String(val)))
                fail(key);
            continue;
        }
        if (key === 'format') {
            if (val !== 'cloudcode' && val !== 'gemini')
                fail(key);
            continue;
        }
        if (key === 'maxOutputTokens') {
            if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > 262144)
                fail(key);
            continue;
        }
        if (key === 'path') {
            if (typeof val !== 'string' || !val.length || val.length > 2048 || /\s/.test(val))
                fail(key);
            if (!(val.startsWith('/') || /^https?:\/\//i.test(val)))
                fail(key);
            continue;
        }
        const max = key === 'instructions' ? 250000 : 4096;
        if (typeof val !== 'string' || !val.trim().length || val.length > max)
            fail(key);
        if ((key === 'version' || key === 'sdkVersion') && (val.length > 120 || !VERSION.test(val)))
            fail(key);
        if (key === 'runtimeVersion' && (val.length > 120 || !RUNTIME_VERSION.test(val)))
            fail(key);
        if (key === 'originator' && (val.length > 120 || !TOKEN.test(val)))
            fail(key);
        if ((key === 'osVersion' || key === 'terminal') && (val.length > 200 || /[\r\n\0]/.test(val)))
            fail(key);
        if ((key === 'cl' || key === 'aim' || key === 'projectId') && (val.length > 120 || !TOKEN.test(val)))
            fail(key);
    }
}
/** Extra headers assert canonical values; structured fields own fingerprint changes. */
export function assertCanonicalExtraHeaders(canonical, value, profileId) {
    for (const [name, val] of extraEntries(value)) {
        // Only allow-listed identity names assert canonical values; non-allow-listed
        // custom headers are applied verbatim by the transport and skipped here.
        if (!isIdentityHeader(name, profileId))
            continue;
        const expected = canonical.get(name);
        if (expected === null)
            throw new ProtocolConversionError('UNSUPPORTED_IDENTITY_HEADER', 'profile does not generate identity header: ' + name);
        if (val !== expected)
            throw new ProtocolConversionError('INCONSISTENT_PROFILE_HEADER', 'extraHeader conflicts with the resolved structured profile: ' + name);
    }
}
