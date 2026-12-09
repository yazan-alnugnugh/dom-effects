import { requireName } from './values.js';
import { splitTopLevel } from './parser.js';

export function parsePath(input) {
    const parts = String(input ?? '').split('.');
    if (parts.some(part => !/^[\w-]+$/.test(part))) throw new SyntaxError('Expected a property path.');
    return parts;
}

export function parseStatePath(input) {
    const [key, ...path] = parsePath(input);
    return { key: requireName(key), path };
}

export function parseAssignments(input) {
    return splitTopLevel(input, ';').filter(Boolean).map(expression => {
        const [key, value] = splitTopLevel(expression, ':', 2);
        if (!value) throw new SyntaxError('Expected a state key followed by a colon and a value.');
        return { key: requireName(key), value };
    });
}
