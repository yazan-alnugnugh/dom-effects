import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const check = fileURLToPath(new URL('../cli/check.js', import.meta.url));

test('checks real HTML with source positions and reports syntax, bindings and unknown actions', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'dom-effects-check-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, 'example with spaces.html');
    await writeFile(file, `<!doctype html>
<body data-fx="click.unknown: toggle">
  <template>
    <button data-fx="click: missing-action | wait(no)">Try</button>
    <div class="layout.v2 click.fdade.300ms" data-fx-bind="text: +"></div>
  </template>
  <form data-fx="submit.prevent: submit-json(save)" data-fx-state='{"save":{"status":"idle"}}'></form>
  <script>const markup = '<div data-fx="Click invalid"></div>';</script>
</body>`);
    const run = spawnSync(process.execPath, [check, '--format', 'json', '--strict-classes', file], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    const issues = JSON.parse(run.stdout);
    assert.deepEqual(issues.map(issue => issue.line), [2, 4, 4, 5, 5]);
    assert.deepEqual(issues.map(issue => issue.column), [7, 13, 13, 10, 46]);
    assert.match(issues[0].message, /event modifier/);
    assert.match(issues[1].message, /missing-action/);
    assert.match(issues[2].message, /Invalid time/);
    assert.match(issues[3].message, /shortcut/);
    assert.equal(issues[4].file, file);
});

test('accepts declared extensions and existing demo markup', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'dom-effects-custom-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, 'extensions.html');
    await writeFile(file, '<button class="click.soft-glow.200ms" data-fx="click: mark-ready, soft-glow">Try</button>');
    const output = execFileSync(process.execPath,
        [check, '--strict-classes', '--action', 'mark-ready', '--effect', 'soft-glow', '--format', 'json', file], { encoding: 'utf8' });
    assert.deepEqual(JSON.parse(output), []);
    const demo = fileURLToPath(new URL('../demo/index.html', import.meta.url));
    execFileSync(process.execPath, [check, demo]);
});

test('reports the written name and location for shorthand attributes', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'dom-effects-aliases-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, 'short.html');
    await writeFile(file, `<button fx="click: misspelled">Try</button>
<template fx-each="items"><p fx-bind="text: item.name"></p></template>
<button fx="click: ignored" data-fx="click: show">Try again</button>`);
    const run = spawnSync(process.execPath, [check, '--format', 'json', file], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    const issues = JSON.parse(run.stdout);
    assert.deepEqual(issues.map(({ attribute, line, column }) => [attribute, line, column]),
        [['fx', 1, 9], ['fx-each', 2, 11]]);
});
