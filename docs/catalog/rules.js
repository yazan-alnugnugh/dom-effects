import { scopePage } from './components.js';
import { control, demo, html, result, status, topic } from './examples.js';

export const rulePages = [
    scopePage,
    topic('rule-class', 'Class shortcuts', 'Apply an effect directly to an element with a class token.', 'event.effect.duration', [
        html('Animate a button on click', '<!-- Use dots or hyphens within the effect name. -->\n<button type="button" class="click.slide.up.300ms">Slide up</button>', 'Click the button to animate it.'),
        html('Fade in on hover', '<!-- Keep the trigger visible and animate a separate target with data-fx. -->\n'
            + control('Preview badge', 'hover: show, fade-in(3s) -> next; hover-out: fade-out(180ms) | hide -> next')
            + '\n<span class="preview-token" hidden>New</span>', 'Hover or focus the button and keep it active for three seconds.'),
    ], ['A shorthand such as hover.fade.in.3 fades the element itself over three seconds. The hover fade-in shorthand primes opacity on hover-capable devices when motion is enabled.']),
    topic('rule-data-fx', 'data-fx', 'Attach an event rule to an HTML element.', 'event: action(args) -> target', [
        demo('Show message', 'click: text(Ready) -> #result', status(), 'Click the source button. The text action writes to the selected output.'),
    ], ['Omit the target to act on the source. Use quotes around an argument that includes a comma or semicolon.']),
    topic('rule-parallel', 'Parallel actions', 'Start multiple actions in the same stage using commas.', 'click: show, fade-in(400ms), slide-up(400ms) -> #notice', [
        demo('Show notice', 'click: show, fade-in(400ms), slide-up(400ms) -> #result',
            result('Visible with fade and motion.', 'hidden'), 'The element becomes visible immediately, then opacity and translation animate together.'),
    ], ['Put synchronous preparation such as show before animations that need it. When effects share an animation channel, the latest wins.']),
    topic('rule-sequence', 'Sequential stages', 'Wait for one stage to finish before starting the next stage.', 'click: show, fade-in(200ms) | wait(1s) | fade-out(200ms) | hide -> #notice', [
        demo('Show temporary notice', 'click: show, fade-in(200ms) | wait(1s) | fade-out(200ms) | hide -> #result',
            result('Your changes are saved.', 'role="status" hidden'), 'Show a message, wait one second, fade out, then remove it from the layout.'),
    ], ['Every stage resolves the rule’s target again. Starting the same rule again cancels its obsolete work.']),
    topic('rule-multiple', 'Multiple event rules', 'Use semicolons to attach independent rules to the same element.', 'hover: action; hover-out: action; click: action', [
        demo('Hover, focus, or click', 'hover: text(Entered) -> #result; hover-out: text(Left) -> #result; click: text(Clicked) -> #result',
            status(), 'Move over and away from the button. Click to run the independent click rule.'),
    ]),
    topic('rule-time', 'Durations and timing', 'Write times in milliseconds, seconds, or bare seconds.', 'fade-in(300ms) · fade-in(0.3s) · fade-in(0.3)', [
        html('Compare duration and delay', control('Start immediately', 'click: spin(600ms) -> #timing-tile') + '\n'
            + control('Delay and repeat', 'click: spin(0.6s,0.4s,ease-in-out,2) -> #timing-tile')
            + '\n<div id="timing-tile" class="motion-tile">FX</div>', 'Both animations use 600 milliseconds per iteration. The second waits 400 milliseconds, then repeats twice.'),
    ], ['A zero duration applies a persistent endpoint immediately. Preset arguments are duration, delay, easing, and iterations.']),
];

function target(id, title, summary, expression, markup, instructions = 'Activate the control to update the target.') {
    return topic('target-' + id, title, summary, 'click: action -> ' + expression, [html('Try it', markup, instructions)]);
}

export const targetPages = [
    target('self', 'self', 'Select the element that declares the rule. This is the default target.', 'self',
        control('Change my label', 'click: text(Updated) -> self')),
    target('parent', 'parent', 'Select the declaring element’s parent.', 'parent',
        '<div class="preview-pad">\n  ' + control('Highlight parent', 'click: toggle-class(selected) -> parent') + '\n</div>'),
    target('next', 'next', 'Select the next element sibling.', 'next',
        control('Toggle next sibling', 'click: toggle -> next') + '\n<p class="preview-result" hidden>Next sibling</p>'),
    target('previous', 'previous', 'Select the previous element sibling.', 'previous',
        '<p class="preview-result" hidden>Previous sibling</p>\n' + control('Toggle previous sibling', 'click: toggle -> previous')),
    target('event', 'event', 'Select the native event’s target element, which can differ from the declaring element.', 'event',
        '<div data-fx="click: toggle-class(selected) -> event">\n  <button type="button">First button</button>\n'
        + '  <button type="button">Second button</button>\n</div>', 'Click either button. Only the event target changes.'),
    target('selector', 'CSS selector', 'Select matching elements within the mounted root using CSS.', '#panel',
        control('Toggle details', 'click: toggle -> #result') + '\n' + result('Matched by ID.', 'hidden')),
    target('all', 'all()', 'Select every match in the mounted root. Quote a selector list that contains commas.', 'all(".first, .second")',
        '<button type="button" data-fx=\'click: toggle-class(selected) -> all(".first, .second")\'>Highlight two groups</button>\n'
        + '<p class="preview-result first">First match</p>\n<p class="preview-result second">Second match</p>'),
    target('find', 'find()', 'Select matching descendants of the declaring element.', 'find(.item)',
        '<div data-fx="click: toggle-class(selected) -> find(.item)">\n  <button type="button">Highlight items inside</button>\n'
        + '  <p class="preview-result item">Inside</p>\n</div>\n<p class="preview-result item">Outside</p>'),
    target('closest', 'closest()', 'Select the source itself or its nearest matching ancestor within the root.', 'closest(.preview-pad)',
        '<section class="preview-pad">\n  <div>\n    ' + control('Highlight section', 'click: toggle-class(selected) -> closest(.preview-pad)')
        + '\n  </div>\n</section>'),
    target('ref', 'ref()', 'Select every element in the root with a matching data-fx-ref value.', 'ref(summary)',
        control('Toggle all summaries', 'click: toggle -> ref(summary)') + '\n'
        + '<p class="preview-result" data-fx-ref="summary" hidden>First summary</p>\n'
        + '<p class="preview-result" data-fx-ref="summary" hidden>Second summary</p>'),
    topic('target-data-fx-ref', 'data-fx-ref', 'Give one or more elements a name for ref() targeting.', 'data-fx-ref="summary"', [
        demo('Update named output', 'click: text(Updated by name) -> ref(summary)',
            result('Waiting', 'data-fx-ref="summary"'), 'The button finds the output by reference name.'),
    ]),
];
