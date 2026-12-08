# Changelog

## 0.2.0

- Added `data-fx-scope` for components that repeat their state keys and target names. Nested components have their own scope. Existing markup uses the mounted runtime’s shared state until a scope is added.
- Added `submit-json(key, [method])` for same-origin multipart forms. Bind loading, success, and server validation errors to the result key.
- Added the `dom-effects-check` CLI for HTML attributes and class shortcuts. It reports file, line, and column and supports JSON output.
- Added TypeScript declarations for the runtime and automatic entry points.
- Added automated Chromium, Firefox, and WebKit coverage for scopes, forms, animations, and reduced motion.

When upgrading, keep existing `data-fx-state` markup as shared state. Add `data-fx-scope` around each component you want to isolate, and use a local target such as `ref(panel)` where the same markup is repeated. Runtime calls can pass an element as their final argument to read or write that element’s scope.

## 0.1.0

Public playground and documentation for declarative events, state, bindings, and animations.
