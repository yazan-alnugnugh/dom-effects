import { control, html, status, topic } from './examples.js';

const state = (json, markup) => "<div fx-state='" + json + "'>\n" + markup + '\n</div>';
const output = (binding, value = '') => '<output class="preview-result" fx-bind="' + binding + '">' + value + '</output>';
const setters = (key, first, second) => control('Set ' + first, 'click: set-state(' + key + ',' + first + ')') + '\n'
    + control('Set ' + second, 'click: set-state(' + key + ',' + second + ')');

function binding(name, expression, summary, source, instructions, notes = []) {
    return topic('binding-' + name, name, summary, 'fx-bind="' + expression + '"', [
        html('Try it', source, instructions),
    ], notes);
}

const bindingExplanations = {
    'binding-data-fx-state': "Use `fx-state` to give state keys their first values. In `fx-state='{\"count\":2}'`, `count` is the key and `2` is its initial number. Use double quotes around keys and strings inside the JSON. The surrounding single quotes delimit the HTML attribute.\n\nThe nearest `fx-scope` owns the values. Outside a scope, defaults go into the shared runtime. A key that already exists keeps its current value, including `false` or `null`. Use `set-state` to change an existing value.",
    'binding-data-fx-bind': "A binding describes what to update and where to get the value. In `text: profile.name`, `text` writes the element’s text and `profile.name` reads the nested value. In `class(selected): active`, `selected` is the CSS class and `active` supplies the value that decides whether to apply it.\n\nSeparate multiple bindings with semicolons. Use `tab(details)` when the binding should match only one value. Here the expression becomes true when `tab` equals `details`. Bindings apply immediately and update whenever the underlying key changes.",
    'binding-text': "Use `text` to display dynamic labels, counts, or messages. `text: count` converts the current count into text and replaces the element’s contents. A missing or null value becomes empty text. Markup in a value is displayed literally.\n\nBind a child `span` when you need to preserve surrounding text, an icon, or other child elements.",
    'binding-value': "Use `value` to fill an input, textarea, or select from state. `value: name` updates the field’s current value. A missing or null value clears a text field.\n\nPair the binding with `input: set-state(name,$value)` to keep edits in sync with state. For a select, use `change: set-state(name,$value)`. Bindings set the control value directly, so programmatic updates do not trigger `input` or `change`.",
    'binding-checked': "Use `checked` for a checkbox or radio button. `checked: subscribed` checks the control when `subscribed` is truthy and clears it when the value is falsy. Use JSON `true` or `false` for a straightforward checkbox state.\n\nPair it with `change: set-state(subscribed,$checked)` to save a user’s checkbox changes back to state. A radio group can use an equality test such as `checked: shipping(express)` on the express option.",
    'binding-disabled': "Use `disabled` on a form control to block interaction while a condition is true. `disabled: busy` sets the control’s native disabled property. A disabled button ignores keyboard and pointer activation. A disabled form field is omitted from a normal form submission.\n\nUse `disabled: save.status(loading)` to disable a control only during a specific request phase.",
    'binding-visible': "Use `visible` to show an element while a condition holds. `visible: open` clears the standard `hidden` property when `open` is truthy and sets it when `open` is falsy.\n\nUse an equality test to show one panel from several, such as `visible: tab(details)`. For content that starts hidden, include the HTML `hidden` attribute so the panel remains hidden while the library loads.",
    'binding-class': "Use `class(name)` to toggle one CSS class. In `class(selected): tab(details)`, `selected` is added when `tab` equals `details` and removed when the value changes. Your CSS defines how that class looks.\n\nA plain key works for a boolean flag, for example `class(selected): active`. Write one binding per class when the element needs several classes.",
    'binding-attr': "Use `attr(name)` to keep an allowed attribute in sync with state. In `attr(aria-expanded): open`, `open` becomes the string `true` or `false`, so assistive technology can announce the panel state. The binding sets the attribute. Pair it with `visible: open` to control the panel itself.\n\nA missing or null value removes the attribute. For non-ARIA attributes, `true` writes an empty attribute and `false` removes it. Supported names include `aria-*`, ordinary `data-*`, `title`, and `tabindex`. See the [supported attribute rules](./reference.html#dom-and-accessibility).",
};

