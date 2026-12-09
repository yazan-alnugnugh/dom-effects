import { parseCall } from './parser.js';
import { parseAssignments } from './state-expressions.js';

export const urlAttribute = 'fx-url';
export const persistAttribute = 'fx-persist';

function mappings(input, parseDestination) {
    const seen = new Set();
    const entries = parseAssignments(input).map(({ key, value }) => {
        const destination = parseDestination(value);
        if (seen.has(key)) throw new SyntaxError('Duplicate state mapping: ' + key);
        seen.add(key);
        return { key, ...destination };
    });
    return entries;
}

export function parseURLBindings(input) {
    return mappings(input, value => {
        const { name, args } = parseCall(value);
        const mode = args[0] ?? 'push';
        if (!/^[a-zA-Z][\w-]*$/.test(name) || args.length > 1 || !['push', 'replace'].includes(mode)) {
            throw new SyntaxError('Use key: parameter(push) or key: parameter(replace).');
        }
        return { name, mode };
    });
}

export function parsePersistBindings(input) {
    return mappings(input, value => {
        if (!/^[\w.:-]+$/.test(value)) throw new SyntaxError('Expected a storage key.');
        return { name: value };
    });
}

export function createStateLinks(window) {
    const usedParams = new Set();
    const usedStorage = new Set();

    function claim(entries, used) {
        const names = entries.map(({ name }) => name);
        if (new Set(names).size !== names.length || names.some(name => used.has(name))) {
            throw new SyntaxError('Each URL parameter or storage key must have one owner in a runtime.');
        }
        names.forEach(name => used.add(name));
        return () => names.forEach(name => used.delete(name));
    }

    function bindURL(state, input, report) {
        const entries = parseURLBindings(input);
        const release = claim(entries, usedParams);
        const defaults = entries.map(({ key }) => state.getState(key));
        let restoring = false;

        function restore(initial = false) {
            const url = new window.URL(window.location.href);
            restoring = true;
            try {
                entries.forEach(({ key, name }, index) => {
                    if (url.searchParams.has(name)) state.setState(key, url.searchParams.get(name));
                    else if (!initial) state.setState(key, defaults[index]);
                });
            } finally {
                restoring = false;
            }
        }

        const onPop = () => restore();
        restore(true);
        window.addEventListener('popstate', onPop);
        const cleanups = entries.map(({ key, name, mode }) => state.subscribe(key, value => {
            if (restoring) return;
            try {
                if (value != null && typeof value !== 'string') throw new TypeError('URL-bound state must be a string.');
                const url = new window.URL(window.location.href);
                const current = url.searchParams.get(name);
                const next = value || null;
                if (current === next) return;
                if (next === null) url.searchParams.delete(name);
                else url.searchParams.set(name, next);
                const method = mode === 'push' ? 'pushState' : 'replaceState';
                window.history[method](window.history.state, '', url);
            } catch (error) {
                report(error);
            }
        }));
        return () => {
            cleanups.forEach(cleanup => cleanup());
            window.removeEventListener('popstate', onPop);
            release();
        };
    }

    function bindStorage(state, input, report) {
        const entries = parsePersistBindings(input);
        const storage = window.localStorage;
        const release = claim(entries, usedStorage);
        const cleanups = entries.map(({ key, name }) => {
            try {
                const stored = storage.getItem(name);
                if (stored !== null) state.setState(key, JSON.parse(stored));
            } catch (error) {
                report(error);
            }
            return state.subscribe(key, value => {
                try {
                    if (value === undefined) storage.removeItem(name);
                    else {
                        const encoded = JSON.stringify(value);
                        if (encoded === undefined) throw new TypeError('Persisted state must be JSON serializable.');
                        storage.setItem(name, encoded);
                    }
                } catch (error) {
                    report(error);
                }
            });
        });
        return () => {
            cleanups.forEach(cleanup => cleanup());
            release();
        };
    }

    return { bindURL, bindStorage };
}
