import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createEffects } from '../src/index.js';

const guide = await readFile(new URL('../docs/laravel.md', import.meta.url), 'utf8');
const blade = guide.match(/<!-- laravel-profile-view -->\s*```blade\n([\s\S]*?)\n```/)[1];

// Model the Blade-rendered HTML in a browser fixture; PHP/Laravel itself is not run.
const rendered = blade
    // Blade removes its comments before the HTML reaches the browser.
    .replace(/\{\{--[\s\S]*?--\}\}/g, '')
    .replace("@vite('resources/js/app.js')", '')
    .replace(/@if \(session\('status'\)\)[\s\S]*?@endif/, '')
    .replace("{{ route('dom-effects.profile.update') }}", '/dom-effects-profile')
    .replace('@csrf', '<input type="hidden" name="_token" value="example-csrf-token">')
    .replace("{{ old('name', $user->name) }}", 'Original')
    .replace("{{ $errors->first('name') }}", 'Server feedback');

test('Laravel guide form sends CSRF and multipart fields, displays 422, success and network feedback', async t => {
    assert.ok(!rendered.includes('{{') && !rendered.includes('@csrf'));
    const { window } = new JSDOM(rendered, { url: 'https://example.test/dom-effects-profile' });
    const requests = [];
    const errors = [];
    window.fetch = (url, options) => new Promise((resolve, reject) => requests.push({ url, options, resolve, reject }));
    const runtime = createEffects(window.document, { onError: ({ error }) => errors.push(error.message) });
    t.after(() => { runtime.destroy(); window.close(); });

    const form = window.document.querySelector('form');
    const button = form.querySelector('button');
    const name = form.querySelector('#name');
    const fieldError = form.querySelector('#name-error');
    const previousError = form.querySelector('#server-name-error');
    const loading = form.querySelector('[fx-bind="visible: save.status(loading)"]');
    const success = form.querySelector('[fx-bind="visible: save.status(success)"]');
    const generalError = form.querySelector('[fx-bind="text: save.error"]');
    const tick = () => new Promise(resolve => setTimeout(resolve, 0));
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

    assert.equal(previousError.hidden, false);
    assert.equal(success.hidden, true);
    form.requestSubmit(button);
    assert.equal(button.disabled, true);
    assert.equal(loading.hidden, false);
    assert.equal(previousError.hidden, true);
    assert.equal(requests[0].url.href, 'https://example.test/dom-effects-profile');
    assert.equal(requests[0].options.body.get('_token'), 'example-csrf-token');
    assert.equal(requests[0].options.body.get('name'), 'Original');
    assert.equal(requests[0].options.method, 'POST');
    assert.equal(requests[0].options.headers.Accept, 'application/json');
    assert.equal(requests[0].options.credentials, 'same-origin');

    requests[0].resolve(json({ message: 'Invalid name.', errors: { name: ['Please enter a name.'] } }, 422));
    await tick();
    assert.equal(fieldError.textContent, 'Please enter a name.');
    assert.equal(button.disabled, false);
    assert.equal(loading.hidden, true);
    assert.equal(success.hidden, true);

    name.value = 'Updated';
    form.requestSubmit(button);
    requests[1].resolve(json({ message: 'Profile saved.' }));
    await tick();
    assert.equal(fieldError.textContent, '');
    assert.equal(success.hidden, false);
    assert.equal(button.disabled, false);

    form.requestSubmit(button);
    requests[2].reject(new TypeError('Offline'));
    await tick();
    assert.equal(success.hidden, true);
    assert.match(generalError.textContent, /could not be completed/i);
    assert.equal(button.disabled, false);
    assert.deepEqual(errors, []);
});
