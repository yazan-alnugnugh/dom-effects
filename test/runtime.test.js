import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createEffects } from '../src/index.js';

const tick = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));

function fixture(t, markup, settings = {}) {
    const { window } = new JSDOM(markup, { url: 'https://demo.example/' });
    const errors = [];
    const animations = [];
    window.matchMedia = query => ({ matches: query.includes('hover') || Boolean(settings.reduced) });
    window.Element.prototype.animate = function (frames, options) {
        animations.push({ element: this, frames, options });
        return { finished: Promise.resolve(), cancel() {} };
    };
    settings.prepare?.(window);

    const runtime = createEffects(window.document, {
        ...settings.options,
        onError: issue => errors.push(issue.error.message),
    });
    t.after(() => {
        runtime.destroy();
        window.close();
    });

    const select = selector => window.document.querySelector(selector);
    const fire = (element, type, options = {}) => element.dispatchEvent(new window.Event(type, { bubbles: true, ...options }));
    return { window, runtime, select, fire, errors, animations };
}

test('class shorthand primes a hover reveal and uses a three second duration', async t => {
    const page = fixture(t, '<div id="reveal" style="opacity:.8" class="hover.fade.in.3"></div>');
    const reveal = page.select('#reveal');
    assert.equal(reveal.style.opacity, '0');
    page.fire(reveal, 'pointerenter');
    await tick();
    assert.equal(page.animations[0].options.duration, 3000);
    assert.equal(reveal.style.opacity, '0.8');
    assert.deepEqual(page.errors, []);
});

test('runs different effects together, then runs a separate stage across two targets', async t => {
    const page = fixture(t, '<button data-fx="click: show, fade-in(180ms), slide-up(180ms) | add-class(done) -> .card"></button>'
        + '<div class="card" hidden></div><div class="card" hidden></div>');
    page.select('button').click();
    await tick();
    const cards = [...page.window.document.querySelectorAll('.card')];
    assert.equal(cards.length, 2);
    assert(cards.every(card => !card.hidden && card.classList.contains('done')));
    assert.deepEqual(page.animations.map(item => Object.keys(item.frames[0])[0]), ['opacity', 'opacity', 'translate', 'translate']);
});

test('state bindings update across elements, state actions run once per rule and input values remain accessible', async t => {
    const page = fixture(t, `
        <div data-fx-state='{"count":0,"menu":false,"name":""}'>
            <button id="add" data-fx="click: increment(count) -> .value"></button>
            <button id="menu" data-fx="click: toggle-state(menu)" data-fx-bind="attr(aria-expanded): menu"></button>
            <input data-fx="input: set-state(name,$value)">
            <span data-fx-bind="text: name"></span>
            <section hidden data-fx-bind="visible: menu"></section>
            <output class="value" data-fx-bind="text: count"></output>
            <output class="value" data-fx-bind="text: count"></output>
        </div>
    `);
    page.select('#add').click();
    assert.equal(page.runtime.getState('count'), 1);
    assert.deepEqual([...page.window.document.querySelectorAll('output')].map(node => node.textContent), ['1', '1']);
    page.select('#menu').click();
    assert.equal(page.select('#menu').getAttribute('aria-expanded'), 'true');
    assert.equal(page.select('section').hidden, false);
    page.select('input').value = '<b>Yazan</b>';
    page.fire(page.select('input'), 'input');
    assert.equal(page.select('span').textContent, '<b>Yazan</b>');
    assert.equal(page.select('span b'), null);
    assert.deepEqual(page.errors, []);
});

