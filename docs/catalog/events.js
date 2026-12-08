import { control, demo, html, result, status, topic } from './examples.js';

function event(name, summary, examples, notes = []) {
    return topic('event-' + name, name, summary, name + ': action -> target', examples, notes);
}

function modifier(name, syntax, summary, example, notes = []) {
    return topic('modifier-' + name, '.' + name, summary, syntax, [example], notes);
}

const eventText = (name, message) => name + ': text(' + message + ') -> #result';
const keyInput = (rules, label = 'Keyboard test field') => '<label for="event-field">' + label + '</label>\n'
    + '<input id="event-field" data-fx="' + rules + '">\n' + status();

export const eventPages = [
    topic('event-pointer', 'Pointer and mouse', 'React to clicks and pointer movement with native browser event names.', 'click: action -> target', [
        html('Click and double-click', control('Single click', eventText('click', 'Click received')) + '\n'
            + control('Double-click', eventText('dblclick', 'Double-click received')) + '\n' + status(),
        'Click the first button or double-click the second.'),
        html('Pointer lifecycle', '<div class="preview-pad" tabindex="0" data-fx="'
            + ['pointerenter', 'pointermove.throttle(120ms)', 'pointerdown', 'pointerup', 'pointerleave', 'contextmenu.prevent']
                .map(name => name + ': text(' + name.split('.')[0] + ') -> next').join('; ')
            + '">Move, press, release, or right-click here.</div>\n<p class="preview-result" role="status">Waiting for the pointer.</p>',
        'Move across the area. Right-clicking demonstrates contextmenu with the default menu suppressed.'),
    ], ['Use pointer events when mouse, pen, and touch should share the same rule.']),
    topic('event-touch-wheel', 'Touch and wheel', 'Use native touch events for touch input and wheel events for scrolling devices.', 'wheel.throttle(150ms): action -> target', [
        html('Try touch and wheel', '<div class="preview-scroll" tabindex="0" aria-label="Event area" data-fx="'
            + ['touchstart', 'touchend', 'wheel.throttle(150ms)'].map(name => eventText(name, name.split('.')[0])).join('; ')
            + '"><div class="preview-spacer">Scroll in this panel or touch it on a touch device.</div></div>\n' + status(),
        'Wheel over the panel on desktop, or tap it on a touch device. The output reports the received event.'),
    ], ['Rate-limit high-frequency events when a rule performs expensive work.']),
    topic('event-keyboard', 'Keyboard and focus', 'Use native focus and keyboard events on an interactive element or a container.', 'keydown.key(Escape): action -> target', [
        html('Keys and focus on a field', '<label for="key-input">Keyboard field</label>\n'
            + '<input id="key-input" data-fx="'
            + [eventText('focus', 'Field focused'), eventText('blur', 'Field blurred'),
                eventText('keydown', 'Key down'), 'keyup: text($key) -> #result'].join('; ')
            + '">\n' + status(), 'Focus the input, type a character, then tab away.'),
        html('Focus movement inside a group', '<div data-fx="focusin: text(Focus inside) -> #focus-result; focusout: text(Focus moved) -> #focus-result">\n'
            + '  <button type="button">First</button>\n  <button type="button">Second</button>\n</div>\n'
            + '<p id="focus-result" role="status">Focus either button.</p>',
        'Tab through both controls to see the bubbling focus events.'),
    ]),
    topic('event-forms', 'Forms and editing', 'Run actions when values change or a form attempts submission.', 'input: set-state(query,$value)', [
        html('Input, change, submit, and reset', '<form data-fx="submit.prevent: text(Form submitted) -> #result; reset: text(Form reset) -> #result">\n'
            + '  <label for="full-name">Name</label>\n  <input id="full-name" required data-fx="'
            + [eventText('input', 'Input changed'), eventText('change', 'Value committed'),
                eventText('invalid', 'Name is required'), eventText('compositionstart', 'Composing text'),
                eventText('compositionend', 'Composition finished')].join('; ')
            + '">\n  <button type="submit">Submit</button>\n  <button type="reset">Reset</button>\n</form>\n' + status(),
        'Submit an empty form, then type a name and submit or reset. Composition events appear when typing with an IME.'),
    ], ['The prevent modifier stops navigation in this preview. Remove it when a real form should submit to your app.']),
    topic('event-clipboard-drag', 'Clipboard and drag', 'Handle clipboard commands and native drag events without adding event listeners in JavaScript.', 'dragover.prevent: add-class(selected)', [
        html('Clipboard event log', '<label for="clipboard-input">Select and copy, cut, or paste text</label>\n'
            + '<input id="clipboard-input" value="Example text" data-fx="'
            + ['copy', 'cut', 'paste'].map(name => eventText(name, name + ' event')).join('; ')
            + '">\n' + status(), 'Use your browser or operating system shortcut to trigger an event.'),
        html('Drag to a drop area', '<a href="#drop-result" class="preview-token" draggable="true" data-fx="dragstart: text(Dragging) -> #drop-result">Drag me</a>\n'
            + '<div class="preview-pad" data-fx="dragover.prevent: add-class(selected); dragleave: remove-class(selected); '
            + 'drop.prevent: remove-class(selected); drop: text(Dropped) -> #drop-result">Drop here</div>\n'
            + '<p id="drop-result" class="preview-result" role="status">Ready for a drop.</p>',
        'Drag the text into the target with a pointer. Native drag interaction depends on the browser and input device.'),
    ]),
    topic('event-media', 'Media and assets', 'Respond to media playback or asset loading on the element that emits the event.', 'play: action -> target', [
        html('Listen to media controls', '<audio controls preload="metadata" src="./sample.wav" data-fx="'
            + [eventText('play', 'Playing'), eventText('pause', 'Paused'), eventText('ended', 'Finished'),
                'timeupdate.throttle(800ms): add-class(selected) -> #result'].join('; ')
            + '"></audio>\n' + status(), 'Play or pause the short audio sample.'),
        html('Listen for asset results', '<!-- Mount the rule before assigning the URL or starting the load. -->\n'
            + '<img alt="Preview" data-fx="load: show -> #loaded; error: show -> #failed">\n'
            + '<p id="loaded" hidden>Image ready.</p>\n<p id="failed" hidden>Image unavailable.</p>',
        'These event rules belong on the image. The application supplies the image source after the rules are attached.', false),
    ]),
    topic('event-window-document', 'Window and document', 'Listen on a page-level target while keeping actions scoped to the source or its selected elements.', 'window.resize: action -> target', [
        html('Track page events', '<div data-fx="'
            + [eventText('window.resize.debounce(180ms)', 'Window resized'),
                eventText('window.scroll.throttle(300ms)', 'Window scrolled'),
                eventText('window.online', 'Online'), eventText('window.offline', 'Offline'),
                eventText('document.visibilitychange', 'Visibility changed')].join('; ')
            + '">\n  <p>Resize or scroll this page. Switching tabs can trigger visibilitychange.</p>\n  ' + status() + '\n</div>',
        'The output updates as a supported page event arrives.'),
    ]),
    topic('event-css-custom', 'CSS and custom events', 'Listen for transition and animation completion, or dispatch your own named event.', 'cart:added: action -> target', [
        html('Observe CSS completion', control('Toggle transition', 'click: toggle-class(shifted) -> #css-tile') + '\n'
            + control('Start CSS animation', 'click: add-class(css-pulse) -> #css-tile') + '\n'
            + '<div id="css-tile" class="motion-tile" data-fx="transitionend: text(Transition finished) -> #result; '
            + 'animationend: text(Animation finished) -> #result; animationend: remove-class(css-pulse)">FX</div>\n' + status(),
        'The two buttons start different CSS effects. The tile listens to their completion events.'),
        html('Receive a custom event', '<button type="button" data-fx=\'click: emit(cart:added, {"quantity":2}) -> #cart\'>Add items</button>\n'
            + '<output id="cart" class="preview-result" data-fx="cart:added: text($detail.quantity)">0</output>',
        'The receiver reads the event payload and displays the quantity.'),
    ]),
    event('init', 'Run when the runtime attaches the rule to an element.', [
        html('Initialize a message', '<p class="preview-result" data-fx="init: text(Initialized by the rule)">Waiting…</p>',
            'Reload this page to run initialization again.'),
    ], ['Replacing a rule or adding one to newly inserted markup can initialize it again.']),
    event('hover', 'Run when the pointer or keyboard focus enters the source.', [
        demo('Hover or focus', 'hover: show, fade-in(300ms) -> #result; hover-out: fade-out(150ms) | hide -> #result',
            result('The trigger has focus or the pointer.', 'hidden'), 'Hover over the button or reach it with Tab.'),
    ]),
    event('hover-out', 'Run when the pointer or focus leaves the source.', [
        html('Track an exit', '<button type="button" data-fx="hover: text(Entered) -> #result; hover-out: text(Left) -> #result">Hover or focus</button>\n' + status(),
            'Enter the control and then move away or tab out.'),
    ]),
    ...['enter-view', 'leave-view'].map(name => event(name,
        name === 'enter-view' ? 'Run when an observed element enters the viewport.' : 'Run after an observed element stops intersecting the viewport.', [
            html('Observe a target in a scroller', status() + '\n<div class="preview-scroll" tabindex="0" aria-label="Viewport preview">\n'
                + '  <div class="preview-spacer">Scroll down to the target.</div>\n'
                + '  <p class="preview-result" data-fx="enter-view: text(Target visible) -> #result; leave-view: text(Target left) -> #result">Observed target</p>\n'
                + '  <div class="preview-spacer">Scroll farther or back up.</div>\n</div>',
            'Scroll until the target appears, then scroll it out of view. The output records the transition.'),
        ], ['Intersection Observer provides $detail.ratio and $detail.visible. The first offscreen observation does not count as a leave.'])),
    event('resize-element', 'Run when Resize Observer reports the source’s measured size.', [
        html('Read resize data', control('Change box width', 'click: toggle-class(wide) -> #measure') + '\n'
            + '<div id="measure" class="preview-measure" data-fx="resize-element: text($detail.width) -> #result">Measured box</div>\n' + status(),
        'Click to change the box width. The output reports its new width in CSS pixels.'),
    ], ['Read $detail.height for the measured height.']),
];

