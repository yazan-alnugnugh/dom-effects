import highlight from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import php from 'highlight.js/lib/languages/php';
import xml from 'highlight.js/lib/languages/xml';
import { parseFragment, serialize } from 'parse5';
import { actions } from '../src/actions.js';
import { effects } from '../src/effects.js';

for (const [name, grammar] of Object.entries({ bash, css, javascript, json, php, xml })) {
    highlight.registerLanguage(name, grammar);
}

// The DOM Effects DSL isn't JavaScript: hyphenated actions, stages, target arrows,
// named state references, and durations have their own presentation.
highlight.registerLanguage('fx', hljs => ({
    name: 'DOM Effects',
    keywords: {
        $pattern: /[\w-]+/,
        keyword: 'click dblclick hover hover-out init enter-view leave-view resize-element submit input change focus focusin focusout blur keydown keyup scroll load error play ended event scope',
        built_in: [...actions.keys(), ...effects.keys(), 'action', 'effect', 'modifier', 'set-state', 'find', 'closest', 'ref', 'all'].join(' '),
        literal: 'true false null undefined self parent next previous target',
    },
    contains: [
        hljs.QUOTE_STRING_MODE,
        hljs.APOS_STRING_MODE,
        { scope: 'variable', match: /(?:\$|@)[\w-]+(?:\.[\w-]+)*/ },
        { scope: 'number', match: /\b(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)?\b/ },
        { scope: 'selector-id', match: /#[\w-]+/ },
        { scope: 'selector-class', match: /\.[A-Za-z_][\w-]*/ },
        { scope: 'operator', match: /->|&&|\|\||[|:;,=!<>+*%?]/ },
    ],
}));

highlight.registerLanguage('blade', hljs => {
    const markup = xml(hljs);
    return {
        ...markup,
        name: 'Laravel Blade',
        aliases: [],
        contains: [
            { scope: 'comment', begin: /\{\{--/, end: /--\}\}/ },
            { begin: /\{\{/, end: /\}\}/, beginScope: 'meta', endScope: 'meta', subLanguage: 'php' },
            { begin: /\{!!/, end: /!!\}/, beginScope: 'meta', endScope: 'meta', subLanguage: 'php' },
            { scope: 'keyword', match: /@(?:vite|csrf|method|if|elseif|else|endif|unless|endunless|foreach|endforeach|forelse|endforelse|for|endfor|while|endwhile|include|extends|section|endsection|yield|auth|endauth|guest|endguest|php|endphp|error|enderror|isset|endisset|empty|endempty|switch|case|break|default|endswitch)\b/ },
            ...markup.contains,
        ],
    };
});

const languageAliases = { html: 'xml', js: 'javascript', sh: 'bash', shell: 'bash', syntax: 'fx' };
const labels = { xml: 'HTML', javascript: 'JavaScript', bash: 'Terminal', css: 'CSS', json: 'JSON', php: 'PHP', blade: 'Blade', fx: 'DOM Effects', text: 'Text', example: 'Example' };
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const textOf = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(textOf).join('');
const isToken = (node, name) => node?.tagName === 'span' && node.attrs.some(attr => attr.name === 'class' && attr.value.split(' ').includes(name));
const fxAttributes = /^(?:data-)?fx(?:-bind|-compute|-each|-key|-url|-persist)?$/i;

// Work on tokens emitted by highlight.js, not the original HTML as executable
// markup. Only real, lexed attribute-value pairs are decorated. Parsing the
// escaped highlighter output retains the exact original code for Copy code.
function highlightAttributeValues(markup) {
    const fragment = parseFragment(markup);
    function walk(node) {
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) {
            const attr = children[i];
            const separator = children[i + 1];
            const value = children[i + 2];
            if (isToken(attr, 'hljs-attr') && separator?.nodeName === '#text'
                && /^\s*=\s*$/.test(separator.value) && isToken(value, 'hljs-string')) {
                const name = textOf(attr);
                const language = /^(?:data-)?fx-state$/i.test(name) ? 'json' : fxAttributes.test(name) ? 'fx' : null;
                if (language) {
                    const original = textOf(value);
                    const quote = /^["']/.test(original) && original.at(-1) === original[0] && original.length > 1 ? original[0] : '';
                    const content = quote ? original.slice(1, -1) : original;
                    const styled = highlight.highlight(content, { language, ignoreIllegals: true }).value;
                    const inner = parseFragment(escape(quote) + styled + escape(quote));
                    value.childNodes = inner.childNodes;
                    for (const child of value.childNodes) child.parentNode = value;
                    value.attrs = [{ name: 'class', value: 'hljs-fx-attribute-value' }];
                }
            }
            walk(attr);
        }
    }
    walk(fragment);
    return serialize(fragment);
}

export function renderCode(text, label) {
    const normalized = label.toLowerCase();
    const language = languageAliases[normalized] ?? normalized;
    const known = highlight.getLanguage(language);
    const result = known ? highlight.highlight(text, { language, ignoreIllegals: true }).value : escape(text);
    return {
        language: known ? language : 'text',
        label: Object.hasOwn(labels, language) ? labels[language] : label,
        html: language === 'xml' || language === 'blade' ? highlightAttributeValues(result) : result,
    };
}