test('accepts native and custom events, filters keys, and prevents internal emit cycles', async t => {
    const page = fixture(t, `
        <button data-fx="keydown.key(Escape).once.prevent: add-class(closed);
            cart:changed: increment(count), emit(cart:changed);
            window.resize: add-class(resized)"></button>
    `);
    const button = page.select('button');
    const key = (value) => new page.window.KeyboardEvent('keydown', { key: value, cancelable: true });
    assert.equal(button.dispatchEvent(key('Enter')), true);
    assert.equal(button.dispatchEvent(key('Escape')), false);
    assert.equal(button.dispatchEvent(key('Escape')), true);
    assert(button.classList.contains('closed'));
    page.fire(button, 'cart:changed');
    assert.equal(page.runtime.getState('count'), 1);
    page.fire(page.window, 'resize');
    assert(button.classList.contains('resized'));
});

test('outside clicks, state conditions, debounce and dynamic removal take effect', async t => {
    const page = fixture(t, `
        <div id="root" data-fx-state='{"open":false}'>
            <button id="inside" data-fx="click: set-state(open,true)"></button>
            <div id="panel" data-fx="click.outside.state(open): set-state(open,false)">
                <button id="nested"></button>
            </div>
        </div>
    `);
    page.select('#inside').click();
    assert.equal(page.runtime.getState('open'), true);
    page.select('#nested').click();
    assert.equal(page.runtime.getState('open'), true);
    page.window.document.body.click();
    assert.equal(page.runtime.getState('open'), false);

    const dynamic = page.window.document.createElement('input');
    dynamic.setAttribute('data-fx', 'input.debounce(20ms): increment(events), set-state(query,$value)');
    page.select('#root').append(dynamic);
    await tick();
    dynamic.value = 'old';
    page.fire(dynamic, 'input');
    dynamic.value = 'new';
    page.fire(dynamic, 'input');
    await tick(35);
    assert.equal(page.runtime.getState('events'), 1);
    assert.equal(page.runtime.getState('query'), 'new');

    page.fire(dynamic, 'input');
    dynamic.remove();
    await tick(35);
    assert.equal(page.runtime.getState('events'), 1);
});

test('new runs cancel prior steps, while reduced motion still applies visibility and opacity', async t => {
    const page = fixture(t, `
        <button data-fx="click: fade-out(1s) | wait(25ms) | increment(done) -> #card"></button>
        <div id="card"></div>
    `, { reduced: true });
    page.select('button').click();
    await tick(10);
    page.select('button').click();
    await tick(35);
    assert.equal(page.animations.length, 0);
    assert.equal(page.select('#card').style.opacity, '0');
    assert.equal(page.runtime.getState('done'), 1);
});

test('loads and binds same-origin JSON and rejects a cross-origin target', async t => {
    const requests = [];
    const page = fixture(t, `
        <button id="local" data-fx="click: load-json(/example.json, profile)"></button>
        <button id="remote" data-fx="click: load-json(https://other.example/profile, profile)"></button>
        <span data-fx-bind="text: profile.user.name"></span>
    `, {
        prepare(window) {
            window.fetch = async (url, options) => {
                requests.push([url.href, options.credentials]);
                return { ok: true, json: async () => ({ user: { name: 'Aya' } }) };
            };
        },
    });
    page.select('#local').click();
    await tick();
    assert.equal(page.select('span').textContent, 'Aya');
    page.select('#remote').click();
    await tick();
    assert.deepEqual(requests, [['https://demo.example/example.json', 'same-origin']]);
    assert.match(page.errors[0], /same-origin/);
});

test('reports a bad action while keeping other rules usable and releases bindings on destroy', async t => {
    const page = fixture(t, '<div data-fx="click: set-attr(onclick, no); click: add-class(ready)"></div>');
    const element = page.select('div');
    element.click();
    await tick();
    assert.equal(element.hasAttribute('onclick'), false);
    assert(element.classList.contains('ready'));
    assert.match(page.errors[0], /Unsupported attribute/);
    page.runtime.destroy();
    element.classList.remove('ready');
    element.click();
    assert.equal(element.classList.contains('ready'), false);
});

