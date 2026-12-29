# Troubleshoot an interaction

Start with the symptom you can see. Check the browser event or request first, then the state it writes, and finally the binding or target that uses that state.

## A rule does nothing

1. In **Network**, reload the page and look for the automatic module and its imported files. They should return successful responses with JavaScript content types. Serve the page over HTTP during development.
2. In **Elements**, select the control and confirm the rule is in the rendered markup, inside the mounted document or component.
3. In **Console**, activate the control and look for a `[DOM Effects]` warning. The warning includes the failing rule and its source element.
4. For projects using the current checkout, run the [HTML checker](./tooling.html) from the DOM Effects directory. Supply the path to your rendered HTML.

```sh
# Run the checker against the HTML file containing the rule.
node cli/check.js path/to/index.html
```

Try this small rule in the same component. If it changes the button to Ready, the runtime and click event are working. Compare the original rule’s modifiers, action name, and target with this one.

```html
<!-- This self-targeted test distinguishes missing runtime initialization from a target lookup problem. -->
<button type="button" fx="click: text(Ready)">Check the runtime</button>
```

A form’s `submit` rule runs after browser validation. Fill required fields first. A shortcut such as `.key(Escape)` also needs the expected key on the matching element.

## A list stays empty

Follow the data in order.

| Check | Expected | Fix |
| --- | --- | --- |
| Network response | The request succeeds and returns JSON with the expected shape. | Open **Response** in DevTools. If the API returns `{"items":[...]}`, read a nested path such as `fx-each="response.items"` after storing it in `response`. |
| State and scope | The trigger that writes the array and the template that reads it share a scope. | Inspect their nearest `fx-scope`. Put shared inputs, computed values, and the template in that same scope. |
| List source | The property named in `fx-each` resolves to an array. | Compare `fx-each="results"` with the computed destination `results`. Check the query when results really are empty. |
| Template | It has one root element and a valid key path. | Wrap the row contents in one `li`, `article`, or `tr`. |
| Keys | Each ID is a unique nonempty string or finite number. | Inspect the records for duplicate or missing IDs, and use that field in `fx-key`. |

For example, given this response:

```json
{"items":[{"id":"mug","name":"Steel mug"}]}
```

If `load-json(./inventory.json,response,request)` stores the response in `response`, use this template:

```html
<!-- Use a path that matches the shape of the JSON object, not the object itself. -->
<template fx-each="response.items" fx-key="id">
  <p fx-bind="text: item.name"></p>
</template>
```

If a duplicate key appears after a working load, the runtime reports the duplicate and keeps the last valid rows. Keep IDs attached to records when sorting. An item that leaves the array and later returns gets a new DOM row, so store its draft input in state if it should outlive that removal.

## A binding stays blank or shows the wrong branch

First verify the key that the binding reads. A temporary output lets you see the value in the component without adding JavaScript.

```html
<!-- Inspect request status and state separately to identify where an update stops. -->
<output fx-bind="text: request.status"></output>
<output fx-bind="text: count"></output>
```

Place the output in the same scope as the value. Outside a repeated row, the row’s `item` key is unavailable. Inside the row, `item.name` reads the current record.

Compare the **value and its type**. For example, `visible: open(true)` matches the boolean `true`. A JSON default of `"true"` is a string. A field with `value: query` displays changes from state. Add an `input: set-state(query,$value)` rule to record user edits.

For a computed value, check the names on the right of `fx-compute`. If the console reports a circular dependency, use separate source and result keys. For example, derive `results` from `items` and derive `count` from `results`.

## A request fails or shows the wrong error

In **Network**, open the request and check its **URL**, **Status**, and **Response**. Relative URLs resolve from the document’s base URL. Use an endpoint on the same origin that returns JSON directly.

| Result | What to check |
| --- | --- |
| `404` | Check the path, filename casing, and deployed directory. Open the URL directly to verify the resource. |
| `422` | Check the returned validation object. Read `save.data.errors.name.0` for an array of messages, or `save.data.errors.name` for a string. |
| `500` or `503` | Check the server’s error details and logs. A tracked request exposes the HTTP code as `request.httpStatus`. |
| Error with no HTTP status | Check connectivity and the Console or Network tab for browser-level failures. A redirect can also fail by design. |
| Successful HTTP status with an error message | Check that the endpoint responds with valid JSON and a JSON content type. A 204 or 205 response can have an empty body. |

For `load-json`, supply a separate status key if the page should display loading and error messages. For `submit-json`, place the rule on the form with `submit.prevent`. The server receives multipart form fields, so verify that the input has a `name` and that the endpoint can read that body. [See forms and requests](./forms.html).

## The wrong element moves or opens

Identify the trigger and then read the target after `->`. With no arrow, the trigger receives the action. `find(.panel)` searches inside that trigger, so use `ref(panel)` for a separate sibling in the same scope. The target needs a matching `fx-ref="panel"` attribute.

If another copy of the component also changes, inspect whether both copies share one scope. Wrap each copy in its own `fx-scope`. See the [targeting guide](./targets.html) for the scope and target choices side by side.

## Back or reload loses the filter or display mode

For a filter, check the address bar after changing the input. With `fx-url="query: q"`, the URL should contain `?q=...` after the typing debounce. Keep `fx-bind="value: query"` on the input so a restored state updates the displayed text.

Use the default history mode when Back should step through filter changes. A mapping with `q(replace)` updates the existing entry. Opening a URL with no matching parameter uses the markup default.

For a preference, open **Application** or **Storage** in DevTools. Inspect local storage for the current origin and look for the key from `fx-persist`. A value saved on a different host or port belongs to a different origin. When storage is unavailable, check the console and verify that the UI still has its default state.

## An animation is invisible or ends too soon

Check the target’s `hidden` property and its computed `display` and `opacity`. Start a hidden panel with `show, fade-in(250ms)`. End a fade with `| hide` if it should leave the layout.

If a second effect interrupts the first, check which CSS property each one changes. Two effects on the same property compete. Put them in separate stages if they should run in order. Check the system’s reduced-motion setting when state changes happen without visible motion. [See the motion guide](./motion.html).
