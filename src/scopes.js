import { attributeSelector } from './attributes.js';
import { createState } from './bindings.js';

export const scopeAttribute = 'fx-scope';
const scopeSelector = attributeSelector(scopeAttribute);

export function createScopes(root, defaults, report) {
    const shared = createState(defaults, report);
    const locals = new WeakMap();

    function boundaryFor(element) {
        const scope = element?.closest(scopeSelector);
        return scope && root.contains(scope) ? scope : null;
    }

    function stateFor(boundary) {
        if (!boundary) return shared;
        let local = locals.get(boundary);
        if (!local) {
            local = createState(undefined, report);
            locals.set(boundary, local);
        }
        return local;
    }

    return { shared, boundaryFor, stateFor };
}
