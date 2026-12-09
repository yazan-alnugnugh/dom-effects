const namePattern = /^[a-zA-Z][\w:-]*$/;
const numericPattern = /^(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)?$/;

function syntax(message) {
    return new SyntaxError(message);
}

export function splitTopLevel(source, delimiter, limit = Infinity) {
    const pieces = [];
    let quote = '';
    const delimiters = [];
    const closing = { '(': ')', '[': ']', '{': '}' };
    let start = 0;

    for (let i = 0; i < source.length; i++) {
        const char = source[i];
        if (char === '\\') {
            i++;
            continue;
        }
        if (quote) {
            if (char === quote) quote = '';
            continue;
        }
        if (char === "'" || char === '"') {
            quote = char;
            continue;
        }
        if (Object.hasOwn(closing, char)) delimiters.push(closing[char]);
        if ([')', ']', '}'].includes(char) && delimiters.pop() !== char) {
            throw syntax('Unexpected closing delimiter.');
        }
        if (!delimiters.length && pieces.length < limit - 1 && source.startsWith(delimiter, i)) {
            pieces.push(source.slice(start, i).trim());
            i += delimiter.length - 1;
            start = i + 1;
        }
    }

    if (delimiters.length || quote) throw syntax('Unclosed expression or quoted value.');
    pieces.push(source.slice(start).trim());
    return pieces;
}

function argument(value) {
    if (value.startsWith('"') && value.endsWith('"')) {
        return value.slice(1, -1).replace(/\\(["\\])/g, '$1');
    }
    if (value.startsWith("'") && value.endsWith("'")) {
        return value.slice(1, -1).replace(/\\(['\\])/g, '$1');
    }
    return value;
}

export function parseCall(source, { raw = false, retainRaw = false } = {}) {
    const match = /^([a-zA-Z][\w:-]*)(?:\(([\s\S]*)\))?$/.exec(source.trim());
    if (!match) throw syntax('Invalid call: ' + source);
    const inputs = match[2]?.trim() ? splitTopLevel(match[2], ',') : [];
    return {
        name: match[1],
        args: raw ? inputs : inputs.map(argument),
        ...(retainRaw && { rawArgs: inputs }),
    };
}

export function parseTime(value, fallback = 0) {
    if (value === undefined) return fallback;
    if (!numericPattern.test(String(value))) throw syntax('Invalid time: ' + value);
    const number = parseFloat(value);
    const milliseconds = String(value).endsWith('ms') ? number : number * 1000;
    if (!Number.isFinite(milliseconds) || milliseconds > 2_147_483_647) {
        throw syntax('Time is outside the supported range: ' + value);
    }
    return milliseconds;
}

function parseTrigger(input) {
    const parts = splitTopLevel(input, '.');
    const scope = ['window', 'document'].includes(parts[0]) && parts.length > 1 ? parts.shift() : 'self';
    const event = parseCall(parts.shift() || '');
    if (event.args.length) throw syntax('Event names cannot have arguments.');
    return { event: event.name, scope, modifiers: parts.map(parseCall) };
}

function parseRule(input) {
    const [expression, target = 'self'] = splitTopLevel(input, '->', 2);
    const sections = splitTopLevel(expression, ':');
    const actions = sections.pop();
    const trigger = sections.join(':');
    if (!actions || !target) throw syntax('Expected an event, actions, and a valid target.');
    return {
        ...parseTrigger(trigger),
        target,
        stages: splitTopLevel(actions, '|').map(stage =>
            splitTopLevel(stage, ',').map(call => parseCall(call, { retainRaw: true }))),
        input,
    };
}

export function parseRules(input = '') {
    const rules = [];
    const errors = [];
    let expressions;
    try {
        expressions = splitTopLevel(input, ';');
    } catch (error) {
        return { rules, errors: [{ input, error }] };
    }

    for (const expression of expressions.filter(Boolean)) {
        try {
            rules.push(parseRule(expression));
        } catch (error) {
            errors.push({ input: expression, error });
        }
    }
    return { rules, errors };
}

export function parseClassRule(token, effects) {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const scope = ['window', 'document'].includes(parts[0]) ? parts.shift() : 'self';
    const event = parts.shift();
    if (!namePattern.test(event || '')) return null;

    for (let length = parts.length; length > 0; length--) {
        const name = parts.slice(0, length).join('-');
        if (!effects.has(name)) continue;
        const timing = parts.slice(length).join('.');
        if (timing && !numericPattern.test(timing)) return null;
        return {
            event, scope, target: 'self', modifiers: [], input: token,
            stages: [[{ name, args: timing ? [timing] : [] }]],
            prime: scope === 'self' && event === 'hover' && name === 'fade-in',
        };
    }
    return null;
}
