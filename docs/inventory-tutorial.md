# Build an inventory from scratch

Start with an empty page and turn a JSON file into an inventory you can search. The final page remembers its display mode and lets people share a filtered view through the URL. [Try the finished Playground example](../demo/#inventory).

## 1. Set up the page and data

Create an `inventory` directory. Copy `src` from the current DOM Effects source into it. Add `index.html` and `inventory.json` next to that directory.

```text
inventory/
├── index.html
├── inventory.json
└── src/
    └── auto.js
```

Keep the whole `src` directory. The automatic module imports the runtime files beside it.

Save this array as `inventory.json`. Use an identifier that stays with each item, and store prices as numbers so they can be added.

```json
[
  { "id": "lantern", "name": "Camp lantern", "price": 24 },
  { "id": "notebook", "name": "Field notebook", "price": 12 },
  { "id": "mug", "name": "Steel mug", "price": 18 }
]
```

Start `index.html` with this markup.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Inventory</title>
  <script type="module" src="./src/auto.js"></script>
</head>
<body>
  <!-- Create an inventory scope, then load the array and request state on initialization. -->
  <main id="inventory" fx-scope
    fx-state='{"items":[],"request":{"status":"idle"}}'
    fx="init: load-json(./inventory.json,items,request)">
    <h1>Inventory</h1>
    <!-- Keep request feedback hidden until its state becomes active. -->
    <p role="status" hidden fx-bind="visible: request.status(loading)">Loading inventory…</p>
    <p role="alert" hidden fx-bind="visible: request.status(error); text: request.error"></p>
  </main>
</body>
</html>
```

Serve the directory over HTTP. If Python is available, run this command from the inventory directory and open `http://localhost:8000/`.

```sh
# Serve files over HTTP so the browser can fetch inventory.json.
python -m http.server 8000
```

`fx-scope` gives the inventory its own state. The `init` rule fetches the JSON. The second argument to `load-json` stores the array in `items`. The third stores the request status in `request`. Open the browser’s **Network** tab and reload. You should see a successful `inventory.json` request.

## 2. Render a row for each item

Add the list below the error message, inside `main`.

```html
<ul class="inventory-list" aria-label="Inventory items">
  <!-- The stable item ID lets the runtime preserve the row after reordering. -->
  <template fx-each="items" fx-key="id">
    <li>
      <strong fx-bind="text: item.name"></strong>
      <span> · $<span fx-bind="text: item.price"></span></span>
      <!-- This uncontrolled input illustrates why row identity matters. -->
      <label>Note <input type="text"></label>
    </li>
  </template>
</ul>
```

`fx-each="items"` repeats the single `li` root for the array. Each row gets `item` with its own record. `fx-key="id"` ties that DOM row to the record’s ID, so a note typed into the existing row stays there when the collection is reordered and that ID remains present.

**Check your work.** You should see three rows, starting with Camp lantern at $24.

## 3. Add search, a count, and a total

In the opening `main` tag, replace the `fx-state` value with the object below and add `fx-compute`. Keep the scope and existing loading rule.

```html
<!-- Derive results and totals from the loaded collection and current query. No match requires a completed load. -->
<main id="inventory" fx-scope
  fx-state='{"items":[],"query":"","request":{"status":"idle"}}'
  fx-compute="results: filter($state.items,$state.query,name);
    count: count($state.results);
    total: sum($state.results,price);
    empty: and(eq($state.request.status,success),eq($state.count,0))"
  fx="init: load-json(./inventory.json,items,request)">
```

After the heading, add these controls and messages. In your list, change `fx-each="items"` to `fx-each="results"`.

```html
<label>
  Search items
  <!-- Update the search only after a short pause in input. -->
  <input type="search" fx-bind="value: query"
    fx="input.debounce(250ms): set-state(query,$value)">
</label>

<!-- Report calculated values to the reader and assistive technology. -->
<p aria-live="polite">
  <strong fx-bind="text: count">0</strong> results ·
  Total $<strong fx-bind="text: total">0</strong>
</p>

<!-- The empty state is true only after a successful load with zero results. -->
<p role="status" hidden fx-bind="visible: empty">No matching items.</p>
```

The input updates `query` after the user pauses. `filter` produces `results` from the item names. `count` and `sum` recalculate from that same array. The empty message requires a successful load and zero results, so it stays hidden while the request is pending.

**Check your work.** Search for `mug`. You should see one row and a total of $18. Clear the input to see three rows and a total of $54.

## 4. Put the search in the URL

Add `fx-url="query: q"` to the opening `main` tag. It maps state key `query` to the URL parameter `q`. The input’s `value: query` binding keeps its value in sync when the URL restores the state.

**Check your work.** Search for `mug`, pause, and search for `lantern`. Use Back to restore `mug`. Open `http://localhost:8000/?q=mug` directly to start with the filter applied.

## 5. Remember the display mode

Add `"view":"comfortable"` to `fx-state`. Add these attributes to the opening `main` tag.

```html
fx-persist="view: inventory-tutorial.display-mode"
fx-bind="class(compact): view(compact)"
```

Add the controls under the search field and put the styles in a `style` element in the page’s head.

```html
<!-- The two buttons update one mode and announce their selected value. -->
<div role="group" aria-label="Display mode">
  <button type="button" fx="click: set-state(view,comfortable)"
    fx-bind="attr(aria-pressed): view(comfortable)">Comfortable</button>
  <button type="button" fx="click: set-state(view,compact)"
    fx-bind="attr(aria-pressed): view(compact)">Compact</button>
</div>
```

```css
/* Use comfortable spacing by default, with a compact class override. */
.inventory-list li { padding-block: .75rem; }
.compact .inventory-list li { padding-block: .2rem; }
/* Style the active mode without duplicating selection state. */
[aria-pressed="true"] { font-weight: bold; }
```

The binding adds the `compact` class when that mode is selected. `fx-persist` writes the choice to local storage and restores it on the next load.

**Check your work.** Choose Compact and refresh. The button should stay pressed and the rows should stay compact.

## Complete page

Save this as `index.html` beside the JSON file. The complete page adds a Reload inventory button so you can compare a fresh response with the current list.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Inventory</title>
  <!-- Mount the declarative runtime before interacting with the inventory. -->
  <script type="module" src="./src/auto.js"></script>
  <style>
    body { font: 1rem/1.6 system-ui, sans-serif; margin: 1rem; }
    <!-- Honor the hidden attribute even when a stylesheet changes display. -->
    [hidden] { display: none !important; }
    main { max-width: 44rem; margin-inline: auto; }
    .inventory-list li { padding-block: .75rem; }
    .compact .inventory-list li { padding-block: .2rem; }
    [aria-pressed="true"] { font-weight: bold; }
  </style>
</head>
<body>
  <!-- Initialize local state, computed values, URL search, and a saved view preference. -->
  <main id="inventory" fx-scope
    fx-state='{"items":[],"query":"","view":"comfortable","request":{"status":"idle"}}'
    fx-compute="results: filter($state.items,$state.query,name);
      count: count($state.results);
      total: sum($state.results,price);
      empty: and(eq($state.request.status,success),eq($state.count,0))"
    fx-url="query: q"
    fx-persist="view: inventory-tutorial.display-mode"
    fx-bind="class(compact): view(compact)"
    fx="init: load-json(./inventory.json,items,request)">
    <h1>Inventory</h1>
    <!-- Debounce search input to avoid updating on every keystroke. -->
    <label>
      Search items
      <input type="search" fx-bind="value: query"
        fx="input.debounce(250ms): set-state(query,$value)">
    </label>

    <!-- Toggle display density while keeping accessible pressed states synchronized. -->
    <div role="group" aria-label="Display mode">
      <button type="button" fx="click: set-state(view,comfortable)"
        fx-bind="attr(aria-pressed): view(comfortable)">Comfortable</button>
      <button type="button" fx="click: set-state(view,compact)"
        fx-bind="attr(aria-pressed): view(compact)">Compact</button>
    </div>

    <!-- Show derived totals and allow reloading the JSON data. -->
    <p aria-live="polite">
      <strong fx-bind="text: count">0</strong> results ·
      Total $<strong fx-bind="text: total">0</strong>
    </p>
    <button type="button" fx="click: load-json(./inventory.json,items,request)"
      fx-bind="disabled: request.status(loading)">Reload inventory</button>

    <!-- Use request and empty states to distinguish loading, failure, and no matching results. -->
    <p role="status" hidden fx-bind="visible: request.status(loading)">Loading inventory…</p>
    <p role="alert" hidden fx-bind="visible: request.status(error); text: request.error"></p>
    <p role="status" hidden fx-bind="visible: empty">No matching items.</p>

    <!-- Key rows by ID so input state survives reordering while IDs remain present. -->
    <ul class="inventory-list" aria-label="Inventory items">
      <template fx-each="results" fx-key="id">
        <li>
          <strong fx-bind="text: item.name"></strong>
          <span> · $<span fx-bind="text: item.price"></span></span>
          <label>Note <input type="text"></label>
        </li>
      </template>
    </ul>
  </main>
</body>
</html>
```

To check the keys, enter a note, reorder the objects in `inventory.json` while leaving their IDs unchanged, and use Reload inventory. The note should follow its item. If something differs from the checkpoints, follow the [troubleshooting guide](./troubleshooting.html).
