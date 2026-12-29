import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { Marked } from 'marked';
import { parseFragment } from 'parse5';
import { topics } from '../docs/catalog/index.js';
import { renderCode } from '../scripts/docs-highlight.js';

const textOf = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(textOf).join('');
const roundTrip = (source, language) => assert.equal(textOf(parseFragment(renderCode(source, language).html)), source);

test('all fenced documentation and catalog snippets preserve the exact source text', async () => {
    const markdown = new Marked();
    let count = 0;
    for (const file of (await readdir(new URL('../docs/', import.meta.url))).filter(file => file.endsWith('.md'))) {
        const tokens = markdown.lexer(await readFile(new URL('../docs/' + file, import.meta.url), 'utf8'));
        markdown.walkTokens(tokens, token => {
            if (token.type !== 'code') return;
            roundTrip(token.text, (token.lang || 'example').split(/\s+/)[0]);
            count++;
        });
    }
    for (const topic of topics) {
        roundTrip(topic.syntax, topic.id.startsWith('api-') ? 'js' : 'fx');
        for (const example of topic.examples) roundTrip(example.source, example.language);
    }
    assert.ok(count > 60);
});

test('custom FX grammar, embedded attributes and Laravel languages have distinct tokens', () => {
    const fx = renderCode('click: show, fade-in(240ms) | wait(1s) -> #notice', 'fx');
    assert.equal(fx.label, 'DOM Effects');
    for (const token of ['keyword', 'built_in', 'number', 'operator', 'selector-id']) assert.match(fx.html, new RegExp('hljs-' + token));
    const html = renderCode('<button fx="click: hide -> #notice" data-fx-state=\'{"ok":true}\' title="click: hide">Example</button>', 'html');
    assert.match(html.html, /hljs-name/);
    assert.match(html.html, /hljs-fx-attribute-value/);
    assert.match(html.html, /hljs-built_in/);
    assert.match(html.html, /hljs-literal/);
    assert.match(html.html, /hljs-string[^>]*>[^<]*click: hide/);
    const blade = renderCode('<form method="post">\n@csrf\n{{ $user->name }}\n</form>', 'blade');
    assert.match(blade.html, /hljs-keyword[^>]*>@csrf/);
    assert.match(blade.html, /hljs-variable/);
    assert.match(renderCode('return $user->name;', 'php').html, /hljs-keyword/);
    assert.match(renderCode('{"a":true}', 'json').html, /hljs-literal/);
    assert.equal(renderCode('npm install x', 'sh').label, 'Terminal');
});

test('quoted strings, entities, and arbitrary markup stay inert and copy unchanged', () => {
    const source = '<button fx=\'click: text("A &amp; B") -> #item\'>Click</button>\n<script>alert(1)</script>';
    roundTrip(source, 'html');
    roundTrip(source, 'unrecognized');
    const html = renderCode(source, 'html').html;
    assert.equal(parseFragment(html).childNodes.some(node => node.tagName === 'script' || node.tagName === 'button'), false);
});
