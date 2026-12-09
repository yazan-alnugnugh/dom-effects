import { attributeSelector, readAttribute } from './attributes.js';
import { parseCall } from './parser.js';

const refSelector = attributeSelector('fx-ref');

export function resolveTargets(root, source, event, selector) {
    const fixed = {
        self: source,
        parent: source.parentElement,
        next: source.nextElementSibling,
        previous: source.previousElementSibling,
        event: event?.target?.nodeType === 1 ? event.target : null,
    };
    if (Object.hasOwn(fixed, selector)) {
        const target = fixed[selector];
        return target && root.contains(target) ? [target] : [];
    }

    if (/^(?:find|closest|all|ref)\(/.test(selector)) {
        const { name, args } = parseCall(selector);
        if (args.length !== 1 || !args[0]) throw new SyntaxError('Expected one target selector.');
        const [query] = args;
        if (name === 'ref') {
            return [...root.querySelectorAll(refSelector)].filter(element => readAttribute(element, 'fx-ref') === query);
        }
        if (name === 'find') return [...source.querySelectorAll(query)];
        if (name === 'closest') {
            const match = source.closest(query);
            return match && root.contains(match) ? [match] : [];
        }
        return [...root.querySelectorAll(query)];
    }

    return [...root.querySelectorAll(selector)];
}
