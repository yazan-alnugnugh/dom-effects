import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createEffects } from '../src/index.js';

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

function fixture(t, html, settings = {}) {
    const { window } = new JSDOM(html, { url: settings.url || 'https://demo.test/' });
    const issues = [];
    settings.prepare?.(window);
    const runtime = createEffects(window.document, { observe: settings.observe, onError: issue => issues.push(issue.error) });
    t.after(() => { runtime.destroy(); window.close(); });
    return { runtime, window, document: window.document, issues };
}

test('reorders keyed rows without replacing focused controls, updates row state, and detaches removed rows', t => {
    const { runtime, document, issues } = fixture(t, `
        <ul data-fx-state='{"items":[{"id":"a","name":"Alpha"},{"id":"b","name":"Beta"}]}'>
            <template data-fx-each="items" data-fx-key="id">
                <li>
                    <span data-fx-bind="text: item.name"></span>
                    <output data-fx-bind="text: index"></output>
                    <input aria-label="Note">
                    <button data-fx="click: text($state.item.name)">Read</button>
                </li>
            </template>
        </ul>
    `, { observe: false });
    const [a, b] = document.querySelectorAll('li');
    const input = b.querySelector('input');
    input.value = 'Keep this note';
    input.focus();
    input.setSelectionRange(0, 4);
    runtime.setState('items', [{ id: 'b', name: 'Beta updated' }, { id: 'a', name: 'Alpha' }, { id: 'c', name: 'Gamma' }]);
    const rows = [...document.querySelectorAll('li')];
    assert.equal(rows[0], b);
    assert.equal(rows[1], a);
    assert.equal(document.activeElement, input);
    assert.equal(input.value, 'Keep this note');
    assert.equal(input.selectionEnd, 4);
    assert.deepEqual(rows.map(row => row.querySelector('output').textContent), ['0', '1', '2']);
    b.querySelector('button').click();
    assert.equal(b.querySelector('button').textContent, 'Beta updated');
    runtime.setState('items', [{ id: 'b', name: 'Latest' }]);
    assert.equal(a.isConnected, false);
    a.querySelector('button').click();
    assert.equal(a.querySelector('button').textContent, 'Read');
    assert.equal(b.querySelector('span').textContent, 'Latest');
    assert.deepEqual(issues, []);
});

test('invalid collections retain the last valid rows and observers handle inserted templates', async t => {
    const { runtime, document, issues } = fixture(t, '<div></div>');
    runtime.setState('items', [{ id: 1 }]);
    const container = document.querySelector('div');
    container.innerHTML = '<template data-fx-each="items" data-fx-key="id"><p data-fx-bind="text: item.id"></p></template>';
    await tick();
    assert.equal(container.querySelector('p').textContent, '1');
    runtime.setState('items', [{ id: 2 }, { id: 2 }]);
    assert.equal(container.querySelector('p').textContent, '1');
    assert.match(issues[0].message, /Duplicate/);
    container.querySelector('template').remove();
    await tick();
    assert.equal(container.querySelector('p'), null);
});

test('recomputes nested, chained values and rejects a cyclic declaration', t => {
    const { runtime, document, issues } = fixture(t, `
        <section data-fx-scope data-fx-state='{"items":[{"name":"Alpha","price":4},{"name":"Beta","price":6}],"query":"be"}'
           data-fx-compute="results: filter($state.items,$state.query,name); total: sum($state.results,price);
             empty: not(gt(count($state.results),0))">
            <p data-fx-bind="text: total"></p>
            <output data-fx-bind="visible: empty" hidden>No matches</output>
            <template data-fx-each="results" data-fx-key="name"><span data-fx-bind="text: item.name"></span></template>
        </section>
        <div data-fx-compute="a: not($state.b); b: not($state.a)"></div>
    `);
    const scope = document.querySelector('section');
    assert.equal(scope.querySelector('span').textContent, 'Beta');
    assert.equal(scope.querySelector('p').textContent, '6');
    runtime.setState('query', 'missing', scope);
    assert.equal(scope.querySelector('span'), null);
    assert.equal(scope.querySelector('p').textContent, '0');
    assert.equal(scope.querySelector('output').hidden, false);
    assert.equal(issues.length, 1);
    assert.match(issues[0].message, /Circular/);
});

