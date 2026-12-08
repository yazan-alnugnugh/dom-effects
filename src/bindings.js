import { parseCall, splitTopLevel } from './parser.js';
import { ownPath, requireName, safeAttribute, scalar, writeAttribute } from './actions.js';

const text = value => value == null ? '' : String(value);
const requirePathPart = value => /^[\w-]+$/.test(value);

const writers = new Map([
    ['text', (element, value) => {
        const content = text(value);
        if (element.textContent !== content) element.textContent = content;
    }],
    ['value', (element, value) => {
        const content = text(value);
        if ('value' in element && element.value !== content) element.value = content;
    }],
    ['checked', (element, value) => { if ('checked' in element) element.checked = Boolean(value); }],
    ['disabled', (element, value) => { if ('disabled' in element) element.disabled = Boolean(value); }],
    ['visible', (element, value) => { element.hidden = !value; }],
    ['class', (element, value, token) => element.classList.toggle(token, Boolean(value))],
    ['attr', (element, value, name) => writeAttribute(element, name, value)],
]);

export function parseBinding(input) {
    const [destination, source] = splitTopLevel(input, ':', 2);
    const output = parseCall(destination);
    const reference = /^([a-zA-Z][\w.-]*)(?:\(([\s\S]*)\))?$/.exec(source || '');
    if (!reference) throw new SyntaxError('Expected a state reference.');
    const [name, ...path] = reference[1].split('.');
    if (path.some(part => !requirePathPart(part))) throw new SyntaxError('Invalid state property path.');
    const condition = parseCall(name + (reference[2] === undefined ? '' : '(' + reference[2] + ')'));
    const writer = writers.get(output.name);
    if (!writer || condition.args.length > 1) throw new SyntaxError('Invalid state binding: ' + input);
    const key = requireName(condition.name);
    const [parameter] = output.args;
    if (output.name === 'class' && (!parameter || /\s/.test(parameter))) {
        throw new SyntaxError('Class bindings require one class name.');
    }
    if (output.name === 'attr') safeAttribute(parameter);

    return {
        key,
        apply(element, value) {
            const result = ownPath(value, path);
            writer(element, condition.args.length ? Object.is(result, scalar(condition.args[0])) : result, parameter);
        },
    };
}

export function parseStateDefaults(json) {
    const items = JSON.parse(json);
    if (!items || typeof items !== 'object' || Array.isArray(items)) {
        throw new SyntaxError('Expected a JSON object in data-fx-state.');
    }
    return items;
}

export function createState(defaults, report) {
    const values = new Map(Object.entries(defaults || {}));
    const subscriptions = new Map();

    function setState(key, value) {
        requireName(key);
        if (values.has(key) && Object.is(values.get(key), value)) return;
        values.set(key, value);
        for (const apply of subscriptions.get(key) || []) apply(value);
    }

    function seed(element, json) {
        if (!json) return;
        try {
            for (const [key, value] of Object.entries(parseStateDefaults(json))) {
                if (!values.has(key)) setState(key, value);
            }
        } catch (error) {
            report(error, element, json);
        }
    }

    function bind(element, expressions) {
        const registered = [];
        try {
            for (const expression of splitTopLevel(expressions || '', ';').filter(Boolean)) {
                try {
                    const { key, apply: write } = parseBinding(expression);
                    const apply = value => write(element, value);
                    const listeners = subscriptions.get(key) || new Set();
                    apply(values.get(key));
                    listeners.add(apply);
                    subscriptions.set(key, listeners);
                    registered.push({ key, apply });
                } catch (error) {
                    report(error, element, expression);
                }
            }
        } catch (error) {
            report(error, element, expressions);
        }

        return () => {
            for (const { key, apply } of registered) {
                const listeners = subscriptions.get(key);
                listeners.delete(apply);
                if (!listeners.size) subscriptions.delete(key);
            }
        };
    }

    return { getState: key => values.get(key), setState, seed, bind };
}
