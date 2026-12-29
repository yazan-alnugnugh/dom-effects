# Build a dynamic list

Render a list from state, derive a filtered view, and keep the view’s settings when users navigate. [Try the inventory playground](../demo/#inventory) to see all four pieces working together, or follow the [inventory tutorial](./inventory-tutorial.html) to build it from scratch.

## Repeat one template per item

```html
<!-- Seed the collection to render. -->
<ul fx-state='{"items":[{"id":"lamp","name":"Lantern"},{"id":"mug","name":"Mug"}]}'>
  <!-- Use stable IDs to retain a row when the collection is reordered. -->
  <template fx-each="items" fx-key="id">
    <li>
      <!-- Each row can read its own item without sharing that value with other rows. -->
      <strong fx-bind="text: item.name"></strong>
      <label>Note <input></label>
    </li>
  </template>
</ul>
```

- [`fx-each="items"`](./binding-data-fx-each.html) reads the array from state. A nested path such as `response.items` works too.
- [`fx-key="id"`](./binding-data-fx-key.html) reads a unique string or number from each item. Use a stable ID from the data so the same element is reused when the list reorders.
- Each item receives its own scope. `item` contains the current record and `index` contains its zero-based position. Rules inside the row can read `$state.item.name` and bindings can read `item.name`.

Write exactly one root element in the template. The root can be a list item, an article, or a table row in the appropriate container. Reuse references such as `fx-ref="note"` within each row and keep HTML IDs unique across the page.

Replace the array in state when the collection changes. The runtime creates new keys, updates existing rows, and removes missing ones. A key that remains in the array keeps its DOM node, including unbound input values and focus. A removed item that returns later creates a new row. Put input drafts in state when they should survive removal. Duplicate or missing keys report an error and leave the last valid list in place.

For an array of unique strings or finite numbers, use `fx-key="$item"` and bind to `item` directly. To add, filter out, or edit entries from an event, use [collection expressions](./composition.html#build-and-edit-your-own-collection).

## Calculate search results and totals

```html
<!-- Compute the filtered list, count, total, and empty state from source keys. -->
<section fx-scope
  fx-state='{"items":[{"id":1,"name":"Mug","price":12}],"query":""}'
  fx-compute="results: filter($state.items,$state.query,name);
    count: count($state.results); total: sum($state.results,price);
    empty: eq($state.count,0)">
  <!-- Typing changes the query and recalculates dependent values. -->
  <label>Search <input fx="input: set-state(query,$value)"></label>
  <p><output fx-bind="text: count"></output> results</p>
  <p>Total $<output fx-bind="text: total"></output></p>
  <p hidden fx-bind="visible: empty">No matching items</p>
  <!-- Render filtered results, not the original array. -->
  <template fx-each="results" fx-key="id">
    <p fx-bind="text: item.name"></p>
  </template>
</section>
```

A [computed declaration](./binding-data-fx-compute.html) has a destination key, a colon, and an expression. Separate declarations with semicolons. Use `$state.key` to read a dependency. An expression runs automatically when any key it reads changes. Computed keys can feed other computed keys, but a key cannot depend on itself or be declared twice within the same scope.

| Operation | What it does |
| --- | --- |
| `filter(array, query, [property])` | Returns items whose text contains the query, ignoring case. Use a property path for objects. |
| `count(array)` | Returns the number of entries. |
| `sum(array, [property])` | Adds finite numeric values. Use a property path for objects. |
| `eq(left, right)` | Compares the type and value. |
| `gt(left, right)`, `lt(left, right)` | Compares two numbers. |
| `not(value)` | Reverses truthiness. |
| `and(a,b,...)`, `or(a,b,...)` | Checks whether all or any arguments are truthy. |

Operations can be nested, for example `and(eq($state.request.status,success),eq($state.count,0))`. Use the supported operations and state references in expressions. Use `if(condition,yes,no)` to choose a computed value. For two alternate elements, bind their visibility to the condition and its inverse. [See more expression examples](./composition.html#expression-operations).

## Read requests with the same status shape

```html
<!-- Pass the current query as q in the GET request and track its status. -->
<button type="button" fx="click: load-json(/api/items,items,request,q,$state.query)">
  Search the server
</button>
<!-- Show loading and error feedback independently of the result data. -->
<p role="status" hidden fx-bind="visible: request.status(loading)">Searching…</p>
<p role="alert" fx-bind="text: request.error"></p>
```

The optional third argument makes the GET use the same shape as `submit-json`: `status`, `data`, `error`, and `httpStatus`. The second argument still stores the successful response body. Use separate keys for data and status. The optional name/value pairs are encoded into the request URL. Without a status key, existing two-argument rules keep their original behavior.

A tracked GET leaves the last successful list in place and skips later stages when a request fails. A newer run of the same rule aborts its previous request. See the [requests guide](./forms.html) for server responses and form examples.

## Share a filter in the URL

```html
<!-- Map the state key query to the URL parameter q. -->
<section fx-scope fx-state='{"query":""}' fx-url="query: q">
  <label>Search
    <!-- Debounce typing before writing state and updating the URL. -->
    <input type="search" fx-bind="value: query"
      fx="input.debounce(300ms): set-state(query,$value)">
  </label>
</section>
```

[`query: q`](./binding-data-fx-url.html) maps the state key `query` to the query parameter `q`. Opening `?q=mug` restores that filter. Each state change adds a history entry by default, so Back and Forward restore previous values. Use `query: q(replace)` to update the current entry instead. An empty string removes the parameter. URL-bound values are strings.

## Keep a display preference

```html
<!-- Restore the named view preference from local storage when available. -->
<section fx-scope fx-state='{"view":"comfortable"}'
  fx-persist="view: inventory.view">
  <!-- Update the preference; the ARIA binding reflects the selected mode. -->
  <button type="button" fx="click: set-state(view,compact)"
    fx-bind="attr(aria-pressed): view(compact)">Compact</button>
</section>
```

[`view: inventory.view`](./binding-data-fx-persist.html) saves the state value as JSON in the browser’s local storage. When the page reloads, a stored value takes precedence over the markup default. Give every URL parameter and storage key a single owner in the mounted runtime. Use distinct storage names for independent widgets.
