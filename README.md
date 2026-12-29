# DOM Effects

[![CI](https://github.com/yazan-alnugnugh/dom-effects/actions/workflows/verify.yml/badge.svg?branch=main&event=push)](https://github.com/yazan-alnugnugh/dom-effects/actions/workflows/verify.yml)
[![npm version](https://img.shields.io/npm/v/@yazan.alnughnugh/dom-effects)](https://www.npmjs.com/package/@yazan.alnughnugh/dom-effects)
[![TypeScript declarations included](https://img.shields.io/badge/types-included-3178c6)](./src/index.d.ts)
[![GitHub release](https://img.shields.io/github/v/release/yazan-alnugnugh/dom-effects?label=GitHub%20release)](https://github.com/yazan-alnugnugh/dom-effects/releases/latest)
[![MIT license](https://img.shields.io/github/license/yazan-alnugnugh/dom-effects)](./LICENSE)

A browser library with a dependency-free runtime for declaring interactions in HTML. Use classes for shortcuts and custom attributes for event rules, shared state, multi-element actions, animations, and simple data loading.

[Documentation](https://yazan-alnugnugh.github.io/dom-effects/docs/) · [Examples](https://yazan-alnugnugh.github.io/dom-effects/docs/examples.html) · [Playground](https://yazan-alnugnugh.github.io/dom-effects/demo/) · [npm](https://www.npmjs.com/package/@yazan.alnughnugh/dom-effects) · [Full reference](https://yazan-alnugnugh.github.io/dom-effects/docs/reference.html) · [Cookbook](https://yazan-alnugnugh.github.io/dom-effects/docs/recipes.html)

## Quick start

Add the hosted module to your HTML once, then try a class shortcut on a button.

```html
<!-- Load the automatic runtime before using a class shortcut. -->
<script type="module" src="https://yazan-alnugnugh.github.io/dom-effects/src/auto.js"></script>

<!-- Animate this button itself when clicked. -->
<button type="button" class="click.pulse.280ms">Try pulse</button>
```

Click the button to play the effect, or try more interactions in the [online playground](https://yazan-alnugnugh.github.io/dom-effects/demo/#examples).

## Install in a bundled app

```sh
# Install the released package.
npm install @yazan.alnughnugh/dom-effects@0.3.0
```

```js
// Let the auto entry point mount the runtime.
import '@yazan.alnughnugh/dom-effects/auto';
```

The same version is available as an installable tarball in the [GitHub release](https://github.com/yazan-alnugnugh/dom-effects/releases/tag/v0.3.0).

The package includes TypeScript declarations and an [HTML checker](https://yazan-alnugnugh.github.io/dom-effects/docs/tooling.html). See the [changelog](./CHANGELOG.md) for release and upgrade details.

## Laravel Blade + Vite

DOM Effects can progressively enhance server-rendered Blade pages without replacing Laravel routes, controllers, validation, or form handling. Install it through npm and load the automatic entry point from your Vite entry file.

```js
// resources/js/app.js
// Use this import in the Laravel Vite entry point.
import '@yazan.alnughnugh/dom-effects/auto';
```

In a Blade layout that loads that entry with `@vite('resources/js/app.js')`, add a local interaction:

```blade
{{-- Render server feedback only when the session has a status message. --}}
@if (session('status'))
    <div id="save-notice">
        <p role="status">{{ session('status') }}</p>
        {{-- Fade the notice before hiding it from layout. --}}
        <button type="button" fx="click: fade-out(180ms) | hide -> #save-notice">
            Dismiss
        </button>
    </div>
@endif
```

For a complete profile form with Laravel validation, CSRF protection, loading and error feedback, and a normal POST fallback without JavaScript, see the [Laravel integration guide](./docs/laravel.md). The runtime is framework-agnostic; this is an integration pattern, not a Composer package or a claim of Livewire compatibility. The npm package has a separate dependency for its HTML-checking CLI.

## Short HTML attributes

Version 0.3.0 accepts `fx`, `fx-bind`, and the other `fx-` attributes. For example, `<template fx-each="items" fx-key="id">` repeats one row per item. Existing `data-fx` attributes continue to work. See the [upgrade notes](./CHANGELOG.md#030) for details.

## Class shortcuts

```html
<!-- Class shortcuts encode the event, effect, and duration. -->
<button type="button" class="hover.fade.in.3">Reveal over three seconds</button>
<button type="button" class="click.pulse.280ms">Pulse on click</button>
<!-- Combine entrance effects on the element itself. -->
<div class="enter-view.slide.up.0.5 enter-view.fade.in.0.5">A combined entrance</div>
```

The format is `event.effect.duration`. Parts of an effect name may be separated by dots, so `fade.in` is `fade-in` and `slide.up.out` is `slide-up-out`. A bare duration means seconds. Use `ms` for milliseconds. Recognized effect classes can live alongside ordinary CSS classes.

On hover-capable devices, `hover.fade.in` starts transparent and restores the element's original opacity when revealed. Give the element a keyboard focus target or use a permanently visible trigger for important content. On touch-only devices and when reduced motion is enabled, the initial transparent style is skipped.

## Event rules

```html
<!-- Run show before animating the separate notice. -->
<button type="button"
    data-fx="click: show, fade-in(250ms), slide-up(250ms) -> #notice">
    Show notice
</button>
<!-- The target starts hidden. -->
<div id="notice" role="status" hidden>Changes saved.</div>
```

```text
event.modifier(argument): action(argument), another-action
| next-stage -> target; event: another-rule
```

- Use a comma for actions in the same stage. Animations of different CSS properties can run together.
- Use a pipe to start the next stage after the current one finishes.
- Use an arrow to select targets. The default target is the element that declares the rule.
- Use a semicolon between rules. Quote text or selectors that contain punctuation.
- If a new run starts for the same rule, the previous run's pending stages and animations stop. For overlapping animations on the same element and property, the newer effect takes precedence.

For example, show a message, wait, fade it out, and then hide it:

```html
<!-- Each pipe waits for the previous stage; the hide comes after fading out. -->
<button type="button" data-fx="
    click: show, fade-in(180ms) | wait(1.5s) | fade-out(200ms) | hide -> #message
">Notify</button>
<p id="message" role="status" hidden>All changes saved.</p>
```

### Events and conditions

Use native event names such as `click`, `dblclick`, `pointerdown`, `touchstart`, `focus`, `blur`, `keydown`, `input`, `change`, `submit`, `dragenter`, `drop`, `scroll`, `play`, `ended`, and `animationend`. Use `window.resize`, `window.online`, or `document.visibilitychange` for events on those targets. Custom event types such as `cart:changed` work as ordinary DOM events.

| Trigger | Meaning |
| --- | --- |
| `hover` and `hover-out` | Pointer enter and leave. Focus entering or leaving the element also triggers them. |
| `init` | Runs when the rule is attached, including rules on dynamically inserted elements. |
| `enter-view` and `leave-view` | Enter and leave the viewport using Intersection Observer. Read `$detail.ratio` and `$detail.visible` in actions. |
| `resize-element` | Observe the element's size with Resize Observer. Read $detail.width and $detail.height in actions. |

| Modifier | Meaning |
| --- | --- |
| `.once` | Run once after the filters pass. |
| `.self`, `.outside`, `.capture` | Match the declaring element itself, activity outside the declaring element, or the capture phase of a native event. |
| `.prevent`, `.stop` | Prevent the default action or stop propagation of a native event. |
| `.key(Escape,Enter)`, `.button(0)` | Match one of the listed keys or a pointer button. Use `Space` for the spacebar. |
| `.ctrl`, `.alt`, `.shift`, `.meta`, `.trusted` | Require a modifier key or a browser-trusted native event. |
| `.debounce(200ms)`, `.throttle(200ms)` | Wait for a burst to settle or limit how often the rule starts. |
| `.when(.allowed)` | Require a CSS selector to match the declaring element. |
| `.state(menu,true)` | Require a named state to equal a value. Omit the value to test truthiness. |

### Selecting other elements

| Target | Selects |
| --- | --- |
| `self`, `parent`, `next`, `previous` | The source, its parent, or an adjacent element. |
| `event` | The native event's element target. |
| `#panel`, `.item`, `all(".content, .actions")` | Matches inside the mounted document, element, or shadow root. |
| `find(".item")`, `closest(".dialog")` | Descendants of the source or the closest matching ancestor. |
| `ref(menu)` | Elements with `data-fx-ref="menu"` in the mounted root. |

```html
<!-- The selector matches every card rather than just the first. -->
<button data-fx="click: toggle-class(selected) -> .preview-card">Toggle all</button>
<section class="preview-card">One</section>
<section class="preview-card">Two</section>
```

## State and bindings

Initialize named values with JSON in `data-fx-state`. Bind a value with `data-fx-bind` so other elements can react. An initial value only seeds a key that has no value yet. Add [data-fx-scope](https://yazan-alnugnugh.github.io/dom-effects/docs/rule-scope.html) to repeat components with independent state and targets.

```html
<!-- Initialize shared state for the panel, input, and counter. -->
<section data-fx-state='{"open":false,"count":0,"name":""}'>
  <!-- Toggle state and keep aria-expanded synchronized. -->
  <button type="button" data-fx="click: toggle-state(open)"
      data-fx-bind="attr(aria-expanded): open" aria-controls="panel">
    Settings
  </button>
  <!-- The panel reads open; the input and output share name. -->
  <div id="panel" hidden data-fx-bind="visible: open">
    <input aria-label="Name" data-fx="input: set-state(name,$value)">
    <span data-fx-bind="text: name"></span>
    <button type="button" data-fx="click: increment(count)">Add one</button>
    <output data-fx-bind="text: count">0</output>
  </div>
</section>
```

Bindings support `text`, `value`, `checked`, `disabled`, `visible`, `class(name)`, and `attr(name)`. Use `visible: tab(details)` for exact equality or `text: profile.user.name` for a nested field.

Action arguments can read `$value`, `$checked`, `$key`, `$detail.path`, and `$state.key`. Numbers, `true`, `false`, and `null` are parsed as scalar values. State actions run once per stage even if a rule targets several elements.

```html
<!-- Fetch JSON into profile; the nested name binding displays the response. -->
<button type="button" data-fx="click: load-json(/profile.json,profile)">Load profile</button>
<p data-fx-bind="text: profile.name"></p>
```

`load-json` performs a same-origin GET, parses the JSON body, and stores it in state. A newer run of the same rule aborts an in-flight request. Use the error callback when extending the runtime to surface network failures.

Use [submit-json](https://yazan-alnugnugh.github.io/dom-effects/docs/action-submit-json.html) to send a same-origin form and bind loading, success, and validation errors.

## Compose behavior in HTML

Use `evaluate` to calculate a result, `assign` to update state, and `when` to conditionally run the rest of a rule. List expressions such as `map` and `where` can update data rendered by your own keyed HTML templates. See the [composition guide](./docs/composition.md) for examples.

## Effects and actions

| Effects | Presets |
| --- | --- |
| Opacity | `fade-in`, `fade-out`, `flash` |
| Movement | `slide-up`, `slide-down`, `slide-left`, `slide-right`, with optional `-in` or `-out` suffixes, plus `bounce` and `shake` |
| Scale | `scale-in`, `scale-out`, `zoom-in`, `zoom-out`, `grow`, `shrink`, `pulse`, `pop` |
| Rotation | `rotate-in`, `rotate-out`, `spin`, `wobble`, `flip-x`, `flip-y` |
| Filter and color | `blur-in`, `blur-out`, `highlight` |

Effect arguments are positional `(duration, delay, easing, iterations)`. For example, `fade-in(400ms, 100ms, ease-in-out, 1)`. Use `animate(property, from, to, duration, delay, easing, iterations)` to animate another CSS property directly. Browsers determine which CSS values are interpolable.

Fade effects keep their final opacity. Other animation presets release their animation when finished, so authored styles remain in effect. Pair an exit effect with `| hide` when the element should also leave the layout. Reduced motion skips animations and preserves state and visibility changes.

| Actions | Available names |
| --- | --- |
| Visibility and appearance | `show`, `hide`, `toggle`, `add-class`, `remove-class`, `toggle-class`, `set-style`, `animate`, `cancel` |
| Content and attributes | `text`, `set-attr`, `remove-attr`, `toggle-attr`, `copy-text` |
| Forms, focus, and navigation | `set-value`, `check`, `uncheck`, `reset-form`, `focus`, `blur`, `scroll-to`, `show-dialog`, `close-dialog` |
| State and timing | `set-state`, `toggle-state`, `increment`, `load-json`, `wait`, `emit` |

Custom events connect components without directly referencing their internals:

```html
<!-- Dispatch a bubbling custom event containing a quantity. -->
<button data-fx='click: emit(cart:added, {"quantity":2}) -> #cart'>Add items</button>
<!-- The target reads the event detail and updates its bound state. -->
<aside id="cart" data-fx="cart:added: set-state(quantity,$detail.quantity), pulse">
  Items added <span data-fx-bind="text: quantity">0</span>
</aside>
```

`text` writes text content. Attribute actions accept ARIA and ordinary data attributes plus selected form and accessibility attributes. Rules and bindings cannot rewrite the library's own configuration attributes.

## Extend or mount a smaller tree

Most interaction rules live entirely in markup. Use the JavaScript API for integrations that need new operations, such as an application-specific validation flow or an external widget.

```js
import { createEffects } from 'https://yazan-alnugnugh.github.io/dom-effects/src/index.js';

// Mount a widget runtime with an initial counter and custom action.
const effects = createEffects(document.querySelector('#widget'), {
    state: { count: 0 },
    onError: ({ error, element, rule }) => console.warn(error, element, rule),
    actions: {
        select: ({ element }) => element.select(),
    },
});

// The factory describes an opacity animation with a default duration.
effects.registerEffect('dim', () => ({
    channel: 'opacity',
    keyframes: [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }],
    duration: 350,
}));

// data-fx="focus: select" on an input, or class="click.dim.350ms"
effects.setState('count', 2);
```

Mount on a document, element, or shadow root. Newly inserted rules and attributes are picked up automatically. Set `observe: false` for a static tree and call `refresh()` after intentional updates. Call `destroy()` to remove event handlers, disconnect observers, and stop in-flight sequences when unmounting. Mount a shadow root explicitly when its rules should be isolated.

## Scope

The runtime uses modern DOM APIs and Web Animations. Visibility and state actions still run when Web Animations are unavailable. The library covers common UI behavior without hand-written event handlers. Custom application logic remains available through registered actions and effects.

## License

DOM Effects is released under the [MIT License](./LICENSE).
