import { parse } from 'parse5';

const escapeHTML = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function renderPlayground(page) {
    const sources = new Map();
    const walk = node => {
        const key = node.attrs?.find(attribute => attribute.name === 'data-example')?.value;
        if (key) {
            const { startOffset, endOffset, startCol } = node.sourceCodeLocation;
            const snippet = page.slice(startOffset, endOffset);
            const indent = ' '.repeat(startCol - 1);
            sources.set(key, snippet.replaceAll('\n' + indent, '\n').replace(' data-example="' + key + '"', ''));
        }
        node.childNodes?.forEach(walk);
    };
    walk(parse(page, { sourceCodeLocationInfo: true }));
    return page.replace(/<!-- source:([a-z]+) -->/g, (_, key) => {
        const source = sources.get(key);
        if (!source) throw new Error('Missing playground example: ' + key);
        const id = key + '-html';
        return `<details class="example-source"
                        data-fx="html:copied: text(Copied) | wait(1.2s) | text(Copy HTML) -> find(.copy-html)">
                        <summary><span class="source-icon" aria-hidden="true">&lt;/&gt;</span> View HTML</summary>
                        <div class="source-toolbar">
                            <button class="copy-html" type="button" aria-live="polite"
                                data-fx="click: copy-text | emit(html:copied) -> #${id}">Copy HTML</button>
                        </div>
                        <pre tabindex="0" aria-label="HTML source"><code id="${id}">${escapeHTML(source)}</code></pre>
                    </details>`;
    });
}
