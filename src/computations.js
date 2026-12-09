import { compileExpression } from './expressions.js';
import { parseAssignments } from './state-expressions.js';

export function parseComputations(input) {
    return parseAssignments(input).map(({ key, value }) => {
        const dependencies = new Set();
        const evaluate = compileExpression(value, dependencies);
        return { key, dependencies, evaluate };
    });
}

export function createComputations() {
    const graphs = new WeakMap();
    return function bindComputations(state, input, report) {
        const definitions = parseComputations(input);
        const graph = graphs.get(state) || new Map();
        graphs.set(state, graph);
        const pending = new Map(graph);
        for (const { key, dependencies } of definitions) {
            if (pending.has(key)) throw new SyntaxError('Computed key is already declared: ' + key);
            pending.set(key, dependencies);
        }

        const checking = new Set();
        const checked = new Set();
        function check(key) {
            if (checking.has(key)) throw new SyntaxError('Circular computed state: ' + key);
            if (checked.has(key)) return;
            checking.add(key);
            for (const dependency of pending.get(key) || []) check(dependency);
            checking.delete(key);
            checked.add(key);
        }
        for (const { key } of definitions) check(key);
        for (const { key, dependencies } of definitions) graph.set(key, dependencies);

        const updates = [];
        const cleanups = definitions.flatMap(({ key, dependencies, evaluate }) => {
            const update = () => {
                try {
                    state.setState(key, evaluate(state));
                } catch (error) {
                    report(error);
                }
            };
            updates.push(update);
            return [...dependencies].map(dependency => state.subscribe(dependency, update));
        });
        updates.forEach(update => update());
        return () => {
            cleanups.forEach(cleanup => cleanup());
            for (const { key } of definitions) graph.delete(key);
        };
    };
}
