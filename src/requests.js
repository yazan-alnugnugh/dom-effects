import { interrupted } from './effects.js';

export const formMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function sameOriginURL(window, value, action) {
    const url = new window.URL(String(value), window.document.baseURI);
    if (url.origin !== window.location.origin || !['http:', 'https:'].includes(url.protocol)) {
        throw new Error(action + ' accepts same-origin HTTP or HTTPS URLs.');
    }
    return url;
}

export function requestJSON(window, url, signal, options = {}) {
    return window.fetch(url, {
        ...options,
        credentials: 'same-origin',
        redirect: 'error',
        signal,
        headers: { Accept: 'application/json' },
    });
}

function result(status, data = null, error = null, httpStatus = null) {
    return { status, data, error, httpStatus };
}

async function readResponse(response) {
    const type = response.headers.get('content-type')?.toLowerCase() || '';
    const isJSON = /\/(?:json|[\w.+-]+\+json)(?:\s*;|$)/.test(type);
    const empty = response.status === 204 || response.status === 205;
    let data = null;
    if (isJSON && !empty) {
        try {
            data = await response.json();
        } catch {
            return result('error', null, 'The server returned invalid JSON.', response.status);
        }
    }
    if (!response.ok) return result('error', data, 'Request failed with status ' + response.status, response.status);
    if (!isJSON && !empty) return result('error', null, 'Expected a JSON response.', response.status);
    return result('success', data, null, response.status);
}

export async function trackedRequest(context, key, request, onSuccess) {
    const { getState, setState, signal } = context;
    if (signal.aborted) return interrupted;
    const pending = result('loading');
    const update = value => {
        if (getState(key) === pending) setState(key, value);
    };
    const abort = () => update(result('idle'));
    signal.addEventListener('abort', abort, { once: true });
    try {
        setState(key, pending);
        let next;
        try {
            next = await readResponse(await request());
        } catch {
            next = result('error', null, 'The request could not be completed.');
        }
        if (signal.aborted || getState(key) !== pending) return interrupted;
        if (next.status === 'success') onSuccess?.(next.data);
        update(next);
        return onSuccess && next.status !== 'success' ? interrupted : next;
    } finally {
        signal.removeEventListener('abort', abort);
    }
}

export function submitForm(context, key, overrideMethod) {
    const { source, event, signal, window } = context;
    if (!(source instanceof window.HTMLFormElement)) throw new TypeError('submit-json must be declared on a form.');
    const submitter = event?.submitter;
    const method = (overrideMethod || submitter?.getAttribute('formmethod') || source.getAttribute('method') || 'POST').toUpperCase();
    if (!formMethods.has(method)) throw new SyntaxError('submit-json supports POST, PUT, PATCH and DELETE.');
    const action = submitter?.getAttribute('formaction') ?? source.getAttribute('action');
    const url = sameOriginURL(window, action || window.location.href, 'submit-json');
    const body = new window.FormData(source, submitter || undefined);
    return trackedRequest(context, key, () => requestJSON(window, url, signal, { method, body }));
}
