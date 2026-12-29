import { control, demo, html, result, status, topic } from './examples.js';

function action(name, signature, summary, example, notes) {
    return topic('action-' + name, name, summary, signature, [example], notes);
}

const target = (label, signature, markup, instructions) =>
    demo(label, 'click: ' + signature + ' -> #result', markup, instructions);

const state = (operation, label, value, instructions) => html('Try it',
    '<div fx-state=\'{"count":' + JSON.stringify(value) + '}\'>\n'
    + '  ' + control(label, 'click: ' + operation) + '\n'
    + '  <output class="preview-result" fx-bind="text: count"></output>\n</div>',
    instructions,
);

const collectionEditor = `<section fx-scope fx-state='{"tags":["Design","CSS"],"draft":""}'
  fx="tag:remove: assign(tags, remove(@tags, $detail))"
  fx-compute="duplicate: includes(@tags, @draft); size: count(@tags)">
  <!-- Only nonempty, nonduplicate labels pass the guard. -->
  <form fx="submit.prevent: when(@draft && !@duplicate)
    | assign(tags, append(@tags, @draft)) | assign(draft, '')">
    <label>New label
      <input required fx="input: assign(draft, $value)" fx-bind="value: draft">
    </label>
    <button type="submit" fx-bind="disabled: duplicate">Add label</button>
  </form>
  <!-- Computed state drives feedback and the disabled button above. -->
  <p role="status" hidden fx-bind="visible: duplicate">This label already exists.</p>
  <ul aria-label="Labels">
    <!-- Each unique tag value is the stable row key. -->
    <template fx-each="tags" fx-key="$item">
      <li>
        <span fx-bind="text: item"></span>
        <!-- The row sends its value to the section that owns the array. -->
        <button type="button" fx="click: emit(tag:remove,$state.item)">Remove</button>
      </li>
    </template>
  </ul>
  <output aria-label="Label count" fx-bind="text: size"></output>
</section>`;