export const modifierPages = [
    modifier('once', 'click.once: action', 'Run after the first event that passes the rule’s filters.',
        demo('Click twice', 'click.once: text(Ran once) -> #result', status(), 'After the first click, the rule is spent until it is attached again.')),
    modifier('self', 'click.self: action', 'Require the event target to be the same element as the declaring source.',
        html('Compare wrapper and child clicks', '<div class="preview-pad" data-fx="click.self: text(Wrapper clicked) -> #result">\n'
            + '  Click the empty space. <button type="button" data-fx="click: text(Child clicked) -> #result">Child</button>\n</div>\n' + status(),
        'The wrapper rule only fires when you click the parent itself.')),
    modifier('outside', 'click.outside: action', 'Listen for the event outside the source’s composed path.',
        html('Close an outside-click region', '<div data-fx-state=\'{"open":true}\' data-fx="click.outside.state(open,true): set-state(open,false)">\n  '
            + control('Reopen region', 'click: set-state(open,true)') + '\n'
            + '  <p class="preview-result" data-fx-bind="visible: open">Click elsewhere to close this.</p>\n</div>',
        'Click outside the wrapper. Click Reopen region to reset it.'),
        ['Use on element rules. It cannot be combined with self or an explicit window or document scope.']),
    modifier('capture', 'click.capture: action', 'Run a native listener in the capture phase.',
        html('Compare capture and bubble', '<div class="preview-pad" data-fx="click.capture: text(Parent capture) -> #phase">\n'
            + '  <button type="button" data-fx="click: text($value) -> #phase" value="Child ran after the parent">Child control</button>\n'
            + '</div>\n<p id="phase" class="preview-result">Waiting for the event.</p>',
        'The parent receives capture first. The child then overwrites the output.')),
    modifier('prevent', 'submit.prevent: action', 'Cancel a native event’s default action when it is cancelable.',
        html('Handle submit in place', '<form data-fx="submit.prevent: text(Handled on this page) -> #result">\n'
            + '  <button type="submit">Submit example</button>\n</form>\n' + status(),
        'The page stays in place after submission.')),
    modifier('stop', 'click.stop: action', 'Stop a native event from propagating to ancestors.',
        html('Keep a click inside a button', '<div class="preview-pad" data-fx="click: text(Parent received a click) -> #result">\n'
            + '  <button type="button" data-fx="click.stop: text(Child stopped propagation) -> #result">Child control</button>\n</div>\n' + status(),
        'Click the child. Click the surrounding box separately to see the parent rule.')),
    modifier('trusted', 'click.trusted: action', 'Run only for browser-trusted native events.',
        demo('Click directly', 'click.trusted: text(Trusted click) -> #result', status(),
            'A direct click works. An event dispatched manually with dispatchEvent does not pass the filter.')),
    modifier('key', 'keydown.key(Enter,Escape): action', 'Match one of the listed KeyboardEvent.key values.',
        html('Recognize Enter and Escape', keyInput('keydown.key(Enter,Escape): text($key) -> #result'),
            'Focus the field and press Enter or Escape. Other keys leave the message unchanged.'), ['Use Space for the spacebar.']),
    modifier('button', 'pointerdown.button(0): action', 'Match the browser’s pointer or mouse button number.',
        demo('Press with primary button', 'pointerdown.button(0): text(Primary button) -> #result', status(), 'Press the main pointer button on the control.')),
    ...['ctrl', 'alt', 'shift', 'meta'].map(name => {
        const key = { ctrl: 'Control', alt: 'Alt or Option', shift: 'Shift', meta: 'Command or Windows' }[name];
        return modifier(name, 'keydown.key(Enter).' + name + ': action', 'Require the ' + key + ' modifier during the event.',
            html('Match a keyboard combination', keyInput('keydown.key(Enter).' + name + '.prevent: text(Shortcut matched) -> #result'),
                'Focus the field. Hold ' + key + ' and press Enter.'));
    }),
    modifier('debounce', 'input.debounce(300ms): action', 'Run only after a burst of events has settled for the specified time.',
        html('Wait for typing to settle', keyInput('input.debounce(300ms): text($value) -> #result', 'Search'),
            'Type quickly. The output updates 300 milliseconds after the last input.')),
    modifier('throttle', 'pointermove.throttle(400ms): action', 'Limit how often a rule can start.',
        html('Limit updates from pointer movement', '<div data-fx-state=\'{"moves":0}\'>\n'
            + '  <div class="preview-pad" data-fx="pointermove.throttle(400ms): increment(moves)">Move the pointer here.</div>\n'
            + '  <output class="preview-result" data-fx-bind="text: moves">0</output>\n</div>',
        'The counter updates at most once every 400 milliseconds.')),
    modifier('when', 'click.when(.enabled): action', 'Require the declaring element to match a CSS selector.',
        html('Gate behavior with a class', control('Enable action', 'click: add-class(enabled) -> #conditional') + '\n'
            + '<button id="conditional" type="button" data-fx="click.when(.enabled): text(Condition matched) -> #result">Try action</button>\n' + status(),
        'Try the action before and after enabling it.')),
    modifier('state', 'click.state(open,true): action', 'Run when a named runtime state equals a value or is truthy.',
        html('Gate behavior with state', '<div data-fx-state=\'{"canProceed":false}\'>\n  '
            + control('Unlock', 'click: set-state(canProceed,true)') + '\n  '
            + control('Try action', 'click.state(canProceed,true): text(State matched) -> #result') + '\n  ' + status() + '\n</div>',
        'The action runs only after Unlock sets canProceed to true.')),
];
