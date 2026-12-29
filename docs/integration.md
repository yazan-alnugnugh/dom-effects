# Integrate DOM Effects in an app

Choose a mount that matches the lifecycle of your page. DOM Effects works from HTML rules, and the runtime API is available when the application owns mounting or provides custom behavior.

For a server-rendered Laravel application, see the [Blade + Vite integration guide](./laravel.md).

## Choose a mount style

| Situation | Entry point | Lifecycle |
| --- | --- | --- |
| One static page or a page-wide enhancement | `@yazan.alnughnugh/dom-effects/auto` | Mounts on the document after it is available. |
| A widget managed by an application | `createEffects(widget)` | Mount after the widget’s DOM exists and destroy during teardown. |
| A web component with a shadow root | `createEffects(shadowRoot)` | Mount directly on the shadow root. |

Use one runtime for each element tree you manage. Within a runtime, [`fx-scope`](./rule-scope.html) gives repeated components their own state without creating more runtimes.

## Follow the host application’s lifecycle

```js
import { createEffects } from '@yazan.alnughnugh/dom-effects';

// Mount on the component root rather than the whole application.
const widget = document.querySelector('#widget');
const runtime = createEffects(widget, {
  state: { open: false },
  // Include the element and rule when reporting errors to the host.
  onError({ error, element, rule }) {
    console.warn(error.message, { element, rule });
  },
});

// Set or get the scope that owns a particular element.
const button = widget.querySelector('button');
runtime.setState('open', true, button);

// Register this call with the host application’s teardown hook.
runtime.destroy();
```

Pass the element as the last argument to `getState` or `setState` to work with its nearest scope. With no element argument, these methods read and write the runtime’s shared state.

The default observer attaches rules on dynamic markup. Choose `observe: false` when your application wants to rescan deliberately, then call [refresh](./api-refresh.html) after it renders. [Destroy](./api-destroy.html) clears listeners, observers, and pending work when the widget is removed.

## Extend the vocabulary

Use a **custom action** to call application logic from HTML. A callback might focus a widget, update state, or call a public app API. Return a promise when a later stage should wait. Use the callback’s abort signal when a previous run can be replaced.

Use a **custom effect** to package animation keyframes for reuse. An effect has a CSS property channel and a list of keyframes. Register it during initialization if you want markup rules and class shortcuts to discover it in the first scan.

See [custom actions](./api-register-action.html), [custom effects](./api-register-effect.html), and [the runtime API catalog](./examples.html#runtime) for their individual options and examples.