export const actionPages = [
    action('show', 'show', 'Remove the HTML hidden state from the target.',
        target('Reveal message', 'show', result('The message is visible.', 'hidden'), 'Click the button to reveal the message.'),
        ['If an authored CSS rule sets display: none, remove or adjust that rule.']),
    action('hide', 'hide', 'Hide the target using the HTML hidden state.',
        html('Hide and restore a message', control('Hide message', 'click: hide -> #result') + '\n'
            + control('Restore message', 'click: show -> #result') + '\n' + result('Hide removes this message from the layout.'),
        'Hide the message, then restore it to run the example again.')),
    action('toggle', 'toggle', 'Switch a target between its shown and hidden states.',
        target('Toggle message', 'toggle', result('Click again to hide this message.', 'hidden'), 'Click twice to see both states.')),
    action('add-class', 'add-class(class, ...)', 'Add one or more CSS classes to the target.',
        target('Mark as selected', 'add-class(selected)', result('Selection preview.'), 'The preview changes color when it receives the selected class.')),
    action('remove-class', 'remove-class(class, ...)', 'Remove one or more CSS classes from the target.',
        target('Remove selection', 'remove-class(selected)', '<p id="result" class="preview-result selected">Selection preview.</p>',
            'Remove the selected class to return to the default appearance.')),
    action('toggle-class', 'toggle-class(class, ...)', 'Flip the presence of each supplied CSS class.',
        target('Toggle selection', 'toggle-class(selected)', result('Selection preview.'), 'The same action adds or removes the class on every click.')),
    action('set-attr', 'set-attr(name, value)', 'Set a supported HTML attribute on a target element.',
        target('Set status', 'set-attr(data-status,active)', result('Status preview.', 'data-status="idle"'),
            'The preview color changes because its data-status attribute becomes active.'),
        ['Use ARIA names for accessible state and data names for application state.']),
    action('remove-attr', 'remove-attr(name)', 'Remove a supported HTML attribute from the target.',
        target('Enable continue', 'remove-attr(disabled)', '<button id="result" type="button" disabled>Continue</button>',
            'Removing disabled enables keyboard and pointer interaction on Continue.')),
    action('toggle-attr', 'toggle-attr(name)', 'Toggle a supported attribute or flip an ARIA boolean value.',
        html('Toggle disabled', control('Toggle disabled', 'click: toggle-attr(disabled) -> #result') + '\n'
            + '<button id="result" type="button" disabled>Example control</button>',
        'Click the trigger to enable or disable the second button.')),
    action('set-style', 'set-style(property, value)', 'Write an inline CSS property on the target.',
        target('Apply color', 'set-style(color,#7041b8)', result('This text receives an inline color.'), 'The text turns purple.'),
        ['It also accepts custom properties such as --accent.']),
    action('text', 'text(value)', 'Replace the target’s content with plain text.',
        target('Write text', "text('The new text came from a rule.')", result('Original text.'), 'Click to replace the message.')),
    action('set-value', 'set-value(value)', 'Set a supported form control’s value.',
        target('Fill field', "set-value('Example name')", '<label for="result">Name</label>\n<input id="result" autocomplete="off">',
            'The field receives the value. This action does not dispatch an input event.')),
    action('focus', 'focus', 'Move browser focus to the target, when it is focusable.',
        target('Focus field', 'focus', '<label for="result">Search</label>\n<input id="result" type="search">',
            'Click and start typing immediately in the search field.')),
    action('blur', 'blur', 'Remove browser focus from a target that can blur.',
        html('Blur with Escape', '<label for="result">Search</label>\n'
            + '<input id="result" type="search" fx="keydown.key(Escape): blur">',
        'Focus the field and press Escape. The field loses focus.')),
    action('check', 'check', 'Set the checked property of a checkbox or radio control.',
        target('Check option', 'check', '<label><input id="result" type="checkbox"> Include archived records</label>',
            'Click to check the option. The checkbox remains editable.')),
    action('uncheck', 'uncheck', 'Clear the checked property of a supported form control.',
        target('Uncheck option', 'uncheck', '<label><input id="result" type="checkbox" checked> Include archived records</label>',
            'Click to uncheck the option.')),
    action('reset-form', 'reset-form', 'Reset a form to the controls’ initial values.',
        html('Reset a form', '<form id="result">\n  <label for="field">Name</label>\n  <input id="field" value="Original">\n</form>\n'
            + control('Reset form', 'click: reset-form -> #result'),
        'Edit the field, then click Reset form. The original value returns.')),
    action('show-dialog', 'show-dialog', 'Open a native dialog as a modal.',
        html('Open a modal', control('Open dialog', 'click: show-dialog -> #result') + '\n'
            + '<dialog id="result" aria-label="Example dialog">\n  <p>The browser manages modal focus.</p>\n  '
            + control('Close', 'click: close-dialog -> closest(dialog)') + '\n</dialog>',
        'Open the dialog, then press Escape or use Close.')),
    action('close-dialog', 'close-dialog', 'Close an open native dialog.',
        html('Close from inside the dialog', control('Open dialog', 'click: show-dialog -> #result') + '\n'
            + '<dialog id="result" aria-label="Example dialog">\n  <p>The close button finds its containing dialog.</p>\n  '
            + control('Close dialog', 'click: close-dialog -> closest(dialog)') + '\n</dialog>',
        'Use the close button inside the dialog.')),
    action('scroll-to', 'scroll-to([block])', 'Scroll the target into view at the requested block position.',
        html('Scroll inside a panel', control('Jump to result', 'click: scroll-to(nearest) -> #result') + '\n'
            + '<div class="preview-scroll" tabindex="0" aria-label="Scrollable examples">\n  <div class="preview-spacer">Scroll area</div>\n  '
            + result('You reached the target.') + '\n</div>',
        'Click to bring the result into view. Common positions are start, center, end, and nearest.')),
    action('wait', 'wait(duration)', 'Wait before a later stage runs.',
        target('Run sequence', 'text(Working...) | wait(800ms) | text(Done)', status(),
            'The first message appears immediately. Done replaces it after 800 milliseconds.')),
    action('cancel', 'cancel', 'Stop active DOM Effects animations on a target.',
        html('Stop a running animation', control('Start spinning', 'click: spin(2s,0s,linear,10) -> #result') + '\n'
            + control('Cancel', 'click: cancel -> #result') + '\n<div id="result" class="motion-tile" aria-hidden="true">FX</div>',
        'Start the long animation and cancel it before it finishes.')),
    action('emit', 'emit(eventName, [detail])', 'Dispatch a bubbling custom DOM event on the target.',
        html('Send data to another component', '<button type="button" fx=\'click: emit(cart:added, {"quantity":2}) -> #result\'>Add items</button>\n'
            + '<output id="result" class="preview-result" fx="cart:added: text($detail.quantity)">0</output>',
        'The receiving element listens for cart:added and displays the quantity.')),
    action('set-state', 'set-state(key, value)', 'Store a value on the current runtime.',
        state('set-state(count,10)', 'Set count to 10', 0, 'The output observes the count key.')),
    action('evaluate', 'evaluate(expression)', 'Pass a calculated value to the next stage.',
        target('Calculate total', 'evaluate(multiply(4,6)) | text($result)', status(), 'Click to calculate and display the result.')),
    action('assign', 'assign(key, expression)', 'Save an expression result in the current scope and pass it along.',
        html('Edit a list of labels', collectionEditor,
            'Add a label, try adding it twice, then remove it. Observe how the count follows the collection.')),
    action('when', 'when(expression)', 'Continue the rule when a condition is truthy.',
        html('Use a condition and a result', `<section fx-scope fx-state='{"quantity":0}'>
  <button type="button" fx="click: increment(quantity)">Add one</button>
  <output aria-label="Quantity" fx-bind="text: quantity"></output>
  <!-- Stop at the guard if the calculated total is zero. -->
  <button type="button" fx="click: evaluate(multiply(@quantity, 12))
    | when(gt($result, 0)) | text($result) -> #result">Show total</button>
  <output id="result" aria-label="Total"></output>
</section>`, 'Show total at zero, then add one and try again. The rule displays 12 after the condition passes.')),
    action('toggle-state', 'toggle-state(key)', 'Flip a shared state key between true and false.',
        state('toggle-state(count)', 'Toggle value', false, 'The output shows the boolean value after each click.')),
    action('increment', 'increment(key, [step])', 'Add a finite number to a named state value.',
        state('increment(count,2)', 'Add two', 0, 'Click repeatedly. An omitted step defaults to one. A negative step subtracts.')),
    action('animate', 'animate(property, from, to[, duration, delay, easing, iterations])', 'Animate a CSS property directly with two keyframes.',
        target('Preview animation', 'animate(background-color,#fff,#bce7c8,600ms)', result('Animated background.'), 'The background interpolates and then returns to its authored style.')),
    action('load-json', 'load-json(url, key[, statusKey, param, value, ...])', 'Fetch JSON from the same origin and store it in shared state.',
        html('Load a local JSON file', control('Load fixture', 'click: load-json(./example.json,library)') + '\n'
            + '<output class="preview-result" fx-bind="text: library.name"></output>',
        'The button loads the fixture next to this page. The output displays its name.'),
        ['The request is a GET. The rule reports an error for a redirect, an unsuccessful response, or invalid JSON.']),
    action('submit-json', 'submit-json(key, [method])', 'Submit an HTML form to a same-origin endpoint and bind the result.',
        html('Save a profile', `<form fx-scope action="/api/profile" method="post"
  fx="submit.prevent: submit-json(save)" fx-state='{"save":{"status":"idle"}}'>
  <label>Display name <input name="name" required></label>
  <!-- Bind the disabled property to prevent repeated clicks during loading. -->
  <button type="submit" fx-bind="disabled: save.status(loading)">Save profile</button>
  <!-- Read request status and validation data from the save key. -->
  <p role="status" hidden fx-bind="visible: save.status(loading)">Saving…</p>
  <p role="status" hidden fx-bind="visible: save.status(success)">Profile saved.</p>
  <p role="alert" fx-bind="text: save.error"></p>
  <p fx-bind="text: save.data.errors.name"></p>
</form>`, 'Use this markup with a same-origin route that accepts multipart form data and returns JSON. The endpoint handles authentication, validation, and CSRF according to your framework.', false),
        ['Pass PATCH, PUT, or DELETE as the second argument when your endpoint accepts multipart bodies with that method. Use a named hidden form input when your backend uses POST method overrides.',
            'The bound key contains status, data, error, and httpStatus. HTTP error responses can supply field errors through data.',
            'A new submit on the same rule replaces its previous in-flight request. Use stable request IDs on the server when repeated submissions must produce a single write.']),
    action('copy-text', 'copy-text([value])', 'Copy a literal value or the target’s text to the clipboard.',
        target('Copy status text', 'copy-text | text(Copied)', result('A snippet of example text.'), 'Click, then paste into a field to see the copied text. The next stage updates the result only after copying succeeds.'),
        ['Use a secure context and trigger the rule through a user gesture.']),
];
