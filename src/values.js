export function requireName(name) {
    if (!/^[a-zA-Z][\w-]*$/.test(name || '')) throw new SyntaxError('Expected a state key.');
    return name;
}

export function scalar(value) {
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (value === 'null') return null;
    if (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
    return value;
}

export function ownPath(value, path) {
    for (const key of path) {
        if (value == null || typeof value !== 'object' || !Object.hasOwn(value, key)) return undefined;
        value = value[key];
    }
    return value;
}

export function readValue(expression, { event, source, getState, result }) {
    if (expression === '$value') return event?.target?.value ?? source?.value ?? '';
    if (expression === '$checked') return event?.target?.checked ?? source?.checked ?? false;
    if (expression === '$key') return event?.key ?? '';
    if (expression.startsWith('$state.')) {
        const [key, ...path] = expression.slice(7).split('.');
        return ownPath(getState(requireName(key)), path);
    }
    if (expression === '$detail') return event?.detail;
    if (expression.startsWith('$detail.')) return ownPath(event?.detail, expression.slice(8).split('.'));
    if (expression === '$result') return result;
    if (expression.startsWith('$result.')) return ownPath(result, expression.slice(8).split('.'));
    return scalar(expression);
}