test('a replacement effect prevents stale stages from hiding the new state', async t => {
    const animations = [];
    const page = fixture(t, `
        <button id="hide" data-fx="click: fade-out(1s) | hide -> #card"></button>
        <button id="show" data-fx="click: show, fade-in(1s) -> #card"></button>
        <div id="card"></div>
    `, {
        prepare(window) {
            window.Element.prototype.animate = function () {
                let finish;
                let reject;
                const finished = new Promise((resolve, fail) => { finish = resolve; reject = fail; });
                animations.push({ finish });
                return { finished, cancel: () => reject(new window.DOMException('Cancelled', 'AbortError')) };
            };
        },
    });

    page.select('#hide').click();
    page.select('#show').click();
    animations[1].finish();
    await tick();
    assert.equal(page.select('#card').hidden, false);
    assert.equal(page.select('#card').style.opacity, '1');
});

test('observer events expose measured data and only emit leave after entering', async t => {
    const callbacks = {};
    const page = fixture(t, `
        <div data-fx="enter-view: set-state(ratio,$detail.ratio); leave-view: increment(leaves);
            resize-element: set-state(width,$detail.width)"></div>
    `, {
        prepare(window) {
            for (const name of ['IntersectionObserver', 'ResizeObserver']) {
                window[name] = class {
                    constructor(callback) { callbacks[name] = callback; }
                    observe() {}
                    unobserve() {}
                    disconnect() {}
                };
            }
        },
    });
    const target = page.select('div');
    callbacks.IntersectionObserver([{ target, isIntersecting: false }]);
    assert.equal(page.runtime.getState('leaves'), undefined);
    callbacks.IntersectionObserver([{ target, isIntersecting: true, intersectionRatio: 0.6 }]);
    assert.equal(page.runtime.getState('ratio'), 0.6);
    callbacks.IntersectionObserver([{ target, isIntersecting: false }]);
    assert.equal(page.runtime.getState('leaves'), 1);
    callbacks.ResizeObserver([{ target, contentRect: { width: 260, height: 120 } }]);
    assert.equal(page.runtime.getState('width'), 260);
});

test('isolates state, bindings and targets in markup, including nested scopes', async t => {
    const page = fixture(t, `
        <main data-fx-state='{"count":99}'>
            <button id="outer" data-fx="click: text(Outer) -> ref(status)"></button>
            <output data-fx-ref="status">Outside</output>
            <section id="first" data-fx-scope data-fx-state='{"count":0}'>
                <button data-fx="click: increment(count), add-class(active) -> ref(status)"></button>
                <output data-fx-ref="status" data-fx-bind="text: count"></output>
                <div data-fx-scope data-fx-state='{"count":8}'>
                    <output data-fx-ref="status" data-fx-bind="text: count"></output>
                </div>
            </section>
            <section id="second" data-fx-scope data-fx-state='{"count":0}'>
                <button data-fx="click.state(count,0): increment(count), add-class(active) -> ref(status)"></button>
                <output data-fx-ref="status" data-fx-bind="text: count"></output>
            </section>
        </main>
    `);
    page.select('#outer').click();
    page.select('#first button').click();
    page.select('#second button').click();
    page.select('#second button').click();
    await tick();
    assert.deepEqual([...page.window.document.querySelectorAll('output')].map(node => node.textContent),
        ['Outer', '1', '8', '1']);
    assert.equal(page.window.document.querySelectorAll('output.active').length, 2);
    assert.equal(page.runtime.getState('count'), 99);
    assert.equal(page.runtime.getState('count', page.select('#first')), 1);
    page.runtime.setState('count', 5, page.select('#second'));
    assert.equal(page.select('#second output').textContent, '5');
});

