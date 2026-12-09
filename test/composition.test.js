import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { compileExpression } from '../src/expressions.js';
import { createEffects } from '../src/index.js';
import { inspectAttributes } from '../src/validation.js';

function fixture(t, html, options = {}) {
    const { window } = new JSDOM(html, { url: 'https://demo.test/' });
    const issues = [];
    const runtime = createEffects(window.document, { ...options, onError: issue => issues.push(issue.error) });
    t.after(() => { runtime.destroy(); window.close(); });
    return { runtime, window, document: window.document, issues };
}

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

test('composes list expressions, preserves nested identities, and evaluates the selected branch', () => {
    const untouched = Object.freeze({ id: 'b', units: 2 });
    const edited = Object.freeze({ id: 'a', units: 1, labels: ['blue'] });
    const items = Object.freeze([edited, untouched]);
    const context = { getState: () => items, event: { detail: { id: 'a' } } };
    const updated = compileExpression('map($state.items,if(eq($item.id,$detail.id),set-in($item,units,add($item.units,1)),$item))')(context);
    assert.equal(edited.units, 1);
    assert.equal(updated[0].units, 2);
    assert.equal(updated[0].labels, edited.labels);
    assert.equal(updated[1], untouched);
    assert.deepEqual(compileExpression('map(list(a,b),record(name,$item,position,$index))')({}), [
        { name: 'a', position: 0 }, { name: 'b', position: 1 },
    ]);
    assert.deepEqual(compileExpression('map(list(list(a),list(b)),map($item,$item))')({}), [['a'], ['b']]);
    assert.deepEqual(compileExpression('get(record(rows,append(list(1),2)),rows)')({}), [1, 2]);
    assert.deepEqual(compileExpression('set-in(list(1,2),0,3)')({}), [3, 2]);
    assert.equal(compileExpression('first(list(1,2),gt($item,2))')({}), null);
    assert.equal(compileExpression('if(true,7,divide(1,0))')({}), 7);
    assert.equal(compileExpression('and(false,divide(1,0))')({}), false);
    assert.equal(compileExpression('or(true,divide(1,0))')({}), true);
    assert.throws(() => compileExpression('set-in(record(),__proto__,list())')({}), /safe writable path/);
    assert.throws(() => compileExpression('record(constructor,1)')({}), /safe record key/);
    assert.throws(() => compileExpression('set-in(list(1),9999999,3)')({}), /existing array index/);
    assert.equal(compileExpression('get(record(),constructor)')({}), null);
});

test('reads short state paths and compiles grouped, short-circuit conditions', () => {
    const dependencies = new Set();
    const state = { ready: true, duplicate: false, user: { approved: false } };
    const context = { getState: key => state[key] };
    const evaluate = compileExpression('@user.approved || (@ready && !@duplicate)', dependencies);
    assert.deepEqual([...dependencies], ['user', 'ready', 'duplicate']);
    assert.equal(evaluate(context), true);
    state.duplicate = true;
    assert.equal(evaluate(context), false);
    assert.equal(compileExpression('true || false && false')({}), true);
    assert.equal(compileExpression('(true || false) && false')({}), false);
    assert.equal(compileExpression('true || divide(1, 0)')({}), true);
    assert.equal(compileExpression('false && divide(1, 0)')({}), false);
    assert.equal(compileExpression("includes(list('a && b'), 'a && b')")({}), true);
    assert.equal(compileExpression("includes(list(1), '1')")({}), false);
    assert.deepEqual(compileExpression('remove(list(a, b, a), a)')({}), ['b']);
    assert.throws(() => compileExpression('@ready &&'), /Expected an expression/);
});

test('keeps a user-authored item template and edits its parent data through bubbling events', async t => {
    const { runtime, document, issues } = fixture(t, '<section fx-scope fx-state=\'{"tags":["Alpha","Beta"]}\' ' +
        'fx="tags:remove: assign(tags,where($state.tags,not(eq($item,$detail))))" fx-compute="size: count($state.tags)">' +
        '<button type="button" fx="click: assign(tags,list(Beta,Alpha))">Swap</button>' +
        '<ul><template fx-each="tags" fx-key="$item"><li><span fx-bind="text: item"></span>' +
        '<input aria-label="Note"><button type="button" fx="click: emit(tags:remove,$state.item)">Remove</button></li></template></ul>' +
        '<output fx-bind="text: size"></output></section>');
    const scope = document.querySelector('section');
    const [alpha, beta] = document.querySelectorAll('li');
    const field = beta.querySelector('input');
    field.value = 'draft';
    field.focus();
    scope.querySelector('button').click();
    await settle();
    assert.equal(document.querySelector('li'), beta);
    assert.equal(document.activeElement, field);
    assert.equal(field.value, 'draft');
    alpha.querySelector('button').click();
    await settle();
    assert.deepEqual(runtime.getState('tags', scope), ['Beta']);
    assert.equal(document.querySelector('li'), beta);
    assert.equal(scope.querySelector('output').textContent, '1');
    assert.deepEqual(issues, []);
});

