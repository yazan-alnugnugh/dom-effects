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

function bindingFrom(input, element) {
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
        apply(value) {
            const result = ownPath(value, path);
            writer(element, condition.args.length ? Object.is(result, scalar(condition.args[0])) : result, parameter);
        },
    };
}

export function createState(defaults, report) {
    const values = new Map(Object.entries(defaults || {}));
    const subscriptions = new Map();

    function setState(key, value) {
        requireName(key);
        if (values.has(key) && Object.is(values.get(key), value)) return;
        values.set(key, value);
        for (const binding of subscriptions.get(key) || []) binding.apply(value);
    }

    function seed(element, json) {
        if (!json) return;
        try {
            const items = JSON.parse(json);
            if (!items || typeof items !== 'object' || Array.isArray(items)) {
                throw new SyntaxError('Expected a JSON object in data-fx-state.');
            }
            for (const [key, value] of Object.entries(items)) {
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
                    const binding = bindingFrom(expression, element);
                    const listeners = subscriptions.get(binding.key) || new Set();
                    binding.apply(values.get(binding.key));
                    listeners.add(binding);
                    subscriptions.set(binding.key, listeners);
                    registered.push(binding);
                } catch (error) {
                    report(error, element, expression);
                }
            }
        } catch (error) {
            report(error, element, expressions);
        }

        return () => {
            for (const binding of registered) {
                const listeners = subscriptions.get(binding.key);
                listeners.delete(binding);
                if (!listeners.size) subscriptions.delete(binding.key);
            }
        };
    }

    return { getState: key => values.get(key), setState, seed, bind };
}
