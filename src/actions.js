import { requestJSON, sameOriginURL, submitForm, trackedRequest } from './requests.js';
import { parseTime } from './parser.js';
import { interrupted } from './effects.js';
import { compileExpression } from './expressions.js';
import { readValue, requireName } from './values.js';

const attrPattern = /^(?:aria-[a-z][\w-]*|data-[a-z][\w-]*|role|title|tabindex|hidden|disabled|readonly|required|open|inert)$/i;
const stylePattern = /^(?:--[\w-]+|[a-z][a-z-]*)$/;

export function safeAttribute(name) {
    if (!attrPattern.test(name || '') || /^data-fx(?:-|$)/i.test(name)) throw new SyntaxError('Unsupported attribute: ' + name);
    return name.toLowerCase();
}

export function writeAttribute(element, key, value) {
    const name = safeAttribute(key);
    if (value == null || (value === false && !name.startsWith('aria-'))) element.removeAttribute(name);
    else element.setAttribute(name, value === true && !name.startsWith('aria-') ? '' : String(value));
}

function tokens(items) {
    const result = items.flatMap(value => value.split(/\s+/)).filter(Boolean);
    if (!result.length) throw new SyntaxError('Expected at least one class name.');
    return result;
}

function valueAt(context, index) {
    const argument = context.args[index];
    if (argument === undefined) throw new SyntaxError('Missing action argument at position ' + (index + 1));
    return readValue(argument, context);
}

function evaluateArgument(context, index) {
    return compileExpression(context.rawArgs?.[index] ?? context.args[index])(context);
}

function delay(milliseconds, signal) {
    if (signal.aborted || milliseconds === 0) return;
    return new Promise(resolve => {
        const finish = () => {
            clearTimeout(timer);
            signal.removeEventListener('abort', finish);
            resolve();
        };
        const timer = setTimeout(finish, milliseconds);
        signal.addEventListener('abort', finish, { once: true });
    });
}

const display = value => value == null ? '' : String(value);

export const actions = new Map([
    ['show', ({ element }) => { element.hidden = false; }],
    ['hide', ({ element }) => { element.hidden = true; }],
    ['toggle', ({ element }) => { element.hidden = !element.hidden; }],
    ['add-class', ({ element, args }) => element.classList.add(...tokens(args))],
    ['remove-class', ({ element, args }) => element.classList.remove(...tokens(args))],
    ['toggle-class', ({ element, args }) => { for (const name of tokens(args)) element.classList.toggle(name); }],
    ['set-attr', context => writeAttribute(context.element, context.args[0], valueAt(context, 1))],
    ['remove-attr', ({ element, args }) => element.removeAttribute(safeAttribute(args[0]))],
    ['toggle-attr', ({ element, args }) => {
        const name = safeAttribute(args[0]);
        if (name.startsWith('aria-')) writeAttribute(element, name, element.getAttribute(name) !== 'true');
        else element.toggleAttribute(name);
    }],
    ['set-style', ({ element, args }) => {
        if (!stylePattern.test(args[0] || '') || args[1] === undefined) throw new SyntaxError('Expected a CSS property and value.');
        element.style.setProperty(args[0], args[1]);
    }],
    ['text', context => { context.element.textContent = display(valueAt(context, 0)); }],
    ['set-value', context => {
        if ('value' in context.element) context.element.value = display(valueAt(context, 0));
    }],
    ['focus', ({ element }) => element.focus?.()],
    ['blur', ({ element }) => element.blur?.()],
    ['check', ({ element }) => { if ('checked' in element) element.checked = true; }],
    ['uncheck', ({ element }) => { if ('checked' in element) element.checked = false; }],
    ['reset-form', ({ element }) => element.reset?.()],
    ['show-dialog', ({ element }) => { if (!element.open) element.showModal?.(); }],
    ['close-dialog', ({ element }) => { if (element.open) element.close?.(); }],
    ['scroll-to', ({ element, args, reduced }) => element.scrollIntoView?.({
        behavior: reduced() ? 'instant' : 'smooth', block: args[0] || 'start',
    })],
    ['wait', ({ args, signal }) => delay(parseTime(args[0], 0), signal)],
    ['cancel', ({ element, cancel }) => cancel(element)],
    ['emit', context => {
        const [name, detail] = context.args;
        if (!/^[a-zA-Z][\w:-]*$/.test(name || '')) throw new SyntaxError('Expected a custom event name.');
        const payload = detail?.startsWith('{') ? JSON.parse(detail) : detail === undefined ? null : valueAt(context, 1);
        context.emit(context.element, name, payload);
    }],
    ['set-state', context => context.setState(requireName(context.args[0]), valueAt(context, 1))],
    ['evaluate', context => evaluateArgument(context, 0) ?? null],
    ['assign', context => {
        const key = requireName(context.args[0]);
        const value = evaluateArgument(context, 1) ?? null;
        context.setState(key, value);
        return value;
    }],
    ['when', context => evaluateArgument(context, 0) ? undefined : interrupted],
    ['toggle-state', ({ args, getState, setState }) => {
        const name = requireName(args[0]);
        setState(name, !getState(name));
    }],
    ['increment', ({ args, getState, setState }) => {
        const name = requireName(args[0]);
        const number = Number(getState(name) ?? 0);
        const amount = Number(args[1] ?? 1);
        if (!Number.isFinite(number) || !Number.isFinite(amount) || !Number.isFinite(number + amount)) {
            throw new SyntaxError('Increment requires finite numbers.');
        }
        setState(name, number + amount);
    }],
    ['animate', ({ args, element, play }) => {
        const [property, from, to, ...timing] = args;
        if (!stylePattern.test(property || '') || from === undefined || to === undefined) {
            throw new SyntaxError('animate expects a CSS property, a start value, and an end value.');
        }
        const channel = property.startsWith('--') ? property : property.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
        return play(element, () => ({ channel, keyframes: [{ [channel]: from }, { [channel]: to }] }), timing);
    }],
    ['load-json', async context => {
        const url = sameOriginURL(context.window, valueAt(context, 0), 'load-json');
        const key = requireName(context.args[1]);
        const query = context.args.slice(3);
        if (query.length % 2 !== 0) throw new SyntaxError('Request query parameters require name/value pairs.');
        for (let index = 0; index < query.length; index += 2) {
            const name = query[index];
            if (!name) throw new SyntaxError('Expected a query parameter name.');
            const value = valueAt(context, index + 4);
            if (value == null) url.searchParams.delete(name);
            else url.searchParams.set(name, String(value));
        }
        const request = () => requestJSON(context.window, url, context.signal);
        if (context.args[2] !== undefined) {
            const statusKey = requireName(context.args[2]);
            if (key === statusKey) throw new SyntaxError('Use separate data and status keys for load-json.');
            return trackedRequest(context, statusKey, request, data => context.setState(key, data));
        }
        const response = await request();
        if (!response.ok) throw new Error('JSON request failed with status ' + response.status);
        const data = await response.json();
        if (context.signal.aborted) return interrupted;
        context.setState(key, data);
        return data;
    }],
    ['submit-json', context => submitForm(context, requireName(context.args[0]), context.args[1])],
    ['copy-text', async context => {
        const value = context.args.length ? display(valueAt(context, 0)) : context.element.textContent;
        if (!context.window.navigator.clipboard) throw new Error('Clipboard access requires a supported secure context.');
        await context.window.navigator.clipboard.writeText(value);
    }],
]);

export const stateActions = new Set([
    'set-state', 'evaluate', 'assign', 'when', 'toggle-state', 'increment', 'wait', 'load-json', 'submit-json',
]);
