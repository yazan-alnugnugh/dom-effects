#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { parse } from 'parse5';
import { inspectAttributes } from '../src/validation.js';

const help = `Usage: dom-effects-check [options] file.html [additional files]

  --action NAME       Declare a custom action (repeatable).
  --effect NAME       Declare a custom effect (repeatable).
  --strict-classes    Check class shortcuts that start with a known event.
  --format FORMAT     text or json. Defaults to text.
  --help              Show this usage.`;

function inspectFile(source, file, options) {
    const tree = parse(source, { sourceCodeLocationInfo: true });
    const diagnostics = [];
    const nodes = [tree];
    while (nodes.length) {
        const node = nodes.pop();
        if (node.content) nodes.push(node.content);
        if (node.childNodes) nodes.push(...[...node.childNodes].reverse());
        if (!node.attrs?.length || !node.sourceCodeLocation?.attrs) continue;
        const attributes = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
        for (const issue of inspectAttributes(attributes, node.tagName, options)) {
            const location = node.sourceCodeLocation.attrs[issue.attribute];
            diagnostics.push({ file, line: location.startLine, column: location.startCol, ...issue });
        }
    }
    return diagnostics.sort((left, right) => left.line - right.line || left.column - right.column);
}

async function main() {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            action: { type: 'string', multiple: true },
            effect: { type: 'string', multiple: true },
            'strict-classes': { type: 'boolean' },
            format: { type: 'string', default: 'text' },
            help: { type: 'boolean' },
        },
    });
    if (values.help) {
        console.log(help);
        return;
    }
    if (!positionals.length) throw new Error(help);
    if (!['text', 'json'].includes(values.format)) throw new Error('--format must be text or json.');

    const options = {
        actions: new Set(values.action),
        effects: new Set(values.effect),
        strictClasses: values['strict-classes'],
    };
    const results = await Promise.all(positionals.map(async file => inspectFile(await readFile(file, 'utf8'), file, options)));
    const diagnostics = results.flat();
    if (values.format === 'json') console.log(JSON.stringify(diagnostics, null, 2));
    else {
        for (const issue of diagnostics) {
            console.error(`${issue.file}:${issue.line}:${issue.column}: ${issue.attribute}: ${issue.message}`);
        }
    }
    if (diagnostics.length) process.exitCode = 1;
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 2;
});
