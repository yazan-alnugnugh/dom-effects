import { ownPath } from './values.js';
import { scopeAttribute } from './scopes.js';
import { parsePath, parseStatePath } from './state-expressions.js';

export const eachAttribute = 'fx-each';
export const keyAttribute = 'fx-key';

export function parseRepeat(input, key) {
    return { ...parseStatePath(input), keyPath: key?.trim() === '$item' ? [] : parsePath(key) };
}

export function bindRepeat(template, source, keyExpression, state, stateFor, scan, remove, report) {
    if (template.localName !== 'template' || !template.content) {
        throw new TypeError('fx-each requires a template element.');
    }
    if (template.content.children.length !== 1 || [...template.content.childNodes].some(node =>
        node.nodeType === 3 && node.textContent.trim())) {
        throw new SyntaxError('A repeated template must have exactly one root element.');
    }
    const { key, path, keyPath } = parseRepeat(source, keyExpression);
    let children = new Map();

    function update(value) {
        if (!template.parentNode) return;
        try {
            const items = ownPath(value, path) ?? [];
            if (!Array.isArray(items)) throw new TypeError('fx-each expects an array.');
            const next = new Map();
            for (const item of items) {
                const id = ownPath(item, keyPath);
                if ((typeof id !== 'string' || !id) && !Number.isFinite(id)) {
                    throw new TypeError('Each item needs a nonempty string or finite number key.');
                }
                if (next.has(id)) throw new Error('Duplicate fx-key: ' + id);
                next.set(id, { item, row: children.get(id)?.row });
            }

            const parent = template.parentNode;
            const doc = template.ownerDocument;
            const active = template.getRootNode().activeElement;
            const keepFocus = active && [...next.values()].some(({ row }) => row?.contains(active));
            const selection = keepFocus && typeof active.selectionStart === 'number'
                ? [active.selectionStart, active.selectionEnd, active.selectionDirection]
                : null;

            for (const [id, { row }] of children) {
                if (!next.has(id)) remove(row);
            }

            let cursor = template.nextSibling;
            let index = 0;
            for (const entry of next.values()) {
                const isNew = !entry.row;
                const row = entry.row ?? doc.importNode(template.content.firstElementChild, true);
                entry.row = row;
                if (isNew) row.setAttribute(scopeAttribute, '');
                const local = stateFor(row);
                local.setState('item', entry.item);
                local.setState('index', index++);
                if (row !== cursor) {
                    if (typeof parent.moveBefore === 'function' && row.parentNode === parent) {
                        parent.moveBefore(row, cursor);
                    } else {
                        parent.insertBefore(row, cursor);
                    }
                }
                cursor = row.nextSibling;
                if (isNew) scan(row);
            }
            children = next;
            if (keepFocus && active.isConnected && template.getRootNode().activeElement !== active) {
                active.focus({ preventScroll: true });
                if (selection) active.setSelectionRange(...selection);
            }
        } catch (error) {
            report(error);
        }
    }

    const unsubscribe = state.subscribe(key, update);
    update(state.getState(key));
    return () => {
        unsubscribe();
        for (const { row } of children.values()) remove(row);
    };
}
