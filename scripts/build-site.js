import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';
import highlight from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import xml from 'highlight.js/lib/languages/xml';
import { Marked, Renderer } from 'marked';
import { groups, topics } from '../docs/catalog/index.js';
import { previewStyles } from '../docs/catalog/preview-styles.js';
import { renderPlayground } from './render-playground.js';

for (const [name, grammar] of Object.entries({ bash, css, javascript, xml })) {
    highlight.registerLanguage(name, grammar);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'dist');
const pages = [
    { input: 'docs/start.md', file: 'index.html', label: 'Guide' },
    { file: 'examples.html', label: 'Examples' },
    { input: 'docs/reference.md', file: 'reference.html', label: 'Reference' },
    { input: 'docs/recipes.md', file: 'recipes.html', label: 'Cookbook' },
    { input: 'docs/tooling.md', file: 'tooling.html', label: 'Check your HTML' },
    { input: 'docs/dynamic-state.md', file: 'dynamic-state.html', label: 'Dynamic lists' },
    { input: 'docs/composition.md', file: 'composition.html', label: 'Compose behavior' },
    { input: 'docs/inventory-tutorial.md', file: 'inventory-tutorial.html', label: 'Inventory tutorial' },
    { input: 'docs/laravel.md', file: 'laravel.html', label: 'Laravel + Blade' },
    { input: 'docs/troubleshooting.md', file: 'troubleshooting.html', label: 'Troubleshooting' },
];

const guides = [
    { input: 'docs/events.md', file: 'events.html', label: 'Event rules guide', groups: ['rules', 'events', 'modifiers'] },
    { input: 'docs/targets.md', file: 'targets.html', label: 'Targeting guide', groups: ['targets'] },
    { input: 'docs/forms.md', file: 'forms.html', label: 'Forms and requests guide', groups: ['actions'] },
    { input: 'docs/motion.md', file: 'motion.html', label: 'Motion guide', groups: ['effects'] },
    { input: 'docs/state.md', file: 'state.html', label: 'State and bindings guide', groups: ['bindings', 'arguments'] },
    { input: 'docs/integration.md', file: 'integration.html', label: 'Integration guide', groups: ['runtime'] },
];
const guidesByGroup = new Map(guides.flatMap(guide => guide.groups.map(group => [group, guide])));
const docsAliases = new Map([...pages, ...guides].filter(page => page.input)
    .map(page => ['./' + page.input.split('/').at(-1), './' + page.file]));

