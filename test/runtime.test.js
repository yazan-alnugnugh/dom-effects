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
