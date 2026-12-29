# DOM Effects cookbook

Each example assumes the auto module is loaded once in the page. The examples use normal HTML controls, so you can style them with your application's CSS.

```html
<!-- Mount the runtime automatically for these standalone HTML recipes. -->
<script type="module" src="/dom-effects/src/auto.js"></script>
```

You can try six of these patterns in the [interactive playground](../demo/#examples).

## Reveal another element on hover or focus

Declare the rules on a visible control. A user can focus that control by keyboard as well as hover it with a mouse.

```html
<!-- The button stays visible and is the source of both rules. -->
<button type="button"
  fx="hover: show, fade-in(300ms), slide-up(300ms) -> #preview;
           hover-out: fade-out(180ms) | hide -> #preview">
  Show preview
</button>

<!-- Each rule uses the arrow to select this target. -->
<p id="preview" hidden>The preview is open.</p>
```

When the pointer or focus leaves while the entrance is still running, the exit effect takes precedence. If the user re-enters before the exit finishes, the stale hide step does not run.

## Animate several elements together

```html
<!-- One rule matches both targets by name. -->
<button type="button"
  fx="click: show, fade-in(260ms), scale-in(260ms) -> ref(result)">
  Reveal results
</button>

<article fx-ref="result" hidden>First result</article>
<article fx-ref="result" hidden>Second result</article>
```

Use different animation properties in the same stage. Here the two effects use opacity and scale.

## Create a disclosure with outside click and Escape

State controls both the menu and the button's accessible status. The outside rule is placed on the wrapper so that a click on the toggle button counts as inside.

```html
<!-- Close on outside click or Escape only while the menu is open. -->
<div fx-state='{"menuOpen":false}'
  fx="click.outside.state(menuOpen,true): set-state(menuOpen,false);
           keydown.key(Escape).state(menuOpen,true):
             set-state(menuOpen,false), focus -> find(button)">
  <!-- Keep the expanded ARIA state in sync with the open flag. -->
  <button type="button" aria-controls="settings-menu"
    fx="click: toggle-state(menuOpen)"
    fx-bind="attr(aria-expanded): menuOpen">
    Settings
  </button>

  <!-- The binding keeps the region hidden while menuOpen is false. -->
  <div id="settings-menu" hidden fx-bind="visible: menuOpen">
    <a href="/profile">Profile settings</a>
    <a href="/notifications">Notification settings</a>
  </div>
</div>
```

For a modal instead of a disclosure, use a native dialog with the next recipe. The browser then manages modal focus and dismissal.

## Open and close a native dialog

```html
<!-- Open the native modal and animate its entrance. -->
<button type="button" fx="click: show-dialog, fade-in(160ms) -> #preferences">
  Edit preferences
</button>

<!-- aria-labelledby names the dialog for assistive technology. -->
<dialog id="preferences" aria-labelledby="preferences-title">
  <h2 id="preferences-title">Preferences</h2>
  <p>Choose your account settings.</p>
  <button type="button" autofocus
    fx="click: close-dialog -> closest(dialog)">
    Close
  </button>
</dialog>
```

## Connect a form field and a preview

```html
<div fx-state='{"displayName":""}'>
  <label for="display-name">Display name</label>

  <!-- $value reads what the user typed. -->
  <input id="display-name"
    fx="input: set-state(displayName,$value)"
    fx-bind="value: displayName">

  <!-- The preview displays the value as plain text. -->
  <output aria-label="Display name preview"
    fx-bind="text: displayName"></output>

  <button type="button" fx="click: set-state(displayName,'')">Clear</button>
</div>
```

When another rule updates the same state, both the preview and field update. To run an action only on Enter, use `keydown.key(Enter)` instead of `input`.

## Switch panels with shared state

This control uses two buttons with a pressed state. Each panel shows only for its matching value.

```html
<!-- Keep a single state value for the mutually exclusive panels. -->
<section fx-state='{"plan":"summary"}'>
  <!-- Each pressed binding compares the same state key. -->
  <div role="group" aria-label="Plan details">
    <button type="button"
      fx="click: set-state(plan,summary)"
      fx-bind="attr(aria-pressed): plan(summary)">
      Summary
    </button>
    <button type="button"
      fx="click: set-state(plan,details)"
      fx-bind="attr(aria-pressed): plan(details)">
      Details
    </button>
  </div>

  <!-- Only the panel matching the selected value is visible. -->
  <p fx-bind="visible: plan(summary)">Summary of the plan.</p>
  <p hidden fx-bind="visible: plan(details)">More details about the plan.</p>
</section>
```

## Show an animated confirmation

The comma group starts both animations. The pipes let the message stay visible and then finish fading before it is hidden again.

```html
<!-- Show and animate together, then wait before the fade and final hide. -->
<button type="button"
  fx="click: show, fade-in(180ms), slide-up(180ms)
    | wait(1.5s)
    | fade-out(200ms)
    | hide -> #save-notice">
  Show confirmation
</button>

<p id="save-notice" role="status" hidden>Changes saved.</p>
```

## Load and render JSON

Put this data in `example.json` next to the served HTML.

```json
{
  "name": "DOM Effects",
  "summary": "Declarative events and animations."
}
```

Then use a rule and two bindings to display it.

```html
<!-- This is a GET on the current site. load-json stores the response as library. -->
<button type="button"
  fx="click: load-json(./example.json,library)
    | show, fade-in(260ms), slide-up(260ms) -> #library-result">
  Load library details
</button>

<!-- Bindings can read fields inside the returned object. -->
<div id="library-result" hidden>
  <strong fx-bind="text: library.name"></strong>
  <p fx-bind="text: library.summary"></p>
</div>
```

## Notify a separate component

The source emits a custom event on the cart. The cart listens for that event and reads the detail payload.

```html
<!-- Send a named event with a JSON quantity payload. -->
<button type="button"
  fx='click: emit(cart:added, {"quantity":2}) -> ref(cart)'>
  Add two items
</button>

<!-- The receiver reads the payload and updates its own display. -->
<aside fx-ref="cart"
  fx="cart:added: set-state(lastAdded,$detail.quantity), pulse">
  Items added <output fx-bind="text: lastAdded">0</output>
</aside>
```

## Use viewport and size events

```html
<!-- Volume and speed of scroll input do not matter to Intersection Observer. -->
<section fx="enter-view.once: fade-in(300ms), slide-up(300ms)">
  <h2>Features</h2>
</section>

<!-- Debounce the size observation before storing width. -->
<div fx="resize-element.debounce(100ms): set-state(measuredWidth,$detail.width)">
  Width <output fx-bind="text: measuredWidth"></output>
</div>
```

Use size observations for lightweight presentation state. Avoid repeatedly changing the layout of the same element as a direct response to its size.

## Add a custom action for your app

Most interactions can stay in HTML. Use an extension when a rule needs to call an application function.

```js
import { createEffects } from './src/index.js';

// Register a named callback when mounting this checkout component.
createEffects(document.querySelector('#checkout'), {
  // requestSubmit preserves native validation and the submit event.
  actions: {
    'request-form-submit': ({ element }) => element.requestSubmit(),
  },
  onError: ({ error, rule }) => console.warn(rule, error),
});
```

```html
<!-- Mount the custom-action example on this checkout root. -->
<section id="checkout">
  <form id="details" action="/checkout" method="post">
    <label for="contact">Contact email</label>
    <input id="contact" name="email" type="email" required>
  </form>
  <!-- Target the form from a separate control to run requestSubmit. -->
  <button type="button" fx="click: request-form-submit -> #details">
    Continue
  </button>
</section>
```

Serve the form from your application and use its normal authentication, validation, and CSRF handling as appropriate. Registering a custom action keeps that app-specific operation separate from the declarative rules.
