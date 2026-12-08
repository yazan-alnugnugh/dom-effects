# DOM Effects cookbook

Each example assumes the auto module is loaded once in the page. The examples use normal HTML controls, so you can style them with your application's CSS.

```html
<script type="module" src="/dom-effects/src/auto.js"></script>
```

You can try six of these patterns in the [interactive playground](../demo/#examples).

## Reveal another element on hover or focus

Declare the rules on a visible control. A user can focus that control by keyboard as well as hover it with a mouse.

```html
<!-- The button stays visible and is the source of both rules. -->
<button type="button"
  data-fx="hover: show, fade-in(300ms), slide-up(300ms) -> #preview;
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
  data-fx="click: show, fade-in(260ms), scale-in(260ms) -> ref(result)">
  Reveal results
</button>

<article data-fx-ref="result" hidden>First result</article>
<article data-fx-ref="result" hidden>Second result</article>
```

Use different animation properties in the same stage. Here the two effects use opacity and scale.

## Create a disclosure with outside click and Escape

State controls both the menu and the button's accessible status. The outside rule is placed on the wrapper so that a click on the toggle button counts as inside.

```html
<div data-fx-state='{"menuOpen":false}'
  data-fx="click.outside.state(menuOpen,true): set-state(menuOpen,false);
           keydown.key(Escape).state(menuOpen,true):
             set-state(menuOpen,false), focus -> find(button)">
  <button type="button" aria-controls="settings-menu"
    data-fx="click: toggle-state(menuOpen)"
    data-fx-bind="attr(aria-expanded): menuOpen">
    Settings
  </button>

  <!-- The binding keeps the region hidden while menuOpen is false. -->
  <div id="settings-menu" hidden data-fx-bind="visible: menuOpen">
    <a href="/profile">Profile settings</a>
    <a href="/notifications">Notification settings</a>
  </div>
</div>
```

For a modal instead of a disclosure, use a native dialog with the next recipe. The browser then manages modal focus and dismissal.

## Open and close a native dialog

```html
<button type="button" data-fx="click: show-dialog, fade-in(160ms) -> #preferences">
  Edit preferences
</button>

<!-- aria-labelledby names the dialog for assistive technology. -->
<dialog id="preferences" aria-labelledby="preferences-title">
  <h2 id="preferences-title">Preferences</h2>
  <p>Choose your account settings.</p>
  <button type="button" autofocus
    data-fx="click: close-dialog -> closest(dialog)">
    Close
  </button>
</dialog>
```

## Connect a form field and a preview

```html
<div data-fx-state='{"displayName":""}'>
  <label for="display-name">Display name</label>

  <!-- $value reads what the user typed. -->
  <input id="display-name"
    data-fx="input: set-state(displayName,$value)"
    data-fx-bind="value: displayName">

  <!-- The preview displays the value as plain text. -->
  <output aria-label="Display name preview"
    data-fx-bind="text: displayName"></output>

  <button type="button" data-fx="click: set-state(displayName,'')">Clear</button>
</div>
```

When another rule updates the same state, both the preview and field update. To run an action only on Enter, use `keydown.key(Enter)` instead of `input`.

## Switch panels with shared state

This control uses two buttons with a pressed state. Each panel shows only for its matching value.

```html
<section data-fx-state='{"plan":"summary"}'>
  <div role="group" aria-label="Plan details">
    <button type="button"
      data-fx="click: set-state(plan,summary)"
      data-fx-bind="attr(aria-pressed): plan(summary)">
      Summary
    </button>
    <button type="button"
      data-fx="click: set-state(plan,details)"
      data-fx-bind="attr(aria-pressed): plan(details)">
      Details
    </button>
  </div>

  <p data-fx-bind="visible: plan(summary)">Summary of the plan.</p>
  <p hidden data-fx-bind="visible: plan(details)">More details about the plan.</p>
</section>
```

## Show an animated confirmation

The comma group starts both animations. The pipes let the message stay visible and then finish fading before it is hidden again.

```html
<button type="button"
  data-fx="click: show, fade-in(180ms), slide-up(180ms)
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
  data-fx="click: load-json(./example.json,library)
    | show, fade-in(260ms), slide-up(260ms) -> #library-result">
  Load library details
</button>

<!-- Bindings can read fields inside the returned object. -->
<div id="library-result" hidden>
  <strong data-fx-bind="text: library.name"></strong>
  <p data-fx-bind="text: library.summary"></p>
</div>
```

## Notify a separate component

The source emits a custom event on the cart. The cart listens for that event and reads the detail payload.

```html
<button type="button"
  data-fx='click: emit(cart:added, {"quantity":2}) -> ref(cart)'>
  Add two items
</button>

<aside data-fx-ref="cart"
  data-fx="cart:added: set-state(lastAdded,$detail.quantity), pulse">
  Items added <output data-fx-bind="text: lastAdded">0</output>
</aside>
```

## Use viewport and size events

```html
<!-- Volume and speed of scroll input do not matter to Intersection Observer. -->
<section data-fx="enter-view.once: fade-in(300ms), slide-up(300ms)">
  <h2>Features</h2>
</section>

<!-- Debounce the size observation before storing width. -->
<div data-fx="resize-element.debounce(100ms): set-state(measuredWidth,$detail.width)">
  Width <output data-fx-bind="text: measuredWidth"></output>
</div>
```

Use size observations for lightweight presentation state. Avoid repeatedly changing the layout of the same element as a direct response to its size.

## Add a custom action for your app

Most interactions can stay in HTML. Use an extension when a rule needs to call an application function.

```js
import { createEffects } from './src/index.js';

createEffects(document.querySelector('#checkout'), {
  actions: {
    'request-form-submit': ({ element }) => element.requestSubmit(),
  },
  onError: ({ error, rule }) => console.warn(rule, error),
});
```

```html
<section id="checkout">
  <form id="details" action="/checkout" method="post">
    <label for="contact">Contact email</label>
    <input id="contact" name="email" type="email" required>
  </form>
  <button type="button" data-fx="click: request-form-submit -> #details">
    Continue
  </button>
</section>
```

Serve the form from your application and use its normal authentication, validation, and CSRF handling as appropriate. Registering a custom action keeps that app-specific operation separate from the declarative rules.
