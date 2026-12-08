import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { renderPlayground } from '../scripts/render-playground.js';
import { createEffects } from '../src/index.js';

test('each playground card keeps its rule preview and copies the annotated HTML', async t => {
    const source = await readFile(new URL('../demo/index.html', import.meta.url), 'utf8');
    const { window } = new JSDOM(renderPlayground(source), { url: 'https://demo.example/' });
    const copied = [];
    const errors = [];
    Object.defineProperty(window.navigator, 'clipboard', {
        value: { writeText: async value => { copied.push(value); } },
    });
    const runtime = createEffects(window.document, { onError: issue => errors.push(issue.error.message) });
    t.after(() => { runtime.destroy(); window.close(); });

    const cards = [...window.document.querySelectorAll('.signal-box, #examples .card')];
    assert.equal(cards.length, 7);
    for (const card of cards) {
        assert(card.querySelector('.example-quick code').textContent.includes('('));
        const details = card.querySelector('details');
        assert.equal(details.open, false);
        details.open = true;

        const snippet = details.querySelector('pre code');
        assert.equal(snippet.children.length, 0);
        assert.match(snippet.textContent, /<!-- .+ -->/);
        assert.match(snippet.textContent, /data-fx=/);
        const button = details.querySelector('.copy-html');
        button.click();
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(copied.at(-1), snippet.textContent);
        assert.equal(button.textContent, 'Copied');
    }
    assert.deepEqual(errors, []);
});
