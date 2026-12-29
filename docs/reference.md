# DOM Effects reference

Use this reference to look up the rule grammar, event options, targets, actions, effects, and runtime API. Browse the [examples catalog](https://yazan-alnugnugh.github.io/dom-effects/docs/examples.html) to try each built-in feature. See the [cookbook](./recipes.md) for complete HTML examples with comments.

## HTML attributes

Every short name below also accepts its original `data-` spelling, for example `data-fx-each`. When both spellings are present on one element, the runtime uses the `data-` spelling.

| Attribute | Applied to | Purpose |
| --- | --- | --- |
| `class` | The event source and animated element | Recognized shortcuts have the form `event.effect.duration`. Ordinary classes are left to CSS and your application. |
| `fx` | The event source | Defines one or more rules with actions, stages, and a target. |
| `fx-ref` | A target | Gives the element a name that can be matched by `ref(name)`. Several elements can share a name. |
| `fx-scope` | A component root | Gives the nearest component its own state and limits its target lookup. |
| `fx-state` | Any element in the mounted root | Seeds missing state keys from a JSON object. Values live in the runtime. |
| `fx-each`, `fx-key` | A template | Repeats a row per item, keeping DOM identity by a stable key. |
| `fx-compute` | An element in a scope | Calculates named values from state. |
| `fx-url`, `fx-persist` | An element in a scope | Syncs named values with URL parameters or local storage. |
| `fx-bind` | Any element in the mounted root | Keeps text, form properties, classes, and attributes synchronized with state. |

## Rule grammar

```fx
[scope.]event[.modifier(args)]: action(args), action(args) | action(args) -> target; another-rule
```

- Put a rule on the element that receives the event. With `window.` or `document.`, the declared element is still the source used to resolve targets.
- Use commas for actions started together. Order inline DOM changes before an effect if the effect depends on them, such as `show, fade-in(250ms)`.
- Use a pipe for the next stage. Promise-based actions and animations finish before that stage starts.
- Use one arrow per rule to specify the target. The runtime resolves the target again at each stage.
- Use semicolons to separate rules. Quoted strings and nested parentheses keep their punctuation, so `text("Ready, now; try it")` is one argument.
- Durations can be `300ms`, `0.3s`, or `0.3`. Bare numbers denote seconds. A duration of zero applies a persistent endpoint immediately.

```html
<!-- Click starts parallel show and fade actions, then ordered wait, fade, and hide stages. -->
<button type="button"
  fx="click.prevent: show, fade-in(240ms)
    | wait(1s) | fade-out(180ms)
    | hide -> #notice">
  Show notice
</button>
<!-- Keep the target hidden until the rule runs. -->
<p id="notice" role="status" hidden>Changes saved.</p>
```

### Class syntax

```fx
event.effect.duration
scope.event.effect.duration
```

Use any registered effect. Dots can stand in for hyphens inside effect names. For example, `click.slide.up.300ms` uses `slide-up`. For arguments beyond duration, modifiers, other targets, or a sequence, use `fx`. The hover fade-in shorthand primes opacity on hover-capable devices while motion is enabled.

## Events

Native event names work directly on their normal browser targets. These examples describe where to attach common groups.

| Family | Examples | Where to declare it |
| --- | --- | --- |
| Pointer and mouse | `click`, `dblclick`, `contextmenu`, `pointerdown`, `pointermove`, `pointerup`, `pointerenter`, `pointerleave` | The control or a container that receives the event. |
| Touch and wheel | `touchstart`, `touchend`, `wheel` | The interactive element. Use rate limiting for frequent events. |
| Keyboard and focus | `keydown`, `keyup`, `focus`, `blur`, `focusin`, `focusout` | A focusable element. Use `focusin` or `focusout` when handling focus movement inside a group. |
| Forms and editing | `input`, `change`, `submit`, `reset`, `invalid`, `compositionstart`, `compositionend` | The input or form that emits the event. |
| Clipboard and drag | `copy`, `cut`, `paste`, `dragstart`, `dragover`, `drop` | The source or drop target. A drop zone may need `dragover.prevent` to accept a drop. |
| Media and assets | `load`, `error`, `play`, `pause`, `ended`, `timeupdate` | The asset or media element. Attach the rule before the event occurs. |
| Page and connectivity | `window.resize`, `window.scroll`, `window.online`, `window.offline`, `document.visibilitychange` | An element in the mounted root. The prefix selects the listener target. |
| CSS and custom events | `animationend`, `transitionend`, `cart:updated` | The element that emits the event or an ancestor when the event bubbles. |

The runtime also provides these triggers.

| Trigger | Behavior |
| --- | --- |
| `init` | Executes when the rule is attached. If rules are added or rewritten dynamically, the newly attached rules can initialize again. |
| `hover` and `hover-out` | React to pointer enter and leave, and to focus crossing the declaring element's boundary. |
| `enter-view` and `leave-view` | React to viewport intersection. The initial offscreen observation is ignored. Read `$detail.ratio` or `$detail.visible`. |
| `resize-element` | Uses Resize Observer. Read `$detail.width` or `$detail.height`. It fires on the initial observation and on size changes. |

### Event modifiers

| Modifier | Accepted input | Result |
| --- | --- | --- |
| `.once` | None | Starts the rule at most once after its filters pass. |
| `.self` | None | Requires the event target to be the source. |
| `.outside` | None | Listens for the event outside the source's composed path. Applies to element rules and cannot be combined with `.self`. |
| `.capture` | None | Uses the native capture phase. |
| `.prevent` | None | Calls the native event's `preventDefault()` before the actions run. |
| `.stop` | None | Calls the native event's `stopPropagation()`. |
| `.trusted` | None | Requires a trusted native event. |
| `.key(Enter,Escape)` | One or more key values | Matches `KeyboardEvent.key`. Use `Space` for the spacebar. |
| `.button(0)` | A button number | Matches `MouseEvent.button`. A primary button is typically zero. |
| `.ctrl`, `.alt`, `.shift`, `.meta` | None | Requires the named key to be pressed. |
| `.debounce(200ms)` | Time | Waits until events stop arriving for the given duration. |
| `.throttle(200ms)` | Time | Limits how often the rule can start. |
| `.when(.enabled)` | One CSS selector | Checks the source against the selector. |
| `.state(menu,true)` | Key, optional value | Compares exactly with the supplied scalar value. With only a key, it checks truthiness. |

Filters are evaluated when the event is received, before a debounced action starts. A newer invocation of a rule stops its previous in-flight work.

## Target resolution

| Expression | Result |
| --- | --- |
| `self` | The declaring element. |
| `parent`, `next`, `previous` | Its parent element, next sibling, or previous sibling. |
| `event` | The element target of the triggering event, when one exists. |
| `.card`, `#notice`, `[data-preview]` | All matching elements in the mounted root. |
| `all(".content, .actions")` | An explicit selector across the mounted root. Quote a selector that contains a comma. |
| `find(.item)` | Matching descendants of the declaring element. |
| `closest(.dialog)` | The nearest matching ancestor or the source itself when it matches. |
| `ref(menu)` | Elements in the mounted root whose `fx-ref` equals the name. |

Relative and selector targets stay inside the active scope. Without a scope, they select elements outside scoped components within the mounted root. If no element matches, element actions do nothing. Shared state and loading actions run once rather than once per match.

## Action arguments

| Argument | Value |
| --- | --- |
| `$value` | The event target's current value or the source's value. |
| `$checked` | The event target's current checked state or the source's checked state. |
| `$key` | The key value on the triggering event. |
| `$detail`, `$detail.name` | The event payload or one of its own fields. Nested paths work. |
| `$result`, `$result.data.name` | The latest result from an earlier stage in the same rule. Nested paths work. |
| `$state.profile.name` | Reads the named state value and any nested own fields. |
| `true`, `false`, `null`, `12` | Parsed as scalar values by actions that accept values. |

Use these references with value-taking actions such as `text($value)`, `set-state(query,$value)`, `set-value($state.form.name)`, and `set-attr(aria-label,$state.title)`. Selectors and CSS values in effects are literal author-supplied arguments.

## Actions

### DOM and accessibility

| Signature | What it does |
| --- | --- |
| `show`, `hide`, `toggle` | Opens, applies, or flips the standard HTML hidden state. |
| `add-class(name,...)`, `remove-class(name,...)`, `toggle-class(name,...)` | Changes the target's class list. |
| `text(value)` | Writes text content. Any markup in the value is rendered as text. |
| `set-attr(name,value)`, `remove-attr(name)`, `toggle-attr(name)` | Writes, removes, or flips a supported attribute. ARIA boolean values use the strings `true` and `false`. |
| `set-style(property,value)` | Writes a CSS property, including `--custom-property` names, as an inline style. |
| `focus`, `blur` | Focuses or blurs the target if it supports that action. |
| `scroll-to([block])` | Scrolls the target into view. Common positions are `start`, `center`, and `nearest`. |
| `copy-text([value])` | Copies the supplied value or the target's text. Clipboard permission and a secure context are browser requirements. |

Supported attributes include `aria-*`, ordinary `data-*`, `role`, `title`, `tabindex`, `hidden`, `disabled`, `readonly`, `required`, `open`, and `inert`. Configuration attributes under `fx` and scripting attributes are outside the attribute action allowlist. For `text()`, the target's previous child nodes are replaced with text.

### Forms and dialogs

| Signature | What it does |
| --- | --- |
| `set-value(value)` | Sets a target's form value where available. |
| `check`, `uncheck` | Sets a supported checked property. |
| `reset-form` | Calls the form element's native reset method. |
| `show-dialog`, `close-dialog` | Opens a native dialog modally or closes it. Use `<dialog>` with an accessible name. |

Changing a value or checked property does not synthesize a native `input` or `change` event. Use a state binding for values that should stay synchronized when updated programmatically.

### State, data, and orchestration

| Signature | What it does |
| --- | --- |
| `set-state(key,value)` | Writes a shared value. |
| `evaluate(expression)` | Returns a value for the next stage. |
| `assign(key,expression)` | Saves the value in the current scope and returns it. |
| `when(expression)` | Continues the rule if the condition is truthy. |
| `toggle-state(key)` | Flips a shared value to a boolean. |
| `increment(key,[step])` | Adds a finite number. The default starting value is zero and the default step is one. Use a negative step to subtract. |
| `submit-json(key,[method])` | Submit a form as same-origin multipart data and store its JSON result, loading status, or error. |
| `load-json(url,key,[statusKey])` | Performs a same-origin HTTP GET, stores the JSON result, and optionally tracks request status. Redirects and unsuccessful responses are treated as errors. |
| `emit(eventName,[detail])` | Dispatches a bubbling custom event on the target. Detail can be a scalar, an argument reference, or a JSON object. |
| `wait(duration)` | Waits before the next stage. In a comma group it runs alongside the other actions. |
| `cancel` | Cancels active library animations on the target. |
| `animate(property,from,to[,duration,delay,easing,iterations])` | Runs a custom two-keyframe effect on a CSS property, such as `animate(background-color,#fff,#c6f2d5,450ms)`. |

See [Compose behavior in HTML](./composition.html) for short expressions with `@key`, boolean operators, and how request results reach the next stage.

Same-origin loads can be canceled by restarting the rule or destroying its runtime. Treat content displayed from a JSON response as data and bind it through `text`, `value`, or a supported attribute.

## Effects

| Group | Preset names |
| --- | --- |
| Visibility | `fade-in`, `fade-out`, `flash` |
| Translation | `slide-up`, `slide-down`, `slide-left`, `slide-right`, and each direction with `-in` or `-out`; `bounce`, `shake` |
| Scale | `scale-in`, `scale-out`, `zoom-in`, `zoom-out`, `grow`, `shrink`, `pulse`, `pop` |
| Rotation | `rotate-in`, `rotate-out`, `spin`, `wobble`, `flip-x`, `flip-y` |
| Effects on appearance | `blur-in`, `blur-out`, `highlight` |

Preset arguments are `(duration, delay, easing, iterations)`. The default duration is 280 ms for most presets. Delay is zero, the default easing is `ease-out`, and the default iteration count is one. Supply a positive integer from one to 1000 for repeated effects.

- Fade-in and fade-out keep the final opacity. Combine an exit with `| hide` to change layout and accessibility state after the fade.
- Other presets release their temporary animation styles at the end. Apply `set-style` or a class if a related visual state should persist.
- Different CSS properties can animate together. On the same property and element, the latest effect takes priority. An interrupted effect skips its obsolete subsequent stages.
- The runtime respects `prefers-reduced-motion` by default. It still applies state, visibility, and persistent opacity endpoints.
- If Web Animations is unavailable, DOM actions and persistent endpoints still execute.

## State and bindings

Read the [state and bindings guide](./state.md) for explanations and examples of each destination.

State lives in memory. Mark a component with `fx-scope` to give each instance separate state and targets. The nearest scope owns the bindings and rules inside it. Markup outside scopes uses the shared runtime state. An initializer only seeds keys that have no value. Several elements can observe the same key. Bindings update synchronously when its value changes.

```html
<!-- State drives both panel visibility and accessible button state. -->
<section fx-state='{"open":false,"tab":"overview"}'>
  <!-- Toggle the open flag rather than changing the panel directly. -->
  <button type="button" fx="click: toggle-state(open)"
    aria-controls="settings" fx-bind="attr(aria-expanded): open">
    Settings
  </button>
  <!-- The hidden attribute prevents a flash before the first binding update. -->
  <div id="settings" hidden fx-bind="visible: open">
    <p fx-bind="visible: tab(overview)">Overview settings</p>
  </div>
</section>
```

| Binding | Writes |
| --- | --- |
| `text: name` | Safe text content. |
| `value: field` | The form control's value. Add an input rule for two-way synchronization. |
| `checked: selected` | The form control's checked property. |
| `disabled: busy` | The form control's disabled property. |
| `visible: open` | The inverse of the standard HTML hidden state. |
| `class(active): selected` | Presence of a class using a truthy value or equality result. |
| `attr(aria-expanded): open` | A supported attribute using the current value or an equality result. |

Use `profile.name` to read nested data, `tab(overview)` for an equality comparison, and semicolons for several bindings on the same element.

## JavaScript API

### Mount and unmount

```js
import { createEffects } from './src/index.js';

// Mount only the widget and seed its initial state before scanning.
const runtime = createEffects(document.querySelector('#widget'), {
  state: { open: false },
  observe: true,
  respectReducedMotion: true,
  // Report errors with the affected element and declarative rule.
  onError: ({ error, element, rule }) => {
    console.warn(error.message, element, rule);
  },
});

// Write state, read the stored value, then rescan if markup changed.
runtime.setState('open', true);
console.log(runtime.getState('open'));
runtime.refresh();
// Call this when the widget is removed.
runtime.destroy();
```

| Option or method | Behavior |
| --- | --- |
| `createEffects(root, options)` | Mounts on a Document, Element, or ShadowRoot. Use an explicit ShadowRoot for markup inside an isolated web component. |
| `options.state` | Initial values in an object. These keys take precedence over HTML defaults. |
| `options.observe` | Defaults to true. Watches inserted and removed nodes and relevant attribute and class changes. |
| `options.respectReducedMotion` | Defaults to true. Respects the browser's reduced-motion preference. |
| `options.onError` | Receives `{ error, element, rule }`. Without a callback, an invalid or failed rule reports a warning. |
| `options.actions`, `options.effects` | Objects that register extension callbacks before the initial scan. |
| `getState(key,[element])`, `setState(key,value,[element])` | Read and write shared state or the scope of a supplied element. |
| `refresh()` | Re-scans the mounted root, including after updates with observation disabled. |
| `destroy()` | Releases event listeners and observers, aborts pending work, and stops active animations. Previously committed DOM and state changes stay applied. |

Use the automatic module for ordinary pages. Mount one runtime per nonoverlapping root to avoid installing duplicated handlers.

### Register an action or effect

```js
const runtime = createEffects(document);

// The callback receives the target selected by the rule.
runtime.registerAction('select-field', ({ element }) => {
  element.select();
});

// Define the property channel, keyframes, and default duration.
runtime.registerEffect('soft-outline', () => ({
  channel: 'outlineColor',
  keyframes: [{ outlineColor: '#2b7' }, { outlineColor: 'transparent' }],
  duration: 400,
}));
```

Action names are lowercase, may include hyphens, and must be unique. A callback receives `element`, `source`, `args`, the triggering `event`, `signal`, `window`, `getState`, `setState`, `emit`, `cancel`, `reduced`, and `play`. Return a promise when the next stage should wait. Check the abort signal when performing asynchronous work.

An effect factory receives `{ element, computed, prime }` and returns `{ channel, keyframes }` with optional `duration`, `easing`, `additive`, and `persist`. Use a JavaScript CSS property name for the animation channel. Register effects before scanning when possible so class shortcuts are recognized immediately.

## Troubleshooting

For step-by-step checks and fixes, open the [troubleshooting guide](./troubleshooting.md).

| Symptom | Check |
| --- | --- |
| A button does nothing | Confirm the auto module loaded, the source is inside the mounted root, and native events use their correct listener target. Check rule warnings in the browser console. |
| An element stays invisible | Run `show` if it is hidden. A fade changes opacity, and your CSS can still hide elements independently. |
| One animation replaces another | Put effects on different properties in the same stage, or use a pipe to sequence effects on the same property. |
| Actions pick the wrong element | Use a unique ID, a local `find(...)`, or a `ref(...)` tied to the mounted root. |
| The state changes but the displayed value is blank | Verify the binding key and any nested property path, and seed the default state before relying on it. |
| A clipboard action fails | Open the page on localhost or HTTPS and trigger the action from a user interaction. |
| A JSON load fails | Check the same-origin URL, HTTP status, and valid JSON response. A redirect is surfaced as a failed request. |
| A motion example jumps directly to its final state | Check the browser's reduced-motion setting or Web Animations support. |
