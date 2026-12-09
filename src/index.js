import { attributeNames, attributeSelector, readAttribute } from './attributes.js';
import { actions as builtInActions, stateActions } from './actions.js';
import { createComputations } from './computations.js';
import { bindRepeat, eachAttribute, keyAttribute } from './repeat.js';
import { createStateLinks, persistAttribute, urlAttribute } from './state-links.js';
import { createScopes, scopeAttribute } from './scopes.js';
import { createAnimations, effects as builtInEffects, interrupted } from './effects.js';
import { parseClassRule, parseRules } from './parser.js';
import { resolveTargets } from './targets.js';
import { compileTrigger, listen, matchesEvent } from './triggers.js';

const computeAttribute = 'fx-compute';
const stateDeclarations = [computeAttribute, urlAttribute, persistAttribute, eachAttribute];
const ruleAttributes = ['fx', 'fx-bind', 'fx-state', ...stateDeclarations];
const scopeAttributes = attributeNames(scopeAttribute);
const selectors = '[class*="."], ' + attributeSelector(...ruleAttributes);

export function createEffects(root = document, options = {}) {
    const doc = root.nodeType === 9 ? root : root.ownerDocument;
    const window = doc?.defaultView;
    if (!window || !root.querySelectorAll) throw new TypeError('Use a Document, Element, or ShadowRoot.');

    const actions = new Map(builtInActions);
    const effects = new Map(builtInEffects);
    const records = new Map();
    const viewEntries = new Map();
    const resizeEntries = new Map();
    const chains = new WeakMap();
    let destroyed = false;

    function report(error, element, rule) {
        if (options.onError) options.onError({ error, element, rule });
        else console.warn('[DOM Effects]', error.message, rule, element);
    }

    const { shared, boundaryFor, stateFor } = createScopes(root, options.state, report);
    const animations = createAnimations(window, options.respectReducedMotion !== false);
    const bindComputations = createComputations();
    const { bindURL, bindStorage } = createStateLinks(window);

    function removeRow(row) {
        for (const element of row.querySelectorAll(selectors)) removeRecord(element);
        removeRecord(row);
        row.remove();
    }

    const declarationBinders = new Map([
        [computeAttribute, (element, value, state, onError) => bindComputations(state, value, onError)],
        [urlAttribute, (element, value, state, onError) => bindURL(state, value, onError)],
        [persistAttribute, (element, value, state, onError) => bindStorage(state, value, onError)],
        [eachAttribute, (element, value, state, onError) =>
            bindRepeat(element, value, readAttribute(element, keyAttribute), state, stateFor, scan, removeRow, onError)],
    ]);

    function stateForElement(element) {
        if (element === undefined) return shared;
        if (element?.nodeType !== 1 || !root.contains(element)) {
            throw new TypeError('Expected an element inside the mounted root.');
        }
        return stateFor(boundaryFor(element));
    }

    function emit(element, name, detail, chain) {
        const event = new window.CustomEvent(name, { detail, bubbles: true, composed: true });
        chains.set(event, chain);
        element.dispatchEvent(event);
    }

    async function run(source, rule, event, signal, chain, boundary, state) {
        const { getState, setState } = state;
        let result;
        for (const stage of rule.stages) {
            if (signal.aborted || !root.contains(source) || boundaryFor(source) !== boundary) return;
            const targets = resolveTargets(boundary || root, source, event, rule.target)
                .filter(element => boundaryFor(element) === boundary);
            const results = await Promise.all(stage.map(async ({ name, args, rawArgs }) => {
                if (signal.aborted) return;
                const action = actions.get(name);
                const effect = effects.get(name);
                if (!action && !effect) throw new SyntaxError('Unknown action or effect: ' + name);

                const elements = stateActions.has(name) ? [source] : targets;
                return Promise.all(elements.map(element => {
                    if (effect) return animations.play(element, effect, args, signal);
                    return action({
                        element, source, args, rawArgs, result, event, signal, window, getState, setState,
                        emit: (target, type, detail) => emit(target, type, detail, chain),
                        cancel: animations.cancel, reduced: animations.reduced,
                        play: (target, definition, timing) => animations.play(target, definition, timing, signal),
                    });
                }));
            }));
            const values = results.flat().filter(value => value !== undefined);
            if (signal.aborted || values.includes(interrupted)) return;
            if (values.length) result = values.length === 1 ? values[0] : values;
        }
    }

    const intersection = window.IntersectionObserver ? new window.IntersectionObserver(entries => {
        for (const entry of entries) {
            const record = viewEntries.get(entry.target);
            if (!record || record.inside === entry.isIntersecting) continue;
            const previous = record.inside;
            record.inside = entry.isIntersecting;
            if (previous === undefined && !entry.isIntersecting) continue;
            const event = {
                type: entry.isIntersecting ? 'enter-view' : 'leave-view',
                target: entry.target,
                detail: { ratio: entry.intersectionRatio, visible: entry.isIntersecting },
            };
            for (const subscription of record.listeners) {
                if (subscription.event === event.type) subscription.callback(event);
            }
        }
    }) : null;

    const resize = window.ResizeObserver ? new window.ResizeObserver(entries => {
        for (const entry of entries) {
            const { width, height } = entry.contentRect;
            const event = { type: 'resize-element', target: entry.target, detail: { width, height } };
            for (const listener of resizeEntries.get(entry.target) || []) listener(event);
        }
    }) : null;

    function observeView(source, event, callback) {
        if (!intersection) return () => {};
        const record = viewEntries.get(source) || { inside: undefined, listeners: new Set() };
        const subscription = { event, callback };
        record.listeners.add(subscription);
        viewEntries.set(source, record);
        intersection.observe(source);
        return () => {
            record.listeners.delete(subscription);
            if (!record.listeners.size) {
                intersection.unobserve(source);
                viewEntries.delete(source);
            }
        };
    }

    function observeResize(source, callback) {
        if (!resize) return () => {};
        const callbacks = resizeEntries.get(source) || new Set();
        callbacks.add(callback);
        resizeEntries.set(source, callbacks);
        resize.observe(source);
        return () => {
            callbacks.delete(callback);
            if (!callbacks.size) {
                resize.unobserve(source);
                resizeEntries.delete(source);
            }
        };
    }

    function bindRule(source, rule, boundary, state) {
        const { modifiers, debounce, throttle } = compileTrigger(rule);
        const identity = {};
        let timer;
        let controller;
        let started = false;
        let disposed = false;
        let lastStart = -Infinity;

        function start(event, chain) {
            if (disposed || (!root.contains(source)) || (started && modifiers.has('once'))) return;
            const now = window.performance.now();
            if (now - lastStart < throttle) return;

            lastStart = now;
            started = true;
            controller?.abort();
            const operation = new window.AbortController();
            controller = operation;
            run(source, rule, event, operation.signal, new Set([...chain, identity]), boundary, state).catch(error => {
                if (!operation.signal.aborted) {
                    operation.abort();
                    report(error, source, rule.input);
                }
            });
        }

        function handler(event) {
            if (disposed || !root.contains(source) || boundaryFor(source) !== boundary
                || (started && modifiers.has('once'))) return;
            const chain = chains.get(event) || new Set();
            if (chain.has(identity) || chain.size >= 32) return;
            try {
                if (!matchesEvent(modifiers, source, event, state.getState)) return;
                if (modifiers.has('prevent')) event?.preventDefault?.();
                if (modifiers.has('stop')) event?.stopPropagation?.();
                if (debounce) {
                    clearTimeout(timer);
                    timer = setTimeout(() => start(event, chain), debounce);
                } else {
                    start(event, chain);
                }
            } catch (error) {
                report(error, source, rule.input);
            }
        }

        const { event, scope } = rule;
        const cleanups = [];
        if (scope === 'self' && event === 'init') {
            queueMicrotask(() => handler(null));
        } else if (scope === 'self' && (event === 'enter-view' || event === 'leave-view')) {
            cleanups.push(observeView(source, event, handler));
        } else if (scope === 'self' && event === 'resize-element') {
            cleanups.push(observeResize(source, handler));
        } else if (scope === 'self' && (event === 'hover' || event === 'hover-out')) {
            const hoverIn = event === 'hover';
            cleanups.push(listen(source, hoverIn ? 'pointerenter' : 'pointerleave', handler));
            cleanups.push(listen(source, hoverIn ? 'focusin' : 'focusout', nativeEvent => {
                if (!source.contains(nativeEvent.relatedTarget)) handler(nativeEvent);
            }));
        } else {
            const outside = modifiers.has('outside');
            const target = outside ? source.getRootNode() : scope === 'window' ? window : scope === 'document' ? doc : source;
            cleanups.push(listen(target, event, handler, outside || modifiers.has('capture')));
        }

        return () => {
            disposed = true;
            clearTimeout(timer);
            controller?.abort();
            cleanups.forEach(cleanup => cleanup());
        };
    }

    function removeRecord(element) {
        const record = records.get(element);
        if (!record) return;
        records.delete(element);
        record.cleanRules.forEach(cleanup => cleanup());
        record.cleanBindings();
        for (const entry of record.declarations.values()) entry.cleanup?.();
        animations.releasePrime(element);
    }

    function sync(element) {
        const attribute = readAttribute(element, 'fx') || '';
        const bindings = readAttribute(element, 'fx-bind') || '';
        const defaults = readAttribute(element, 'fx-state') || '';
        const classRules = [...element.classList]
            .map(token => parseClassRule(token, effects))
            .filter(Boolean);
        const signature = JSON.stringify([attribute, ...classRules.map(rule => rule.input)]);
        const existing = records.get(element);
        const boundary = boundaryFor(element);
        const state = stateFor(boundary);
        const hasDeclarations = stateDeclarations.some(name => readAttribute(element, name) !== null);
        if (!attribute && !bindings && !defaults && !classRules.length && !hasDeclarations) {
            removeRecord(element);
            return;
        }

        const changedScope = existing?.boundary !== boundary;
        if (changedScope || existing?.defaults !== defaults) state.seed(element, defaults);
        const record = existing || { cleanRules: [], cleanBindings: () => {}, declarations: new Map() };
        records.set(element, record);
        record.defaults = defaults;
        record.boundary = boundary;

        for (const [name, bind] of declarationBinders) {
            const value = readAttribute(element, name);
            const extra = name === eachAttribute ? readAttribute(element, keyAttribute) : null;
            const parent = name === eachAttribute ? element.parentNode : null;
            const previous = record.declarations.get(name);
            if (!previous && value === null) continue;
            if (!changedScope && previous?.value === value && previous.extra === extra && previous.parent === parent) continue;

            previous?.cleanup?.();
            record.declarations.delete(name);
            if (value === null) continue;

            const onError = error => report(error, element, name + '=' + value);
            try {
                record.declarations.set(name, { value, extra, parent, cleanup: bind(element, value, state, onError) });
            } catch (error) {
                onError(error);
            }
        }

        if (changedScope || record.bindings !== bindings) {
            record.cleanBindings();
            record.bindings = bindings;
            record.cleanBindings = state.bind(element, bindings);
        }

        if (changedScope || record.signature !== signature) {
            record.cleanRules.forEach(cleanup => cleanup());
            record.cleanRules = [];
            record.signature = signature;
            const { rules, errors } = parseRules(attribute);
            errors.forEach(({ input, error }) => report(error, element, input));

            if (classRules.some(rule => rule.prime)) animations.prime(element);
            else animations.releasePrime(element);
            for (const rule of [...classRules, ...rules]) {
                try {
                    record.cleanRules.push(bindRule(element, rule, boundary, state));
                } catch (error) {
                    report(error, element, rule.input);
                }
            }
        }
    }

    function scan(branch) {
        if (branch.nodeType === 1 && (records.has(branch) || branch.matches(selectors))) sync(branch);
        for (const element of branch.querySelectorAll(selectors)) {
            if (root.contains(element)) sync(element);
        }
    }

    function refresh() {
        if (destroyed) return;
        for (const element of records.keys()) {
            if (!root.contains(element) || !element.matches(selectors)) removeRecord(element);
        }
        scan(root);
    }

    const mutations = new window.MutationObserver(changes => {
        if (destroyed) return;
        const touched = new Set();
        const branches = new Set();
        let removed = false;
        for (const change of changes) {
            if (change.type === 'attributes' && scopeAttributes.includes(change.attributeName)) {
                branches.add(change.target);
            } else if (change.type === 'attributes') touched.add(change.target);
            else {
                if (change.removedNodes.length) removed = true;
                for (const node of change.addedNodes) {
                    if (node.nodeType === 1) branches.add(node);
                }
            }
        }
        if (removed) {
            for (const element of records.keys()) {
                if (!root.contains(element)) removeRecord(element);
            }
        }
        for (const branch of branches) {
            if (root.contains(branch)) scan(branch);
        }
        for (const element of touched) {
            if (root.contains(element)) sync(element);
        }
    });

    function register(registry, other, name, callback) {
        if (typeof name !== 'string' || !/^[a-z][\w-]*$/.test(name) || typeof callback !== 'function') {
            throw new TypeError('A lowercase name and a function are required.');
        }
        if (registry.has(name) || other.has(name)) throw new TypeError('A behavior is already registered as ' + name);
        registry.set(name, callback);
    }

    for (const [name, action] of Object.entries(options.actions || {})) register(actions, effects, name, action);
    for (const [name, effect] of Object.entries(options.effects || {})) register(effects, actions, name, effect);

    refresh();
    if (options.observe !== false) {
        mutations.observe(root, {
            subtree: true, childList: true, attributes: true,
            attributeFilter: ['class', ...scopeAttributes, ...[...ruleAttributes, keyAttribute].flatMap(attributeNames)],
        });
    }

    return {
        refresh,
        getState: (key, element) => stateForElement(element).getState(key),
        setState: (key, value, element) => stateForElement(element).setState(key, value),
        registerAction: (name, callback) => register(actions, effects, name, callback),
        registerEffect(name, callback) {
            register(effects, actions, name, callback);
            refresh();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            mutations.disconnect();
            for (const element of records.keys()) removeRecord(element);
            intersection?.disconnect();
            resize?.disconnect();
            animations.destroy();
        },
    };
}