function escape(value) {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function snippet(text, label, id) {
    const language = label.toLowerCase();
    const code = highlight.getLanguage(language) ? highlight.highlight(text, { language }).value : escape(text);
    return '<div class="doc-snippet" data-fx="doc:copied: text(Copied) | wait(1.2s) | text(Copy code) -> find(.copy-code)">'
        + '<div class="snippet-toolbar"><span>' + escape(label) + '</span>'
        + '<button type="button" class="copy-code" aria-live="polite" data-fx="click: copy-text | emit(doc:copied) -> #' + id + '">Copy code</button></div>'
        + '<pre tabindex="0" aria-label="' + escape(label) + ' code example"><code id="' + id + '">' + code + '</code></pre></div>\n';
}

function renderMarkdown(source) {
    const slugger = new GithubSlugger();
    const headings = [];
    let nextSnippet = 0;
    const markdown = new Marked();

    markdown.use({ renderer: {
        heading({ depth, text, tokens }) {
            const label = text.replaceAll('`', '');
            const id = slugger.slug(label);
            if (depth === 2 || depth === 3) headings.push({ id, label, depth });
            return '<h' + depth + ' id="' + escape(id) + '">' + this.parser.parseInline(tokens) + '</h' + depth + '>\n';
        },
        code({ text, lang }) {
            return snippet(text, (lang || 'example').split(/\s+/)[0], 'snippet-' + ++nextSnippet);
        },
        link(token) {
            const href = docsAliases.get(token.href) ?? token.href;
            return Renderer.prototype.link.call(this, { ...token, href });
        },
        table(token) {
            return '<div class="doc-table">' + Renderer.prototype.table.call(this, token) + '</div>\n';
        },
    } });

    return { article: markdown.parse(source), headings };
}

function renderTopic(topic, group) {
    const slugger = new GithubSlugger();
    const headings = [];
    function section(label, depth = 2) {
        const id = slugger.slug(label);
        headings.push({ id, label, depth });
        return '<h' + depth + ' id="' + id + '">' + escape(label) + '</h' + depth + '>';
    }

    const explanation = topic.explanation
        ? section('How it works') + renderMarkdown(topic.explanation).article
        : '';
    const syntax = section('Syntax') + snippet(topic.syntax, 'Syntax', 'syntax-code');
    const examples = section('Examples') + topic.examples.map((example, index) => {
        const preview = example.live
            ? '<div class="live-example"><div class="live-label">Live preview</div><div class="preview-stage">' + example.source + '</div></div>'
            : '';
        const comment = example.language === 'html' && example.instructions && !example.source.startsWith('<!--')
            ? '<!-- ' + example.instructions.replaceAll('--', '–') + ' -->\n'
            : '';
        const styles = previewStyles.filter(style => style.usedBy.test(example.source)).map(style => style.css);
        const styleSnippet = styles.length ? snippet(styles.join('\n\n'), 'CSS', 'example-style-' + (index + 1)) : '';
        return section(example.title, 3)
            + (example.instructions ? '<p>' + escape(example.instructions) + '</p>' : '')
            + preview + snippet(comment + example.source, example.language, 'example-' + (index + 1)) + styleSnippet;
    }).join('\n');
    const notes = topic.notes.length
        ? section('Behavior') + '<ul>' + topic.notes.map(note => '<li>' + escape(note) + '</li>').join('') + '</ul>'
        : '';
    const index = group.pages.indexOf(topic);
    const previous = group.pages[index - 1];
    const next = group.pages[index + 1];
    const related = [previous, next].filter(Boolean).map(item => '<a href="./' + item.id + '.html"><span>'
        + (item === previous ? 'Previous topic' : 'Next topic') + '</span>' + escape(item.title) + '</a>').join('');
    const heading = '<p class="doc-kicker"><a href="examples.html#' + group.id + '">' + group.label + '</a></p>'
        + '<h1>' + escape(topic.title) + '</h1><p class="doc-lead">' + escape(topic.summary) + '</p>';
    return { article: heading + explanation + syntax + examples + notes
        + '<nav class="topic-step" aria-label="Adjacent topics">' + related + '</nav>', headings };
}

function renderIndex() {
    const featured = [
        ['../demo/', 'Launch a signal', 'Trigger a custom event and watch an animation sequence reach its target.'],
        ['./rule-scope.html', 'Run independent components', 'Try two menus and two dialogs that reuse the same state keys and references.'],
        ['./effect-fade-in.html', 'Explore an animation preset', 'Play the effect, inspect its timing, and copy the markup.'],
    ];
    const spotlight = '<section aria-labelledby="featured"><h2 id="featured">Start with a live example</h2>'
        + '<ul class="topic-index spotlight">' + featured.map(([href, title, description]) =>
            '<li><a href="' + href + '"><strong>' + title + ' <span aria-hidden="true">↗</span></strong><span>'
            + description + '</span></a></li>').join('') + '</ul></section>';
    const article = '<h1>Examples</h1><p class="doc-lead">Explore a feature, try it in the browser, and copy the markup into your project.</p>'
        + spotlight
        + groups.map(group => '<section aria-labelledby="' + group.id + '"><h2 id="' + group.id + '">' + group.label + '</h2>'
            + '<p>' + navLink(guidesByGroup.get(group.id)) + '</p>'
            + '<ul class="topic-index">' + group.pages.map(item => '<li><a href="./' + item.id + '.html"><strong>' + escape(item.title)
                + '</strong><span>' + escape(item.summary) + '</span></a></li>').join('') + '</ul></section>').join('');
    return { article, headings: [{ id: 'featured', label: 'Start with a live example', depth: 2 },
        ...groups.map(group => ({ id: group.id, label: group.label, depth: 2 }))] };
}

function navLink(item, current = {}) {
    return '<a href="./' + item.file + '"' + (item.file === current.file ? ' aria-current="page"' : '') + '>'
        + escape(item.label) + '</a>';
}

function renderTopics(page) {
    const topicGroups = groups.map(group => {
        const guide = guidesByGroup.get(group.id);
        const guidePage = guide.groups[0] === group.id ? page : undefined;
        const isCurrent = guide.file === guidePage?.file || group.pages.some(topic => topic.id + '.html' === page.file);
        const links = group.pages.map(item => {
            const search = [group.label, item.id, item.title, item.syntax, item.summary].join(' ').toLowerCase();
            return '<li data-topic="' + escape(search) + '">'
                + navLink({ file: item.id + '.html', label: item.title }, page) + '</li>';
        }).join('');
        return '<details class="topic-group"' + (isCurrent ? ' open' : '') + '><summary>' + group.label + '</summary>'
            + '<ul><li data-topic="' + escape(guide.label.toLowerCase()) + '">' + navLink(guide, guidePage) + '</li>' + links + '</ul></details>';
    }).join('');
    return '<aside class="doc-topics"><details class="topic-menu"><summary>Documentation menu</summary>'
        + '<nav aria-label="Documentation topics"><label for="topic-search">Find a topic</label>'
        + '<input id="topic-search" type="search" placeholder="Search topics…" autocomplete="off" spellcheck="false">'
        + '<p id="search-status" role="status" hidden></p>'
        + '<div class="topic-roots">' + pages.map(item => navLink(item, page)).join('') + '</div>'
        + topicGroups + '</nav></details></aside>';
}

function layout(page, article, headings) {
    const toc = headings.map(item => '<li class="depth-' + item.depth + '"><a href="#'
        + escape(item.id) + '">' + escape(item.label) + '</a></li>').join('');
    const description = page.summary || 'Documentation and examples for declarative browser interactions with DOM Effects.';
    return '<!doctype html>\n<html lang="en">\n<head>\n'
        + '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        + '<title>' + escape(page.label) + ' · DOM Effects</title>\n'
        + '<meta name="description" content="' + escape(description) + '">\n'
        + '<link rel="stylesheet" href="../demo/styles.css">\n<link rel="stylesheet" href="./styles.css">\n'
        + '<script type="module" src="../src/auto.js"></script>\n<script type="module" src="./navigation.js"></script>\n</head>\n<body>'
        + '<a class="skip-link" href="#documentation">Skip to documentation</a>'
        + '<header class="site-header doc-header"><div class="wrap nav"><a class="brand" href="./">DOM Effects</a>'
        + '<nav aria-label="Site navigation">' + navLink(pages[1], page) + '<a href="../demo/">Playground</a>'
        + '<a href="https://github.com/yazan-alnugnugh/dom-effects">GitHub</a></nav></div></header>'
        + '<div class="wrap docs-layout">' + renderTopics(page)
        + '<aside class="doc-outline"><details class="outline-toggle"><summary>On this page</summary><ol>' + toc + '</ol></details>'
        + '<nav class="outline-desktop" aria-label="On this page"><strong>On this page</strong><ol>' + toc + '</ol></nav></aside>'
        + '<main id="documentation" class="doc-article" tabindex="-1">' + article + '</main></div>'
        + '<footer class="wrap footer"><a href="../demo/">DOM Effects playground</a>'
        + '<a href="https://github.com/yazan-alnugnugh/dom-effects">GitHub</a></footer></body></html>\n';
}

// A quiet, short tone for the native media event example. The user starts playback.
function audioFixture() {
    const rate = 8000;
    const frames = rate * 2;
    const wav = Buffer.alloc(44 + frames * 2);
    wav.write('RIFF', 0);
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(rate, 24);
    wav.writeUInt32LE(rate * 2, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(frames * 2, 40);
    for (let index = 0; index < frames; index++) {
        const envelope = Math.min(1, index / 160, (frames - index - 1) / 160);
        wav.writeInt16LE(Math.round(900 * envelope * Math.sin(2 * Math.PI * 440 * index / rate)), 44 + index * 2);
    }
    return wav;
}

await mkdir(join(output, 'docs'), { recursive: true });
await cp(join(root, 'src'), join(output, 'src'), { recursive: true });
await cp(join(root, 'demo'), join(output, 'demo'), { recursive: true });
const playground = await readFile(join(root, 'demo/index.html'), 'utf8');
await writeFile(join(output, 'demo/index.html'), renderPlayground(playground));
for (const file of ['styles.css', 'navigation.js']) {
    await cp(join(root, 'docs', file), join(output, 'docs', file));
}
await cp(join(root, 'demo/example.json'), join(output, 'docs/example.json'));
await writeFile(join(output, 'docs/sample.wav'), audioFixture());
for (const page of [...pages, ...guides]) {
    const rendered = page.input ? renderMarkdown(await readFile(join(root, page.input), 'utf8')) : renderIndex();
    await writeFile(join(output, 'docs', page.file), layout(page, rendered.article, rendered.headings));
}
for (const group of groups) {
    for (const topic of group.pages) {
        const { article, headings } = renderTopic(topic, group);
        const file = topic.id + '.html';
        await writeFile(join(output, 'docs', file), layout({ file, label: topic.title, summary: topic.summary }, article, headings));
    }
}
await writeFile(join(output, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    + '<meta http-equiv="refresh" content="0; url=./demo/"><title>DOM Effects</title></head>'
    + '<body><a href="./demo/">DOM Effects playground</a> · <a href="./docs/">Documentation</a></body></html>\n');
await writeFile(join(output, '.nojekyll'), '');
console.log('Built playground, guides, and ' + topics.length + ' example pages in dist/.');