test('restores URL state on navigation and saves only explicitly mapped preferences', async t => {
    const html = `<section data-fx-scope data-fx-state='{"query":"","layout":"grid","other":"initial"}'
        data-fx-url="query: q" data-fx-persist="layout: fx-layout">
        <p data-fx-bind="text: query"></p><output data-fx-bind="text: layout"></output>
    </section>`;
    const { runtime, window, document, issues } = fixture(t, html, {
        url: 'https://demo.test/?q=apple&other=keep#inventory',
        prepare(window) { window.localStorage.setItem('fx-layout', '"list"'); },
    });
    const scope = document.querySelector('section');
    assert.equal(scope.querySelector('p').textContent, 'apple');
    assert.equal(scope.querySelector('output').textContent, 'list');
    runtime.setState('query', 'banana & pear', scope);
    assert.equal(new URL(window.location.href).searchParams.get('q'), 'banana & pear');
    assert.equal(new URL(window.location.href).searchParams.get('other'), 'keep');
    assert.equal(window.location.hash, '#inventory');
    const back = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));
    window.history.back();
    await back;
    assert.equal(runtime.getState('query', scope), 'apple');
    runtime.setState('layout', 'grid', scope);
    runtime.setState('other', 'changed', scope);
    assert.equal(window.localStorage.length, 1);
    assert.equal(window.localStorage.getItem('fx-layout'), '"grid"');
    assert.deepEqual(issues, []);
});

test('tracked GET exposes the form result shape, encodes criteria, and leaves old data on failure', async t => {
    const requests = [];
    const { runtime, document, issues } = fixture(t, `
        <main data-fx-state='{"query":"a & b","items":["previous"]}'>
            <button data-fx="click: load-json(/search,items,request,q,$state.query) | text(Succeeded)">Load</button>
            <p data-fx-bind="text: request.status"></p>
        </main>
    `, { prepare(window) {
        window.fetch = (url, options) => new Promise(resolve => requests.push({ url, options, resolve }));
    } });
    const button = document.querySelector('button');
    button.click();
    assert.equal(document.querySelector('p').textContent, 'loading');
    assert.equal(requests[0].url.searchParams.get('q'), 'a & b');
    button.click();
    assert.equal(requests[0].options.signal.aborted, true);
    requests[1].resolve(new Response('{"message":"Retry"}', { status: 503, headers: { 'Content-Type': 'application/json' } }));
    requests[0].resolve(new Response('["stale"]', { headers: { 'Content-Type': 'application/json' } }));
    await tick();
    assert.deepEqual(runtime.getState('request'), { status: 'error', data: { message: 'Retry' }, error: 'Request failed with status 503', httpStatus: 503 });
    assert.deepEqual(runtime.getState('items'), ['previous']);
    assert.equal(button.textContent, 'Load');

    button.click();
    requests[2].resolve(new Response('["fresh"]', { headers: { 'Content-Type': 'application/json' } }));
    await tick();
    assert.deepEqual(runtime.getState('items'), ['fresh']);
    assert.equal(runtime.getState('request').status, 'success');
    assert.equal(button.textContent, 'Succeeded');
    assert.deepEqual(issues, []);
});

test('short and long attributes share scope and target resolution without registering a rule twice', async t => {
    const { runtime, window, document, issues } = fixture(t, `
        <section fx-scope fx-state='{"count":0,"items":[{"id":7,"name":"Lantern"}],"view":"wide","query":""}'
          fx-compute="size: count($state.items)" fx-url="query: q" fx-persist="view: fx-view">
            <button id="update" data-fx="click: increment(count,2)" fx="click: increment(count)">Update</button>
            <output fx-bind="text: count">0</output>
            <template fx-each="items" data-fx-key="id">
                <div>
                    <p fx-ref="result" fx-bind="text: item.name"></p>
                    <button id="mark" fx="click: add-class(marked) -> ref(result)">Highlight</button>
                </div>
            </template>
        </section>
        <p data-fx-ref="result" id="outside"></p>
    `, { url: 'https://demo.test/?q=tent' });
    const scope = document.querySelector('section');
    const update = document.querySelector('#update');
    assert.equal(runtime.getState('query', scope), 'tent');
    assert.equal(runtime.getState('size', scope), 1);
    runtime.setState('view', 'compact', scope);
    assert.equal(window.localStorage.getItem('fx-view'), '"compact"');
    document.querySelector('#mark').click();
    assert.equal(scope.querySelector('p').textContent, 'Lantern');
    assert.equal(scope.querySelector('p').className, 'marked');
    assert.equal(document.querySelector('#outside').className, '');

    update.click();
    assert.equal(scope.querySelector('output').textContent, '2');
    update.removeAttribute('data-fx');
    await tick();
    update.click();
    assert.equal(scope.querySelector('output').textContent, '3');
    assert.deepEqual(issues, []);
});
