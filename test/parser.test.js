import assert from 'node:assert/strict';
import test from 'node:test';
import { parseClassRule, parseRules, parseTime, splitTopLevel } from '../src/parser.js';

test('reads dotted animations with directions and fractional seconds', () => {
    const effects = new Set(['fade-in', 'slide-up', 'pulse']);
    assert.deepEqual(parseClassRule('hover.fade.in.3', effects), {
        event: 'hover', scope: 'self', target: 'self', modifiers: [], input: 'hover.fade.in.3',
        stages: [[{ name: 'fade-in', args: ['3'] }]], prime: true,
    });
    assert.equal(parseClassRule('window.resize.slide.up.0.35', effects).stages[0][0].args[0], '0.35');
    assert.equal(parseClassRule('button.primary', effects), null);
    assert.equal(parseClassRule('click.pulse.nope', effects), null);
    assert.equal(parseTime('3'), 3000);
    assert.equal(parseTime('350ms'), 350);
    assert.equal(parseTime('.25s'), 250);
    assert.throws(() => parseTime('-1s'), SyntaxError);
});

test('parses timelines, selectors, event namespaces, quotes, and structured arguments', () => {
    const { rules, errors } = parseRules(
        'keydown.key(Enter, Space).once: text("Ready; now"), fade-in(.2s, 0s, cubic-bezier(.2,.8,.2,1)) | wait(1s) -> find(".child, #hero"); '
        + 'cart:updated: emit(sync, {"items":2,"name":"Bag"}); window.resize.throttle(200ms): pulse',
    );
    assert.equal(errors.length, 0);
    assert.equal(rules.length, 3);
    assert.deepEqual(rules[0].modifiers[0].args, ['Enter', 'Space']);
    assert.equal(rules[0].stages[0][0].args[0], 'Ready; now');
    assert.equal(rules[0].stages[0][1].args[2], 'cubic-bezier(.2,.8,.2,1)');
    assert.equal(rules[0].target, 'find(".child, #hero")');
    assert.equal(rules[0].stages[1][0].name, 'wait');
    assert.equal(rules[1].event, 'cart:updated');
    assert.equal(rules[1].stages[0][0].args[1], '{"items":2,"name":"Bag"}');
    assert.equal(rules[2].scope, 'window');
});

test('isolates invalid rules and detects mismatched delimiters', () => {
    const { errors, rules } = parseRules('invalid; click: pulse; change: -> #elsewhere');
    assert.equal(rules.length, 1);
    assert.equal(errors.length, 2);
    assert.throws(() => splitTopLevel('click: show([)', ';'), SyntaxError);
});
