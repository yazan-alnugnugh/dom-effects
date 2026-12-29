import { html, javascript, topic } from './examples.js';

const importLine = "import { createEffects } from './src/index.js';\n";

function api(id, title, syntax, summary, code, instructions, extras = []) {
    return topic('api-' + id, title, summary, syntax, [
        ...extras, javascript('Usage', importLine + '\n' + code, instructions),
    ]);
}

export const apiPages = [
    api('create-effects', 'createEffects()', 'createEffects(root = document, options = {})',
        'Mount a runtime on a Document, Element, or ShadowRoot.',
        "const widget = document.querySelector('#widget');\n// Limit the rule scan and state to this widget.\nconst runtime = createEffects(widget);",
        'Pass an element to isolate its rules and state. Initialize a ShadowRoot explicitly if it contains declarative rules.',
        [html('Markup for the mount', '<section id="widget">\n  <button type="button" fx="click: toggle -> next">Toggle details</button>\n  <p hidden>Widget details</p>\n</section>',
            'Pair this markup with the script below. Use the manual import when your application owns the runtime lifecycle.', false)]),
    api('state', 'options.state', 'createEffects(root, { state: { open: true } })', 'Seed state before the first scan of the DOM.',
        "// Supply initial values before reading defaults in the HTML.\nconst runtime = createEffects(document, { state: { open: true } });\nconsole.assert(runtime.getState('open') === true);",
        'The supplied value takes precedence even if markup declares open as false.'),
    api('observe', 'options.observe', 'createEffects(root, { observe: false })', 'Control whether the runtime observes changes after the initial scan.',
        "const root = document.querySelector('#widget');\n// The host will control rescans after changing markup.\nconst runtime = createEffects(root, { observe: false });\n\n"
        + "// A render function replaces or updates the widget’s markup.\nrenderWidget(root);\nruntime.refresh();",
        'The default is true. With observation disabled, call refresh after applying updates.'),
    api('respect-reduced-motion', 'options.respectReducedMotion', 'createEffects(root, { respectReducedMotion: true })',
        'Control whether the runtime respects the browser’s reduced-motion preference.',
        "const runtime = createEffects(document, { respectReducedMotion: true });\n// This is the default. Users can choose reduced motion at the OS level.",
        'DOM actions and persistent end states still apply when animations are skipped.'),
    api('on-error', 'options.onError', 'createEffects(root, { onError })', 'Receive syntax and runtime errors with information about their rule.',
        "const runtime = createEffects(document, {\n  // Log the rule and element to help locate an error.\n  onError({ error, element, rule }) {\n    console.warn(error.message, { element, rule });\n  },\n});",
        'For example, click a button with fx="click: unknown-action" to capture an unregistered action.'),
    api('actions', 'options.actions', 'createEffects(root, { actions: { name: callback } })', 'Register custom actions before the first scan.',
        "createEffects(document, {\n  actions: {\n    // Register a named callback for declarative rules.\n    'mark-ready': ({ element }) => element.classList.add('ready'),\n  },\n});",
        'An element with fx="init: mark-ready" gets the ready class during mounting.'),
    api('effects', 'options.effects', 'createEffects(root, { effects: { name: factory } })', 'Register custom animation factories before the first scan.',
        "createEffects(document, {\n  effects: {\n    'soft-outline': () => ({\n      // The channel identifies the animated property.\n      channel: 'outlineColor',\n      keyframes: [{ outlineColor: '#2b7' }, { outlineColor: 'transparent' }],\n      duration: 400,\n    }),\n  },\n});",
        'Set an outline width on the target and use a class such as click.soft-outline.400ms to run it.'),
    api('get-state', 'getState()', 'runtime.getState(key)', 'Read a value by its state key.',
        "const runtime = createEffects(document, { state: { cart: { count: 2 } } });\n// The stored object is returned; read its nested property.\nconst count = runtime.getState('cart').count;",
        'The example reads a stored object, then accesses its count in JavaScript. An unknown key returns undefined.'),
    api('set-state', 'setState()', 'runtime.setState(key, value)', 'Write a state key and update its bindings synchronously.',
        "const runtime = createEffects(document);\n// Updating this key immediately refreshes its dependent bindings.\nruntime.setState('cart', { count: 2 });",
        'Any element bound with fx-bind="text: cart.count" immediately displays 2.'),
    api('refresh', 'refresh()', 'runtime.refresh()', 'Scan the root again for changed declarative markup.',
        "const root = document.querySelector('#widget');\n// The host will control rescans after changing markup.\nconst runtime = createEffects(root, { observe: false });\n"
        + "const button = document.createElement('button');\nbutton.type = 'button';\nbutton.textContent = 'Try it';\n"
        + "// Attach a declarative rule to the new button.\nbutton.dataset.fx = 'click: text(Ready)';\nroot.append(button);\nruntime.refresh();",
        'Click the inserted button after refresh. Its label changes to Ready.'),
    api('destroy', 'destroy()', 'runtime.destroy()', 'Release listeners and observers and abort pending work for a mounted root.',
        "const root = document.querySelector('#widget');\nconst runtime = createEffects(root);\n\n// Call this during widget teardown.\nruntime.destroy();\nroot.remove();",
        'Call once when removing the widget. Earlier changes to state and markup remain applied.'),
    api('register-action', 'registerAction()', 'runtime.registerAction(name, callback)', 'Give a declarative rule a custom JavaScript action.',
        "const runtime = createEffects(document);\n// The element argument is the selected action target.\nruntime.registerAction('select-field', ({ element }) => {\n  element.select();\n});",
        'Use fx="click: select-field" on a text input. Async callbacks can return a promise and check context.signal for cancellation.'),
    api('register-effect', 'registerEffect()', 'runtime.registerEffect(name, factory)', 'Give rules and class shortcuts a custom Web Animations preset.',
        "const runtime = createEffects(document);\n// Register the animation preset for use by rules or class shortcuts.\nruntime.registerEffect('soft-blink', () => ({\n"
        + "  channel: 'opacity',\n  keyframes: [{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }],\n  duration: 360,\n}));",
        'Try class="click.soft-blink.360ms" on a button. The factory defines one CSS property channel and its keyframes.'),
];
