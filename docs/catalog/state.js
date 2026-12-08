import { control, html, status, topic } from './examples.js';

const state = (json, markup) => "<div data-fx-state='" + json + "'>\n" + markup + '\n</div>';
const output = (binding, value = '') => '<output class="preview-result" data-fx-bind="' + binding + '">' + value + '</output>';
const setters = (key, first, second) => control('Set ' + first, 'click: set-state(' + key + ',' + first + ')') + '\n'
    + control('Set ' + second, 'click: set-state(' + key + ',' + second + ')');

function binding(name, expression, summary, source, instructions, notes = []) {
    return topic('binding-' + name, name, summary, 'data-fx-bind="' + expression + '"', [
        html('Try it', source, instructions),
    ], notes);
}

export const bindingPages = [
    topic('binding-data-fx-state', 'data-fx-state', 'Seed missing keys in the runtime with a JSON object.', `data-fx-state='{"count":2}'`, [
        html('Initialize a counter', state('{"count":2}', control('Add one', 'click: increment(count)') + '\n' + output('text: count')),
            'The counter starts at 2 and updates after each click.'),
    ], ['Keys are seeded once in the mounted runtime. Initialization options take precedence over markup defaults.']),
    topic('binding-data-fx-bind', 'data-fx-bind', 'Connect an element to a state value. A semicolon separates bindings on one element.', 'data-fx-bind="text: profile.name; class(selected): active"', [
        html('Bind both text and a class', state('{"profile":{"name":"Maya"},"active":false}', control('Toggle highlight', 'click: toggle-state(active)')
            + '\n' + output('text: profile.name; class(selected): active')), 'The text reads a nested key. The class changes when active changes.'),
    ], ['Use tab(details) as the expression to compare a state value to a specific scalar.']),
    binding('text', 'text: count', 'Write a state value as safe text.', state('{"count":0}',
        control('Add one', 'click: increment(count)') + '\n' + output('text: count')), 'Click to increment the displayed number.'),
    binding('value', 'value: name', 'Write a state value to a form control’s value.', state('{"name":"Maya"}',
        '<label>Name <input data-fx-bind="value: name" data-fx="input: set-state(name,$value)"></label>\n'
        + setters('name', 'Maya', 'Lina') + '\n' + output('text: name')), 'Use a preset button or type in the input. Both the field and output stay synchronized.',
        ['The input rule writes into state. The binding reads from state.']),
    binding('checked', 'checked: subscribed', 'Use state to control the checked property.', state('{"subscribed":false}',
        '<label><input type="checkbox" data-fx-bind="checked: subscribed" data-fx="change: set-state(subscribed,$checked)"> Subscribe</label>\n'
        + control('Toggle subscription', 'click: toggle-state(subscribed)') + '\n' + output('text: subscribed')),
        'Click either the checkbox or the button. The checkbox and output show the same value.'),
    binding('disabled', 'disabled: busy', 'Use state to control the disabled property.', state('{"busy":false}',
        control('Toggle busy', 'click: toggle-state(busy)') + '\n<button type="button" data-fx-bind="disabled: busy">Save</button>'),
        'Toggle busy to disable or enable Save.'),
    binding('visible', 'visible: open', 'Show an element for a truthy expression and set its hidden state otherwise.', state('{"open":false}',
        control('Toggle details', 'click: toggle-state(open)') + '\n<p class="preview-result" data-fx-bind="visible: open" hidden>More details.</p>'),
        'The paragraph is hidden initially. Toggle it on and off.'),
    binding('class', 'class(selected): tab(details)', 'Toggle a class based on state or an equality expression.', state('{"tab":"overview"}',
        setters('tab', 'overview', 'details') + '\n' + output('text: tab; class(selected): tab(details)')),
        'Choose details to add selected, then overview to remove it.'),
    binding('attr', 'attr(aria-expanded): open', 'Set a supported attribute using a state value.', state('{"open":false}',
        '<button type="button" aria-controls="bound-panel" data-fx="click: toggle-state(open)" data-fx-bind="attr(aria-expanded): open">Details</button>\n'
        + '<p id="bound-panel" class="preview-result" data-fx-bind="visible: open" hidden>Panel open</p>'),
        'Open and close the panel. Inspect the button to see aria-expanded update to match.'),
];

function argument(id, title, syntax, summary, markup, instructions) {
    return topic('argument-' + id, title, summary, syntax, [html('Try it', markup, instructions)]);
}

export const argumentPages = [
    argument('value', '$value', 'input: text($value) -> #result', 'Read the current value of the event target or the declaring element.',
        '<label>Display name <input data-fx="input: text($value) -> #result"></label>\n' + status(), 'Type in the field to mirror the value.'),
    argument('checked', '$checked', 'change: text($checked) -> #result', 'Read the checked state of the event target or declaring element.',
        '<label><input type="checkbox" data-fx="change: text($checked) -> #result"> Enable alerts</label>\n' + status(), 'Check and uncheck the box to read its boolean value.'),
    argument('key', '$key', 'keyup: text($key) -> #result', 'Read the native keyboard event’s key value.',
        '<label>Press any key <input data-fx="keyup: text($key) -> #result"></label>\n' + status(), 'Focus the field and press a key.'),
    argument('detail', '$detail', 'item:added: text($detail.item.name) -> #result', 'Read a custom event payload or a nested own property in it.',
        '<button type="button" data-fx=\'click: emit(item:added,{"item":{"name":"Notebook"}}) -> #receiver\'>Add item</button>\n'
        + '<div id="receiver" data-fx="item:added: text($detail.item.name) -> #result">\n  ' + status() + '\n</div>', 'The receiver reads the nested name from the event.'),
    argument('state', '$state', 'click: text($state.profile.name) -> #result', 'Read a value from shared state, including a nested own property.',
        state('{"profile":{"name":"Maya"}}', control('Read profile', 'click: text($state.profile.name) -> #result') + '\n' + status()),
        'Click to read the current value and write it into the output.'),
    argument('literal', 'Literal values', 'set-state(count,12) · set-state(open,true) · text("Ready, now")', 'Supply a literal string, number, boolean, or null to a value-taking action.',
        state('{"count":0}', control('Use number', 'click: set-state(count,12) | increment(count)')
            + '\n' + control('Clear', 'click: set-state(count,null)') + '\n' + output('text: count')),
        'The first button sets the number to 12 and increments it to 13. Clear writes null and empties the output.'),
];