test('observes cloned components and reconnects moved bindings and running rules to their scope', async t => {
    const page = fixture(t, `
        <section id="first" data-fx-scope data-fx-state='{"count":0}'>
            <button data-fx="click: wait(30ms) | increment(count)"></button>
            <output data-fx-bind="text: count"></output>
        </section>
    `);
    const first = page.select('#first');
    const second = first.cloneNode(true);
    second.id = 'second';
    page.window.document.body.append(second);
    await tick();
    const button = first.querySelector('button');
    button.click();
    second.append(button);
    await tick(50);
    assert.equal(page.runtime.getState('count', first), 0);
    assert.equal(page.runtime.getState('count', second), 0);
    button.click();
    await tick(50);
    assert.equal(second.querySelector('output').textContent, '1');
    assert.equal(first.querySelector('output').textContent, '0');
    second.removeAttribute('data-fx-scope');
    await tick();
    page.runtime.setState('count', 9);
    assert.equal(second.querySelector('output').textContent, '9');
    assert.equal(first.querySelector('output').textContent, '0');
    assert.deepEqual(page.errors, []);
});

test('submits multipart values, parses error and success JSON, and ignores superseded responses', async t => {
    const requests = [];
    const page = fixture(t, `
        <form action="/save" method="post"
            data-fx-state='{"save":{"status":"idle"}}' data-fx="submit.prevent: submit-json(save)">
            <input name="name" value="Original" required>
            <button type="submit" name="mode" value="create">Save</button>
            <output data-fx-bind="text: save.status"></output>
        </form>
    `, { prepare(window) {
        window.fetch = (url, options) => new Promise(resolve => requests.push({ url, options, resolve }));
    } });
    const form = page.select('form');
    const submitter = page.select('button');
    form.requestSubmit(submitter);
    assert.equal(page.select('output').textContent, 'loading');
    assert.equal(requests[0].url.href, 'https://demo.example/save');
    assert.equal(requests[0].options.method, 'POST');
    assert.equal(requests[0].options.body.get('name'), 'Original');
    assert.equal(requests[0].options.body.get('mode'), 'create');

    page.select('input').value = 'Updated';
    form.requestSubmit(submitter);
    assert.equal(requests[0].options.signal.aborted, true);
    assert.equal(requests[1].options.body.get('name'), 'Updated');
    requests[1].resolve(new Response('{"errors":{"name":"Already taken"}}', {
        status: 422, headers: { 'Content-Type': 'application/problem+json' },
    }));
    await tick();
    assert.equal(page.select('output').textContent, 'error');
    assert.equal(page.runtime.getState('save').data.errors.name, 'Already taken');
    assert.equal(page.runtime.getState('save').httpStatus, 422);
    requests[0].resolve(new Response('{"name":"Stale"}', { headers: { 'Content-Type': 'application/json' } }));
    await tick();
    assert.equal(page.runtime.getState('save').status, 'error');

    form.requestSubmit(submitter);
    requests[2].resolve(new Response(null, { status: 204 }));
    await tick();
    assert.deepEqual(page.runtime.getState('save'), { status: 'success', data: null, error: null, httpStatus: 204 });
    assert.deepEqual(page.errors, []);
});

test('rejects cross-origin submissions and reports network and invalid response failures as form state', async t => {
    const page = fixture(t, `
        <form action="https://other.example/save" data-fx="submit.prevent: submit-json(save,PATCH)">
            <input name="name" value="Test"><button type="submit">Save</button>
        </form>
    `, { prepare(window) {
        window.fetch = () => { throw new TypeError('Offline'); };
    } });
    const form = page.select('form');
    form.requestSubmit();
    await tick();
    assert.match(page.errors[0], /same-origin/);
    form.action = '/save';
    form.requestSubmit();
    await tick();
    assert.equal(page.runtime.getState('save').status, 'error');
    assert.match(page.runtime.getState('save').error, /could not be completed/);
    page.window.fetch = async () => new Response('broken', { headers: { 'Content-Type': 'application/json' } });
    form.requestSubmit();
    await tick();
    assert.match(page.runtime.getState('save').error, /invalid JSON/);
});
