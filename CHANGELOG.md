# Changelog

## 0.3.0

- Added short HTML attributes including `fx`, `fx-bind`, and `fx-scope`.
- Added keyed template rendering via `fx-each` and `fx-key`. Use `fx-key="$item"` for unique string or number values.
- Added computed state with `fx-compute` and reusable list, record, arithmetic, and condition expressions.
- Added `evaluate`, `assign`, and `when` actions. Read the previous stage's output with `$result`.
- Added `@key` references, `!`, `&&`, and `||` conditions, and `includes` and `remove` operations.
- Added optional status tracking and query parameters to `load-json`.
- Added URL synchronization and local preference storage with `fx-url` and `fx-persist`.
- Expanded the guides and playground with interactive examples for composition and dynamic lists.

### Upgrade from 0.2.0

Install `@yazan.alnughnugh/dom-effects@0.3.0` and keep your existing imports and HTML. The `data-fx` attributes remain supported. Adopt the short attributes gradually. When both spellings of one attribute are present on an element, the `data-fx` spelling takes precedence. Use the [composition guide](https://yazan-alnugnugh.github.io/dom-effects/docs/composition.html) to add the new expressions where needed.

## 0.2.0

- Added `data-fx-scope` for components that repeat their state keys and target names. Nested components have their own scope. Existing markup uses the mounted runtime’s shared state until a scope is added.
- Added `submit-json(key, [method])` for same-origin multipart forms. Bind loading, success, and server validation errors to the result key.
- Added the `dom-effects-check` CLI for HTML attributes and class shortcuts. It reports file, line, and column and supports JSON output.
- Added TypeScript declarations for the runtime and automatic entry points.
- Added automated Chromium, Firefox, and WebKit coverage for scopes, forms, animations, and reduced motion.

When upgrading, keep existing `data-fx-state` markup as shared state. Add `data-fx-scope` around each component you want to isolate, and use a local target such as `ref(panel)` where the same markup is repeated. Runtime calls can pass an element as their final argument to read or write that element’s scope.

## 0.1.0

Public playground and documentation for declarative events, state, bindings, and animations.
