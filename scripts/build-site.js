import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';
import { Marked, Renderer } from 'marked';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'dist');
const pages = [
    { input: 'README.md', file: 'index.html', label: 'Guide' },
    { input: 'docs/reference.md', file: 'reference.html', label: 'Reference' },
    { input: 'docs/recipes.md', file: 'recipes.html', label: 'Cookbook' },
];

function escape(value) {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function renderMarkdown(source) {
    const slugger = new GithubSlugger();
    const headings = [];
    let snippet = 0;
    const markdown = new Marked();

    markdown.use({ renderer: {
        heading({ depth, text, tokens }) {
            const label = text.replaceAll('`', '');
            const id = slugger.slug(label);
            if (depth === 2 || depth === 3) headings.push({ id, label, depth });
            return '<h' + depth + ' id="' + escape(id) + '">' + this.parser.parseInline(tokens) + '</h' + depth + '>\n';
        },
        code({ text, lang }) {
            const id = 'snippet-' + ++snippet;
            const label = (lang || 'example').split(/\s+/)[0];
            return '<div class="doc-snippet" data-fx="doc:copied: text(Copied) | wait(1.2s) | text(Copy code) -> find(.copy-code)">'
                + '<div class="snippet-toolbar"><span>' + escape(label) + '</span>'
                + '<button type="button" class="copy-code" aria-live="polite" data-fx="click: copy-text | emit(doc:copied) -> #' + id + '">Copy code</button></div>'
                + '<pre tabindex="0" aria-label="' + escape(label) + ' code example"><code id="' + id + '">' + escape(text) + '</code></pre></div>\n';
        },
        table(token) {
            return '<div class="doc-table">' + Renderer.prototype.table.call(this, token) + '</div>\n';
        },
        link(token) {
            const aliases = {
                './docs/reference.md': './reference.html',
                './docs/recipes.md': './recipes.html',
                'https://yazan-alnugnugh.github.io/dom-effects/demo/': '../demo/',
            };
            return Renderer.prototype.link.call(this, { ...token, href: aliases[token.href] || token.href });
        },
    } });

    return { article: markdown.parse(source), headings };
}

function layout(page, article, headings) {
    const navigation = pages.map(item => '<a href="./' + item.file + '"' +
        (item.file === page.file ? ' aria-current="page"' : '') + '>' + item.label + '</a>').join('');
    const toc = headings.map(item => '<li class="depth-' + item.depth + '"><a href="#' +
        escape(item.id) + '">' + escape(item.label) + '</a></li>').join('');
    return '<!doctype html>\n<html lang="en">\n<head>\n'
        + '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        + '<title>DOM Effects | ' + page.label + '</title>\n'
        + '<meta name="description" content="Documentation for DOM Effects, a declarative JavaScript library for browser interactions.">\n'
        + '<link rel="stylesheet" href="../demo/styles.css">\n<link rel="stylesheet" href="./styles.css">\n'
        + '<script type="module" src="../src/auto.js"></script>\n</head>\n<body>'
        + '<a class="skip-link" href="#documentation">Skip to documentation</a>'
        + '<header class="site-header"><div class="wrap nav"><a class="brand" href="../demo/">DOM Effects</a>'
        + '<nav aria-label="Documentation pages">' + navigation + '<a href="../demo/">Playground</a></nav></div></header>'
        + '<main id="documentation" class="wrap docs-layout"><aside class="doc-outline">'
        + '<details class="outline-toggle"><summary>On this page</summary><ol>' + toc + '</ol></details>'
        + '<nav class="outline-desktop" aria-label="On this page"><strong>On this page</strong><ol>' + toc + '</ol></nav>'
        + '</aside><article class="doc-article">' + article + '</article></main>'
        + '<footer class="wrap footer"><a href="../demo/">DOM Effects playground</a>'
        + '<a href="https://github.com/yazan-alnugnugh/dom-effects">GitHub</a></footer>'
        + '</body></html>\n';
}

await mkdir(join(output, 'docs'), { recursive: true });
await cp(join(root, 'src'), join(output, 'src'), { recursive: true });
await cp(join(root, 'demo'), join(output, 'demo'), { recursive: true });
await cp(join(root, 'docs/styles.css'), join(output, 'docs/styles.css'));
for (const page of pages) {
    const source = await readFile(join(root, page.input), 'utf8');
    const { article, headings } = renderMarkdown(source);
    await writeFile(join(output, 'docs', page.file), layout(page, article, headings));
}
await writeFile(join(output, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    + '<meta http-equiv="refresh" content="0; url=./demo/"><title>DOM Effects</title></head>'
    + '<body><a href="./demo/">DOM Effects playground</a> · <a href="./docs/">Documentation</a></body></html>\n');
await writeFile(join(output, '.nojekyll'), '');
console.log('Static playground and documentation built in dist/.');
