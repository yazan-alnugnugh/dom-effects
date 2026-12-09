import { declaredAttribute } from './attributes.js';
import { parseComputations } from './computations.js';
import { parseRepeat, eachAttribute, keyAttribute } from './repeat.js';
import { parsePersistBindings, parseURLBindings, persistAttribute, urlAttribute } from './state-links.js';
import { actions, safeAttribute } from './actions.js';
import { compileExpression } from './expressions.js';
import { requireName } from './values.js';
import { parseBinding, parseStateDefaults } from './bindings.js';
import { effects, parseEffectTiming } from './effects.js';
import { parseCall, parseClassRule, parseRules, parseTime, splitTopLevel } from './parser.js';
import { formMethods } from './requests.js';
import { compileTrigger } from './triggers.js';

const knownShortcutEvent = /^(?:(?:window|document)\.)?(?:init|hover(?:-out)?|(?:enter|leave)-view|resize-element|click|dblclick|contextmenu|pointer\w+|mouse\w+|key(?:down|up)|focus(?:in|out)?|blur|input|change|submit|scroll|resize)\./;
const arity = {
    'set-attr': [2, 2], 'remove-attr': [1, 1], 'toggle-attr': [1, 1],
    'set-style': [2, 2], 'set-value': [1, 1], text: [1, 1],
    'set-state': [2, 2], assign: [2, 2], evaluate: [1, 1], when: [1, 1],
    'toggle-state': [1, 1], increment: [1, 2],
    'load-json': [2, Infinity], 'submit-json': [1, 2], emit: [1, 2],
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
    if (['set-state', 'assign', 'toggle-state', 'increment', 'submit-json'].includes(name)) requireName(args[0]);
    if (name === 'assign') compileExpression(call.rawArgs[1]);
    if (name === 'evaluate' || name === 'when') compileExpression(call.rawArgs[0]);
    if (name === 'load-json') {
        requireName(args[1]);
        if (args.length > 2 && requireName(args[2]) === args[1]) {
            throw new SyntaxError('Use separate data and status keys for load-json.');
        }
        if (args.length > 3 && args.length % 2 !== 1) {
            throw new SyntaxError('Request query parameters require name/value pairs.');
        }
    }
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

    const ruleAttribute = declaredAttribute(attributes, 'fx');
    if (attributes[ruleAttribute] !== undefined) {
        const { rules, errors } = parseRules(attributes[ruleAttribute]);
        for (const { input, error } of errors) {
            issues.push({ attribute: ruleAttribute, input, message: error.message });
        }
        for (const rule of rules) {
            check(ruleAttribute, rule.input, () => {
                compileTrigger(rule);
                validateTarget(rule.target);
            });
            for (const stage of rule.stages) {
                for (const call of stage) {
                    check(ruleAttribute, rule.input, () => {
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

    const declarations = [
        ['fx-compute', parseComputations],
        [urlAttribute, parseURLBindings],
        [persistAttribute, parsePersistBindings],
        [eachAttribute, value => {
            if (tag !== 'template') throw new SyntaxError('fx-each requires a template element.');
            parseRepeat(value, attributes[declaredAttribute(attributes, keyAttribute)]);
        }],
    ];
    for (const [name, parse] of declarations) {
        const attribute = declaredAttribute(attributes, name);
        if (attributes[attribute] !== undefined) check(attribute, attributes[attribute], () => parse(attributes[attribute]));
    }

    const bindingAttribute = declaredAttribute(attributes, 'fx-bind');
    const binding = attributes[bindingAttribute];
    if (binding) {
        check(bindingAttribute, binding, () => {
            for (const expression of splitTopLevel(binding, ';').filter(Boolean)) parseBinding(expression);
        });
    }
    const stateAttribute = declaredAttribute(attributes, 'fx-state');
    const defaults = attributes[stateAttribute];
    if (defaults) {
        check(stateAttribute, defaults, () => {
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
