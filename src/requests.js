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

function formResult(status, data = null, error = null, httpStatus = null) {
    return { status, data, error, httpStatus };
}

async function readResponse(response) {
    const type = response.headers.get('content-type')?.toLowerCase() || '';
    const isJSON = /\/(?:json|[\w.+-]+\+json)(?:\s*;|$)/.test(type);
    const data = isJSON && response.status !== 204 && response.status !== 205
        ? await response.json()
        : null;
    if (!response.ok) return formResult('error', data, 'Request failed with status ' + response.status, response.status);
    if (!isJSON && response.status !== 204 && response.status !== 205) {
        return formResult('error', null, 'Expected a JSON response.', response.status);
    }
    return formResult('success', data, null, response.status);
}

export async function submitForm({ source, event, signal, window, getState, setState }, key, overrideMethod) {
    if (!(source instanceof window.HTMLFormElement)) throw new TypeError('submit-json must be declared on a form.');
    const submitter = event?.submitter;
    const method = (overrideMethod || submitter?.getAttribute('formmethod') || source.getAttribute('method') || 'POST').toUpperCase();
    if (!formMethods.has(method)) throw new SyntaxError('submit-json supports POST, PUT, PATCH and DELETE.');
    const action = submitter?.getAttribute('formaction') ?? source.getAttribute('action');
    const url = sameOriginURL(window, action || window.location.href, 'submit-json');
    const body = new window.FormData(source, submitter || undefined);
    const pending = formResult('loading');
    const update = result => {
        if (getState(key) === pending) setState(key, result);
    };
    const abort = () => update(formResult('idle'));
    signal.addEventListener('abort', abort, { once: true });
    setState(key, pending);
    try {
        const response = await requestJSON(window, url, signal, { method, body });
        let result;
        try {
            result = await readResponse(response);
        } catch {
            result = formResult('error', null, 'The server returned invalid JSON.', response.status);
        }
        if (!signal.aborted) update(result);
    } catch {
        if (!signal.aborted) update(formResult('error', null, 'The request could not be completed.'));
    } finally {
        signal.removeEventListener('abort', abort);
    }
}
