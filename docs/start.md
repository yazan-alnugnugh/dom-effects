# DOM Effects

Add behavior to HTML using class shortcuts, event rules, and state bindings. Pick a topic in the sidebar to see its syntax, try an example, and copy the code.

## Try it locally

Open the [playground](../demo/) to try the library, or clone the repository and start the local documentation server.

```sh
git clone https://github.com/yazan-alnugnugh/dom-effects.git
cd dom-effects
npm ci
npm run demo
```

Open the local URL printed by the server, then follow the Documentation link. Run `npm test` for the automated checks.

## Load the library

Copy the library’s `src` folder into your project and serve the page over HTTP. Add the automatic module once.

```html
<script type="module" src="./src/auto.js"></script>
```

The module mounts the runtime on the document. The example snippets on this site assume you already loaded it. When an app manages its own mount lifecycle, see [createEffects()](./api-create-effects.html).

For a bundled app, install a versioned release and import the automatic entry point. The same version is also available in the [GitHub release](https://github.com/yazan-alnugnugh/dom-effects/releases/tag/v0.2.0).

```sh
npm install @yazan.alnughnugh/dom-effects@0.2.0
```

```js
import '@yazan.alnughnugh/dom-effects/auto';
```

## Class shortcuts

Use a class for a preset animation on the same element that handles the event.

```html
<button type="button" class="click.pulse.350ms">Preview pulse</button>
```

The class names the event, effect, and duration. See [class shortcuts](./rule-class.html) and [all effects](./examples.html#effects).

## Event rules

Use `data-fx` when you want to pass arguments, select another element, or combine actions.

```html
<!-- Show the message before starting its fade animation. -->
<button type="button" data-fx="click: show, fade-in(280ms) -> #welcome">
  Show message
</button>
<p id="welcome" role="status" hidden>Welcome to DOM Effects.</p>
```

Start with [rule syntax](./rule-data-fx.html), then explore [events](./examples.html#events), [modifiers](./examples.html#modifiers), and [targets](./examples.html#targets).

### Events and conditions

Native events use their usual browser names. Add a modifier like [once](./modifier-once.html) or [debounce](./modifier-debounce.html) to control when a rule runs.

### Selecting other elements

A target after `->` can point to an ID, a [relative element](./target-next.html), or a [named reference](./target-ref.html).

## State and bindings

Seed a value with `data-fx-state`, change it with an action, and display it with `data-fx-bind`.

```html
<section data-fx-state='{"count":0}'>
  <button type="button" data-fx="click: increment(count)">Add one</button>
  <output data-fx-bind="text: count">0</output>
</section>
```

See [state and bindings](./examples.html#bindings) for forms, visibility, classes, and attributes.

### Repeat a component with independent state

Add [data-fx-scope](./rule-scope.html) to each copy of a menu, dialog, or form. Each instance can reuse names like `open` and `ref(panel)` independently.

### Submit a form

Use [submit-json](./action-submit-json.html) to send form values to a same-origin endpoint, disable the submit button while the request runs, and bind server errors.

## Effects and actions

Use actions to update the DOM, forms, or shared state. Use effects to animate changes. A [parallel stage](./rule-parallel.html) starts several behaviors together, while [sequential stages](./rule-sequence.html) wait for each stage to finish.

## Extend or mount a smaller tree

The [JavaScript API](./examples.html#runtime) shows how to manage a runtime, register extensions, and mount on isolated roots.

## Check markup

Use the [HTML checker](./tooling.html) for diagnostics you can use in your editor terminal or CI.

## Scope

The [reference](./reference.html) covers runtime behavior and troubleshooting. The [cookbook](./recipes.html) combines features into patterns such as tabs, dialogs, and dismissible notices.
