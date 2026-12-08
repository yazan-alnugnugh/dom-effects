import { actions, requireName, safeAttribute } from './actions.js';
import { parseBinding, parseStateDefaults } from './bindings.js';
import { effects, parseEffectTiming } from './effects.js';
import { parseCall, parseClassRule, parseRules, parseTime, splitTopLevel } from './parser.js';
import { formMethods } from './requests.js';
import { compileTrigger } from './triggers.js';

const knownShortcutEvent = /^(?:(?:window|document)\.)?(?:init|hover(?:-out)?|(?:enter|leave)-view|resize-element|click|dblclick|contextmenu|pointer\w+|mouse\w+|key(?:down|up)|focus(?:in|out)?|blur|input|change|submit|scroll|resize)\./;
const arity = {
    'set-attr': [2, 2], 'remove-attr': [1, 1], 'toggle-attr': [1, 1],
    'set-style': [2, 2], 'set-value': [1, 1], text: [1, 1],
    'set-state': [2, 2], 'toggle-state': [1, 1], increment: [1, 2],
    'load-json': [2, 2], 'submit-json': [1, 2], emit: [1, 2],
    animate: [3, 7], wait: [0, 1], 'scroll-to': [0, 1], 'copy-text': [0, 1],
    'add-class': [1, Infinity], 'remove-class': [1, Infinity], 'toggle-class': [1, Infinity],
};

function validateAction(call, tag) {
    const { name, args } = call;
    const [min, max] = arity[name] || [0, 0];
    if (args.length < min || args.length > max) {
        throw new SyntaxError('Unexpected argument count for ' + name + '.');
    }
    if (['set-attr', 'remove-attr', 'toggle-attr'].includes(name)) safeAttribute(args[0]);
    if (['set-state', 'toggle-state', 'increment', 'submit-json'].includes(name)) requireName(args[0]);
    if (name === 'load-json') requireName(args[1]);
    if (name === 'wait') parseTime(args[0], 0);
    if (name === 'animate') parseEffectTiming(args.slice(3));
    if (name === 'submit-json') {
        if (tag !== 'form') throw new SyntaxError('submit-json must be declared on a form.');
        if (args[1] && !formMethods.has(args[1].toUpperCase())) {
            throw new SyntaxError('submit-json supports POST, PUT, PATCH and DELETE.');
        }
    }
}

function validateTarget(target) {
    if (!/^(?:find|closest|all|ref)\(/.test(target)) return;
    const { args } = parseCall(target);
    if (args.length !== 1 || !args[0]) throw new SyntaxError('Expected one target selector.');
}

export function inspectAttributes(attributes, tag, options = {}) {
    const issues = [];
    function check(attribute, input, validate) {
        try {
            validate();
        } catch (error) {
            issues.push({ attribute, input, message: error.message });
        }
    }

    if (attributes['data-fx'] !== undefined) {
        const { rules, errors } = parseRules(attributes['data-fx']);
        for (const { input, error } of errors) {
            issues.push({ attribute: 'data-fx', input, message: error.message });
        }
        for (const rule of rules) {
            check('data-fx', rule.input, () => {
                compileTrigger(rule);
                validateTarget(rule.target);
            });
            for (const stage of rule.stages) {
                for (const call of stage) {
                    check('data-fx', rule.input, () => {
                        if (effects.has(call.name)) parseEffectTiming(call.args);
                        else if (actions.has(call.name)) validateAction(call, tag);
                        else if (!options.actions?.has(call.name) && !options.effects?.has(call.name)) {
                            throw new SyntaxError('Unknown action or effect: ' + call.name);
                        }
                    });
                }
            }
        }
    }

    const binding = attributes['data-fx-bind'];
    if (binding) {
        check('data-fx-bind', binding, () => {
            for (const expression of splitTopLevel(binding, ';').filter(Boolean)) parseBinding(expression);
        });
    }
    const defaults = attributes['data-fx-state'];
    if (defaults) {
        check('data-fx-state', defaults, () => {
            Object.keys(parseStateDefaults(defaults)).forEach(requireName);
        });
    }
    if (attributes.class && options.strictClasses) {
        const effectNames = new Set([...effects.keys(), ...(options.effects || [])]);
        for (const token of attributes.class.split(/\s+/).filter(name => knownShortcutEvent.test(name))) {
            check('class', token, () => {
                const rule = parseClassRule(token, effectNames);
                if (!rule) throw new SyntaxError('Invalid or unknown effect shortcut: ' + token);
                parseEffectTiming(rule.stages[0][0].args);
            });
        }
    }
    return issues;
}