test('passes previous results in stable order, handles false conditions, and resets results per run', async t => {
    const { document, runtime, issues } = fixture(t,
        '<button fx="click: evaluate(record(allowed,true,code,\'012\')) | when($result.allowed) | ' +
        'echo, evaluate(false) | assign(captured,$result) -> .target">Run</button>' +
        '<output class="target" id="first"></output><output class="target" id="second"></output>' +
        '<button id="blocked" fx="click: evaluate(null) | when($result) | text(blocked) -> #first">Skip</button>' +
        '<button id="reset" fx="click: text($result) -> #first">Read before result</button>' +
        '<button id="reuse" fx="click: evaluate(list(1,2)) | wait(0) | assign(saved,$result)">Preserve</button>', {
        actions: { echo: async ({ element, result }) => {
            if (element.id === 'first') await settle();
            return element.id + result.code;
        } },
    });
    document.querySelector('button').click();
    await settle();
    await settle();
    assert.deepEqual(runtime.getState('captured'), ['first012', 'second012', false]);
    document.querySelector('#blocked').click();
    await settle();
    assert.equal(document.querySelector('#first').textContent, '');
    document.querySelector('#first').textContent = 'Previous event';
    document.querySelector('#reset').click();
    await settle();
    assert.equal(document.querySelector('#first').textContent, '');
    document.querySelector('#reuse').click();
    await settle();
    assert.deepEqual(runtime.getState('saved'), [1, 2]);
    assert.deepEqual(issues, []);
});

test('routes request results through actions and leaves a stopped tracked GET to the bound status', async t => {
    const { window, document, runtime, issues } = fixture(t,
        '<button fx="click: load-json(/items,items,request) | when(eq($result.status,success)) | ' +
        'text($result.data.label) -> output">Load</button>' +
        '<button id="untracked" fx="click: load-json(/items,items) | text($result.label) -> output">Untracked</button>' +
        '<form action="/items" fx="submit.prevent: submit-json(save) | when(eq($result.status,error)) | ' +
        'text($result.data.label) -> output"></form><output></output>');
    let ok = true;
    window.fetch = async () => ({
        ok, status: ok ? 200 : 422, headers: { get: () => 'application/json' },
        json: async () => ({ label: ok ? 'Ready' : 'Invalid' }),
    });
    const output = document.querySelector('output');
    document.querySelector('button').click();
    await settle();
    assert.equal(output.textContent, 'Ready');
    output.textContent = '';
    document.querySelector('#untracked').click();
    await settle();
    assert.equal(output.textContent, 'Ready');
    ok = false;
    document.querySelector('button').click();
    await settle();
    assert.equal(output.textContent, 'Ready');
    assert.equal(runtime.getState('request').status, 'error');
    document.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await settle();
    assert.equal(output.textContent, 'Invalid');
    assert.deepEqual(issues, []);
});

test('checker accepts shared expressions and explains out-of-context references', () => {
    assert.deepEqual(inspectAttributes({ fx: 'click: assign(rows,where($state.rows,$item.active)) | when($result.0)' }, 'button'), []);
    assert.deepEqual(inspectAttributes({
        fx: 'click: when(!@blocked || @allowed) | assign(tags, remove(@tags, $detail))',
        'fx-compute': 'duplicate: includes(@tags, @draft)',
    }, 'button'), []);
    assert.deepEqual(inspectAttributes({ 'fx-each': 'items', 'fx-key': '$item' }, 'template'), []);
    const issues = inspectAttributes({
        fx: 'click: evaluate(missing(1)); input: assign(value,record(a))',
        'fx-compute': 'invalid: $result',
    }, 'div');
    assert.deepEqual(issues.map(issue => issue.message), [
        'Unknown expression operation: missing',
        'Unexpected argument count for record.',
        'Unavailable expression reference: $result',
    ]);
});
