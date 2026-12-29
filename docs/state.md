# State and bindings

State is a set of named values that DOM Effects keeps in memory. A binding reads one of those values and updates an element when the value changes. One state key can drive several elements at the same time.

## Initialize, change, and display a value

```html
<!-- Initialize count to the number 0. -->
<section fx-scope fx-state='{"count":0}'>
  <!-- This action adds one to count on every click. -->
  <button type="button" fx="click: increment(count)">Add one</button>
  <!-- Both elements display the current count. -->
  <output fx-bind="text: count">0</output>
  <p>Mirror <span fx-bind="text: count">0</span></p>
</section>
```

1. [`fx-state`](./binding-data-fx-state.html) supplies initial values. Its value is a JSON object. Each property name becomes a state key and can hold a number, string, boolean, object, array, or null.
2. An action changes the value. [`set-state(key,value)`](./action-set-state.html) assigns a value, [`toggle-state(key)`](./action-toggle-state.html) flips a boolean, and [`increment(key,step)`](./action-increment.html) adds to a number. A missing step defaults to 1. A negative step subtracts.
3. [`fx-bind`](./binding-data-fx-bind.html) updates each element when the current value changes. `text: count` writes the key `count` to that element’s text. The two outputs stay in sync.

A default is applied only when the key is missing. A later initializer for an existing key keeps the current value. State resets when you create a new runtime, such as after reloading the page.

## Read a binding

The left-hand side tells DOM Effects **what to change**. The right-hand side tells it **what to read**.

```fx
destination: key
destination(argument): key.property
destination: key.property(expected)
```

- `text: profile.name` reads the `name` property of the stored `profile` object.
- `visible: report.status(ready)` shows the element when `report.status` is exactly the string `ready`. Equality checks compare the stored type and value. For example, `count(0)` matches the number `0`.
- `class(active): open; attr(aria-expanded): open` writes a CSS class and an accessibility attribute from the same key. Separate bindings with semicolons.
- Without an equality check, boolean destinations such as `visible` use the value’s truthiness. `false`, `0`, an empty string, `null`, and a missing value are false. A nonempty string such as `"false"` is true.

## Choose a destination

| Binding | What it changes | Example use |
| --- | --- | --- |
| [`text`](./binding-text.html) | The element’s plain text. | `text: count` displays a counter in an output. |
| [`value`](./binding-value.html) | The value of an input, textarea, or select. | `value: name` fills a text field from state. |
| [`checked`](./binding-checked.html) | Whether a checkbox or radio is selected. | `checked: subscribed` reflects a saved preference. |
| [`disabled`](./binding-disabled.html) | Whether a form control is disabled. | `disabled: save.status(loading)` disables Save during a request. |
| [`visible`](./binding-visible.html) | Whether an element is hidden via the HTML hidden property. | `visible: open` shows a details panel when it is open. |
| [`class(name)`](./binding-class.html) | Whether a named CSS class is present. | `class(active): tab(details)` highlights the selected view. |
| [`attr(name)`](./binding-attr.html) | The value or presence of a supported HTML attribute. | `attr(aria-expanded): open` exposes panel state to assistive technology. |

## Send form edits back to state

A binding writes state to the DOM. Add an event rule to write edits back into state. Use `input` and `$value` for text fields, or `change` and `$checked` for a checkbox.

```html
<!-- Seed the component with a name. -->
<section fx-scope fx-state='{"name":"Maya"}'>
  <label>
    Display name
    <!-- Read state into the input and write typed values back via $value. -->
    <input value="Maya" fx-bind="value: name"
      fx="input: set-state(name,$value)">
  </label>
  <!-- Both controls observe the same state key. -->
  <output fx-bind="text: name">Maya</output>
</section>
```

Try [the value binding](./binding-value.html) to change the same field by typing or by selecting a preset.

## Keep repeated components independent

State is shared across the mounted document or root by default. Add [`fx-scope`](./rule-scope.html) to each component that needs its own state. Its bindings use the nearest scope. Two scoped menus can both use a key named `open`, and each menu will update independently.

## Read state inside an action

Use [`$state.key`](./argument-state.html) when an action needs the current value from state. For example, `text($state.profile.name)` reads the name at the moment the action runs. A binding such as `text: profile.name` keeps the destination updated as the state changes.
