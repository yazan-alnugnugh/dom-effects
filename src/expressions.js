import { parseCall, splitTopLevel } from './parser.js';
import { parsePath, parseStatePath } from './state-expressions.js';
import { ownPath, readValue, scalar } from './values.js';

const listOrEmpty = value => Array.isArray(value) ? value : [];
const searchText = value => String(value ?? '').toLowerCase();
const blockedKeys = new Set(['__proto__', 'prototype', 'constructor']);

function filter(items, query, property) {
    const text = searchText(query).trim();
    const path = property === undefined ? [] : parsePath(property);
    return listOrEmpty(items).filter(item => searchText(ownPath(item, path)).includes(text));
}

function sum(items, property) {
    const path = property === undefined ? [] : parsePath(property);
    return listOrEmpty(items).reduce((total, item) => {
        const value = ownPath(item, path);
        return Number.isFinite(value) ? total + value : total;
    }, 0);
}

function requireList(items) {
    if (!Array.isArray(items)) throw new TypeError('Expected an array.');
    return items;
}

function buildRecord(...entries) {
    if (entries.length % 2) throw new SyntaxError('record expects key/value pairs.');
    const record = {};
    for (let i = 0; i < entries.length; i += 2) {
        const key = entries[i];
        if (typeof key !== 'string' || !key || blockedKeys.has(key)) {
            throw new SyntaxError('Expected a safe record key.');
        }
        record[key] = entries[i + 1];
    }
    return record;
}

function setIn(value, property, replacement) {
    const path = parsePath(property);
    if (path.some(key => blockedKeys.has(key))) throw new SyntaxError('Expected a safe writable path.');

    function update(current, depth) {
        const key = path[depth];
        if (current == null || typeof current !== 'object') throw new TypeError('Expected an object or array at the writable path.');
        const isArray = Array.isArray(current);
        if (isArray && (!/^(?:0|[1-9]\d*)$/.test(key) || !Object.hasOwn(current, key))) {
            throw new RangeError('Expected an existing array index.');
        }
        const next = depth === path.length - 1 ? replacement : update(ownPath(current, [key]), depth + 1);
        if (!isArray) return { ...current, [key]: next };
        const copy = current.slice();
        copy[key] = next;
        return copy;
    }

    return update(value, 0);
}

const arithmetic = operation => (a, b) => {
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new TypeError('Expected finite numbers.');
    const answer = operation(a, b);
    if (!Number.isFinite(answer)) throw new RangeError('Expected a finite arithmetic result.');
    return answer;
};

const operators = new Map([
    ['filter', [2, 3, filter]],
    ['count', [1, 1, value => listOrEmpty(value).length]],
    ['sum', [1, 2, sum]],
    ['eq', [2, 2, Object.is]],
    ['gt', [2, 2, (a, b) => typeof a === 'number' && typeof b === 'number' && a > b]],
    ['lt', [2, 2, (a, b) => typeof a === 'number' && typeof b === 'number' && a < b]],
    ['not', [1, 1, value => !value]],
    ['add', [2, 2, arithmetic((a, b) => a + b)]],
    ['subtract', [2, 2, arithmetic((a, b) => a - b)]],
    ['multiply', [2, 2, arithmetic((a, b) => a * b)]],
    ['divide', [2, 2, arithmetic((a, b) => a / b)]],
    ['list', [0, Infinity, (...values) => values]],
    ['record', [0, Infinity, buildRecord]],
    ['get', [2, 2, (value, path) => ownPath(value, parsePath(path)) ?? null]],
    ['set-in', [3, 3, setIn]],
    ['append', [2, Infinity, (items, ...values) => requireList(items).concat(values)]],
    ['includes', [2, 2, (items, value) => requireList(items).some(item => Object.is(item, value))]],
    ['remove', [2, 2, (items, value) => requireList(items).filter(item => !Object.is(item, value))]],
]);

const allTrue = (parts, context) => parts.every(part => part(context));
const anyTrue = (parts, context) => parts.some(part => part(context));

const branches = new Map([
    ['if', [3, 3, ([condition, yes, no], context) => (condition(context) ? yes : no)(context)]],
    ['and', [2, Infinity, allTrue]],
    ['or', [2, Infinity, anyTrue]],
]);

// Split lower-precedence operators first. Quoted and nested arguments stay intact.
const logicalOperators = [
    ['||', anyTrue],
    ['&&', allTrue],
];

const iterators = new Map([
    ['map', (items, apply) => items.map(apply)],
    ['where', (items, apply) => items.filter(apply)],
    ['first', (items, apply) => items.find(apply) ?? null],
]);

const actionReference = /^\$(?:value|checked|key|(?:detail|result)(?:\.[\w-]+)*)$/;
const itemReference = /^\$item(?:\.[\w-]+)*$/;

export function compileExpression(expression, dependencies, inIterator = false) {
    const input = expression?.trim();
    if (!input) throw new SyntaxError('Expected an expression.');
    const compile = (part, itemScope = inIterator) => compileExpression(part, dependencies, itemScope);
    for (const [operator, apply] of logicalOperators) {
        if (!input.includes(operator)) continue;
        const terms = splitTopLevel(input, operator);
        if (terms.length < 2) continue;
        const parts = terms.map(term => compile(term));
        return context => apply(parts, context);
    }
    if (input.startsWith('!')) {
        const operand = compile(input.slice(1));
        return context => !operand(context);
    }
    if (input.startsWith('(') && input.endsWith(')')) return compile(input.slice(1, -1));
    if (input.startsWith('@') || input.startsWith('$state.')) {
        const { key, path } = parseStatePath(input.slice(input.startsWith('@') ? 1 : 7));
        dependencies?.add(key);
        return ({ getState }) => ownPath(getState(key), path);
    }
    if (inIterator && itemReference.test(input)) {
        const path = input === '$item' ? [] : parsePath(input.slice(6));
        return ({ item }) => ownPath(item, path);
    }
    if (inIterator && input === '$index') return ({ index }) => index;
    if (input.startsWith('$')) {
        if (!dependencies && actionReference.test(input)) return context => readValue(input, context);
        throw new SyntaxError('Unavailable expression reference: ' + input);
    }
    if (input.startsWith('"') || input.startsWith("'")) {
        const { args } = parseCall('literal(' + input + ')');
        if (args.length !== 1 || input.at(-1) !== input[0]) throw new SyntaxError('Expected a quoted string.');
        return () => args[0];
    }
    if (!input.includes('(')) {
        const value = scalar(input);
        if (typeof value === 'string' && !/^[\w-]+$/.test(value)) throw new SyntaxError('Quote strings with spaces or punctuation.');
        return () => value;
    }

    const { name, args } = parseCall(input, { raw: true });
    const iterator = iterators.get(name);
    const branch = branches.get(name);
    const operation = operators.get(name) || branch || (iterator && [2, 2]);
    if (!operation) throw new SyntaxError('Unknown expression operation: ' + name);
    const [min, max, apply] = operation;
    if (args.length < min || args.length > max || (name === 'record' && args.length % 2)) {
        throw new SyntaxError('Unexpected argument count for ' + name + '.');
    }
    const parts = args.map((part, index) => compile(part, inIterator || Boolean(iterator && index === 1)));
    if (iterator) {
        const [items, body] = parts;
        return context => iterator(requireList(items(context)), (item, index) => body({ ...context, item, index }));
    }
    if (branch) return context => apply(parts, context);
    return context => apply(...parts.map(part => part(context)));
}
