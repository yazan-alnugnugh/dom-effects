import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { topics } from '../docs/catalog/index.js';
import { actions } from '../src/actions.js';
import { effects } from '../src/effects.js';
import { createEffects } from '../src/index.js';
import { parseRules } from '../src/parser.js';

test('every built-in action, effect and modifier has its own runnable example', () => {
    const byId = new Map(topics.map(topic => [topic.id, topic]));
    assert.equal(byId.size, topics.length);
    const modifiers = ['once', 'self', 'outside', 'capture', 'prevent', 'stop', 'trusted',
        'key', 'button', 'ctrl', 'alt', 'shift', 'meta', 'debounce', 'throttle', 'when', 'state'];
    const categories = [['action', actions.keys()], ['effect', effects.keys()], ['modifier', modifiers]];
    for (const [category, names] of categories) {
        for (const name of names) {
            const id = category + '-' + name;
            assert.ok(byId.get(id)?.examples.some(example => example.live), id);
        }
    }
});

test('live examples load valid rules with unique IDs and known actions', async t => {
    for (const topic of topics) {
        assert.ok(topic.examples.length, topic.id);
        const source = topic.examples.filter(example => example.live).map(example => example.source).join('\n');
        if (!source) continue;
        await t.test(topic.id, () => {
            const { window } = new JSDOM(source, { url: 'https://example.test/' });
            try {
                const { document } = window;
                const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
                assert.equal(new Set(ids).size, ids.length, 'Duplicate preview element ID');
                for (const element of document.querySelectorAll('[data-fx]')) {
                    const { rules, errors } = parseRules(element.dataset.fx);
                    assert.deepEqual(errors, []);
                    for (const rule of rules) {
                        for (const stage of rule.stages) {
                            for (const { name } of stage) {
                                assert.ok(actions.has(name) || effects.has(name), 'Unknown behavior ' + name);
                            }
                        }
                    }
                }

                const reported = [];
                const runtime = createEffects(document, { onError: ({ error }) => reported.push(error.message) });
                runtime.destroy();
                assert.deepEqual(reported, []);
            } finally {
                window.close();
            }
        });
    }
});
