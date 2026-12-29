# DOM Effects

Add behavior to HTML using class shortcuts, event rules, and state bindings. Pick a topic in the sidebar to see its syntax, try an example, and copy the code.

## Try it locally

Open the [playground](../demo/) to try the library, or clone the repository and start the local documentation server.

```sh
# Clone the complete project, then start its local documentation and demo.
git clone https://github.com/yazan-alnugnugh/dom-effects.git
cd dom-effects
# Install the exact locked development dependencies.
npm ci
npm run demo
```

Open the local URL printed by the server, then follow the Documentation link. Run `npm test` for the automated checks.

## Load the library

Copy the library’s `src` folder into your project and serve the page over HTTP. Add the automatic module once.

```html
<!-- Load the browser module; it mounts the runtime automatically. -->
<script type="module" src="./src/auto.js"></script>
```

The module mounts the runtime on the document. The example snippets on this site assume you already loaded it. When an app manages its own mount lifecycle, see [createEffects()](./api-create-effects.html).

For a bundled app, install a versioned release and import the automatic entry point. The same version is also available in the [GitHub release](https://github.com/yazan-alnugnugh/dom-effects/releases/tag/v0.3.0).

```sh
# Install the published package in a bundler project.
npm install @yazan.alnughnugh/dom-effects@0.3.0
```

```js
// Use the auto entry instead of manually mounting a runtime.
import '@yazan.alnughnugh/dom-effects/auto';
```

Using Laravel? Follow the [Blade + Vite integration guide](./laravel.md) for installation and a complete validated form.

## Write short attributes

The examples here use `fx` for event rules and `fx-` names for related attributes, such as `fx-bind`, `fx-state`, and `fx-each`.

```html
<!-- Seed a shared counter and update its bound output on each click. -->
<section fx-state='{"count":0}'>
  <button type="button" fx="click: increment(count)">Add one</button>
  <output fx-bind="text: count">0</output>
</section>
```

The original, standards-compatible `data-fx` and `data-fx-*` names continue to work. You can mix the two forms on a page. For the same attribute on the same element, the `data-` spelling takes precedence. The npm release above supports both spellings.

## Class shortcuts

Use a class for a preset animation on the same element that handles the event.

```html
<!-- The class shortcut means click, pulse effect, 350 milliseconds. -->
<button type="button" class="click.pulse.350ms">Preview pulse</button>
```

The class names the event, effect, and duration. See [class shortcuts](./rule-class.html) and [all effects](./examples.html#effects).

## Event rules

Use `fx` when you want to pass arguments, select another element, or combine actions.

```html
<!-- Show the message before starting its fade animation. -->
<button type="button" fx="click: show, fade-in(280ms) -> #welcome">
  Show message
</button>
<p id="welcome" role="status" hidden>Welcome to DOM Effects.</p>
```

The [event rules guide](./events.html) shows how to choose an event, combine modifiers, and order several actions.

### Events and conditions

Native events use their usual browser names. Add a modifier like [once](./modifier-once.html) or [debounce](./modifier-debounce.html) to control when a rule runs.

### Selecting other elements

A target after `->` identifies what an action updates. The [targeting guide](./targets.html) compares selectors, relative elements, named references, and scope boundaries.

## State and bindings

Seed a value with `fx-state`, change it with an action, and display it with `fx-bind`.

```html
<!-- Declare the initial state once. -->
<section fx-state='{"count":0}'>
  <!-- Increment the state rather than editing the output directly. -->
  <button type="button" fx="click: increment(count)">Add one</button>
  <!-- The binding mirrors the current value after every change. -->
  <output fx-bind="text: count">0</output>
</section>
```

The [state and bindings guide](./state.html) explains where each value comes from, what each binding changes, and how to keep form controls in sync.

### Repeat a component with independent state

Add [fx-scope](./rule-scope.html) to each copy of a menu, dialog, or form. Each instance can reuse names like `open` and `ref(panel)` independently.

### Render a list from data

The [dynamic lists guide](./dynamic-state.html) shows how to repeat a template, calculate and filter values, and store a filter in the URL or a preference on the device. Follow the [inventory tutorial](./inventory-tutorial.html) to build a complete example from an empty page.

### Submit a form

The [forms and requests guide](./forms.html) shows a complete form that can display loading, success, and validation messages from the server.

## Effects and actions

Use actions to update the DOM, forms, or shared state. Follow the [motion guide](./motion.html) to choose effects, set timing, and handle repeated clicks.

## Extend or mount a smaller tree

The [integration guide](./integration.html) shows how to mount and clean up a runtime and register extensions.

## Check markup

Use the [HTML checker](./tooling.html) for diagnostics you can use in your editor terminal or CI. If the page behaves differently than expected, follow the [troubleshooting guide](./troubleshooting.html).

## Scope

The [reference](./reference.html) covers runtime behavior and troubleshooting. The [cookbook](./recipes.html) combines features into patterns such as tabs, dialogs, and dismissible notices.