export const bindingPages = [
    topic('binding-data-fx-state', 'fx-state', 'Seed missing keys in the runtime with a JSON object.', `fx-state='{"count":2}'`, [
        html('Initialize a counter', state('{"count":2}', control('Add one', 'click: increment(count)') + '\n' + output('text: count')),
            'The counter starts at 2 and updates after each click.'),
    ], ['Keys are seeded once in the mounted runtime. Initialization options take precedence over markup defaults.']),
    topic('binding-data-fx-bind', 'fx-bind', 'Connect an element to a state value. A semicolon separates bindings on one element.', 'fx-bind="text: profile.name; class(selected): active"', [
        html('Bind both text and a class', state('{"profile":{"name":"Maya"},"active":false}', control('Toggle highlight', 'click: toggle-state(active)')
            + '\n' + output('text: profile.name; class(selected): active')), 'The text reads a nested key. The class changes when active changes.'),
    ], ['Use tab(details) as the expression to compare a state value to a specific scalar.']),
    binding('text', 'text: count', 'Write a state value as safe text.', state('{"count":0}',
        control('Add one', 'click: increment(count)') + '\n' + output('text: count')), 'Click to increment the displayed number.'),
    binding('value', 'value: name', 'Write a state value to a form control’s value.', state('{"name":"Maya"}',
        '<label>Name <input fx-bind="value: name" fx="input: set-state(name,$value)"></label>\n'
        + setters('name', 'Maya', 'Lina') + '\n' + output('text: name')), 'Use a preset button or type in the input. Both the field and output stay synchronized.',
        ['The input rule writes into state. The binding reads from state.']),
    binding('checked', 'checked: subscribed', 'Use state to control the checked property.', state('{"subscribed":false}',
        '<label><input type="checkbox" fx-bind="checked: subscribed" fx="change: set-state(subscribed,$checked)"> Subscribe</label>\n'
        + control('Toggle subscription', 'click: toggle-state(subscribed)') + '\n' + output('text: subscribed')),
        'Click either the checkbox or the button. The checkbox and output show the same value.'),
    binding('disabled', 'disabled: busy', 'Use state to control the disabled property.', state('{"busy":false}',
        control('Toggle busy', 'click: toggle-state(busy)') + '\n<button type="button" fx-bind="disabled: busy">Save</button>'),
        'Toggle busy to disable or enable Save.'),
    binding('visible', 'visible: open', 'Show an element for a truthy expression and set its hidden state otherwise.', state('{"open":false}',
        control('Toggle details', 'click: toggle-state(open)') + '\n<p class="preview-result" fx-bind="visible: open" hidden>More details.</p>'),
        'The paragraph is hidden initially. Toggle it on and off.'),
    binding('class', 'class(selected): tab(details)', 'Toggle a class based on state or an equality expression.', state('{"tab":"overview"}',
        setters('tab', 'overview', 'details') + '\n' + output('text: tab; class(selected): tab(details)')),
        'Choose details to add selected, then overview to remove it.'),
    binding('attr', 'attr(aria-expanded): open', 'Set a supported attribute using a state value.', state('{"open":false}',
        '<button type="button" aria-controls="bound-panel" fx="click: toggle-state(open)" fx-bind="attr(aria-expanded): open">Details</button>\n'
        + '<p id="bound-panel" class="preview-result" fx-bind="visible: open" hidden>Panel open</p>'),
        'Open and close the panel. Inspect the button to see aria-expanded update to match.'),
].map(page => ({ ...page, explanation: bindingExplanations[page.id] }));

function argument(id, title, syntax, summary, markup, instructions) {
    return topic('argument-' + id, title, summary, syntax, [html('Try it', markup, instructions)]);
}

export const argumentPages = [
    argument('value', '$value', 'input: text($value) -> #result', 'Read the current value of the event target or the declaring element.',
        '<label>Display name <input fx="input: text($value) -> #result"></label>\n' + status(), 'Type in the field to mirror the value.'),
    argument('checked', '$checked', 'change: text($checked) -> #result', 'Read the checked state of the event target or declaring element.',
        '<label><input type="checkbox" fx="change: text($checked) -> #result"> Enable alerts</label>\n' + status(), 'Check and uncheck the box to read its boolean value.'),
    argument('key', '$key', 'keyup: text($key) -> #result', 'Read the native keyboard event’s key value.',
        '<label>Press any key <input fx="keyup: text($key) -> #result"></label>\n' + status(), 'Focus the field and press a key.'),
    argument('detail', '$detail', 'item:added: text($detail.item.name) -> #result', 'Read a custom event payload or a nested own property in it.',
        '<button type="button" fx=\'click: emit(item:added,{"item":{"name":"Notebook"}}) -> #receiver\'>Add item</button>\n'
        + '<div id="receiver" fx="item:added: text($detail.item.name) -> #result">\n  ' + status() + '\n</div>', 'The receiver reads the nested name from the event.'),
    argument('state', '$state', 'click: text($state.profile.name) -> #result', 'Read a value from shared state, including a nested own property.',
        state('{"profile":{"name":"Maya"}}', control('Read profile', 'click: text($state.profile.name) -> #result') + '\n' + status()),
        'Click to read the current value and write it into the output.'),
    argument('result', '$result', 'click: evaluate(list(12,24)) | text($result.1) -> #result',
        'Read the most recent result from an earlier stage of the same rule.',
        control('Show second value', 'click: evaluate(list(12,24)) | text($result.1) -> #result') + '\n' + status(),
        'Click to pass the array from the first stage to the second. The output displays 24.'),
    argument('literal', 'Literal values', 'set-state(count,12) · set-state(open,true) · text("Ready, now")', 'Supply a literal string, number, boolean, or null to a value-taking action.',
        state('{"count":0}', control('Use number', 'click: set-state(count,12) | increment(count)')
            + '\n' + control('Clear', 'click: set-state(count,null)') + '\n' + output('text: count')),
        'The first button sets the number to 12 and increments it to 13. Clear writes null and empties the output.'),
];
