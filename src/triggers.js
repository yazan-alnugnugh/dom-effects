import { parseTime } from './parser.js';
import { requireName, scalar } from './actions.js';

const flags = new Set(['self', 'outside', 'capture', 'once', 'prevent', 'stop', 'trusted', 'ctrl', 'alt', 'shift', 'meta']);
const modifiersWithArguments = new Set(['key', 'button', 'debounce', 'throttle', 'when', 'state']);

export function compileTrigger(rule) {
    const modifiers = new Map();
    for (const { name, args } of rule.modifiers) {
        if (modifiers.has(name) || (!flags.has(name) && !modifiersWithArguments.has(name))) {
            throw new SyntaxError('Unknown or repeated event modifier: ' + name);
        }
        if ((flags.has(name) && args.length) || (modifiersWithArguments.has(name) && !args.length)) {
            throw new SyntaxError('Invalid arguments for event modifier: ' + name);
        }

        if (name === 'state') {
            requireName(args[0]);
            if (args.length > 2) throw new SyntaxError('state expects a key and optional value.');
        } else if (!flags.has(name) && name !== 'key' && args.length !== 1) {
            throw new SyntaxError(name + ' expects one argument.');
        }

        modifiers.set(name, args);
    }
    if (modifiers.has('outside') && (modifiers.has('self') || rule.scope !== 'self')) {
        throw new SyntaxError('outside is only available for element events without self.');
    }

    return {
        modifiers,
        debounce: parseTime(modifiers.get('debounce')?.[0]),
        throttle: parseTime(modifiers.get('throttle')?.[0]),
    };
}

export function matchesEvent(modifiers, source, event, state) {
    for (const name of ['ctrl', 'alt', 'shift', 'meta']) {
        if (modifiers.has(name) && !event?.[name + 'Key']) return false;
    }
    if (modifiers.has('trusted') && !event?.isTrusted) return false;
    if (modifiers.has('self') && event?.target !== source) return false;
    if (modifiers.has('outside') && (!event?.composedPath || event.composedPath().includes(source))) return false;
    const keys = modifiers.get('key');
    if (keys && !keys.some(key => (key === 'Space' ? ' ' : key) === event?.key)) return false;
    const button = modifiers.get('button');
    if (button && Number(button[0]) !== event?.button) return false;

    const condition = modifiers.get('when');
    if (condition && !source.matches(condition[0])) return false;
    const expected = modifiers.get('state');
    if (expected) {
        const value = state(expected[0]);
        if (expected.length > 1 ? !Object.is(value, scalar(expected[1])) : !value) return false;
    }
    return true;
}

export function listen(target, event, callback, capture = false) {
    target.addEventListener(event, callback, capture);
    return () => target.removeEventListener(event, callback, capture);
}
