import { html, topic } from './examples.js';

function menu(label) {
    return `<section data-fx-scope data-fx-state='{"open":false}'>
  <button type="button" data-fx="click: toggle-state(open)"
    data-fx-bind="attr(aria-expanded): open">${label}</button>
  <p class="preview-result" hidden data-fx-bind="visible: open">Menu content</p>
</section>`;
}

function dialog(label) {
    return `<section data-fx-scope>
  <button type="button" data-fx="click: show-dialog -> ref(dialog)">${label}</button>
  <dialog data-fx-ref="dialog" aria-label="${label}">
    <p>Only the dialog inside this scope opens.</p>
    <button type="button" data-fx="click: close-dialog -> closest(dialog)">Close</button>
  </dialog>
</section>`;
}

export const scopePage = topic('rule-scope', 'data-fx-scope',
    'Give repeatable components their own state keys and targets.',
    '<section data-fx-scope data-fx-state=\'{"open":false}\'>', [
        html('Independent menus', '<!-- Both menus use open. The nearest scope owns each value. -->\n'
            + menu('Show first menu') + '\n\n' + menu('Show second menu'),
        'Open both menus, then close one. The other stays open.'),
        html('Independent dialogs', '<!-- The same ref name works in every copy. -->\n'
            + dialog('Open first dialog') + '\n\n' + dialog('Open second dialog'),
        'Each button finds the dialog in its own scope. Press Escape or use Close.'),
    ], [
        'The nearest scope owns initial state, bindings, state actions, and target selection.',
        'Nested scopes are independent. Use native custom events to communicate between components.',
        'The runtime scans inserted markup and reconnects a component when it moves to another scope.',
        'Use runtime.getState(key, element) or runtime.setState(key, value, element) to access a component from JavaScript.',
    ]);
