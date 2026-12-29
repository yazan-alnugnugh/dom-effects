import { html, topic } from './examples.js';

function feature(name, summary, syntax, explanation, source, instructions) {
    return {
        ...topic('binding-data-' + name, name, summary, syntax, [html('Try it', source, instructions)]),
        explanation,
    };
}

export const dynamicPages = [
    feature('fx-each', 'Repeat one HTML template for every item stored in an array.',
        '<template fx-each="items" fx-key="id">',
        'Write one root element inside the template. Each rendered row gets its own scope with `item` for the record and `index` for its position. The binding `text: item.name` displays the record’s name. Replace the collection in state to update its rows. See [the dynamic lists guide](./dynamic-state.html).',
        `<ul fx-scope fx-state='{"items":[{"id":1,"name":"Lantern"},{"id":2,"name":"Mug"}]}'>
  <!-- Each record is rendered as its own list item. -->
  <template fx-each="items" fx-key="id">
    <li fx-bind="text: item.name"></li>
  </template>
</ul>`, 'The two list items come from the array declared on the list.'),
    feature('fx-key', 'Use a stable identifier to keep each row attached to the same item.',
        '<template fx-each="items" fx-key="id">',
        'The key is looked up on each record and must be a unique string or finite number. For a list of unique strings or finite numbers, use `fx-key="$item"` to use each value as its key. A row with the same key keeps its DOM node when the collection changes order. Fields and focus on that row are retained. An item that disappears and later returns gets a new row. [Try reordering the inventory](../demo/#inventory).',
        `<section fx-scope fx-state='{"rows":[{"id":"lantern","name":"Camp lantern"},{"id":"mug","name":"Steel mug"}]}'>
  <!-- The reloaded collection still contains the original IDs. -->
  <button type="button" fx="click: load-json(../demo/inventory-reordered.json,rows)">Reload rows</button>
  <template fx-each="rows" fx-key="id">
    <label><span fx-bind="text: item.name"></span> <input placeholder="Draft note"></label>
  </template>
</section>`, 'Type a note, then reload. The row with the same ID keeps the note after it moves.'),
    feature('fx-compute', 'Derive new state values when their dependencies change.',
        'fx-compute="count: count($state.rows); empty: eq($state.count,0)"',
        'Put the destination key before the colon. The expression can combine state references, literals, and the [supported operations](./dynamic-state.html#calculate-search-results-and-totals). An expression updates when a state key it reads changes. Use separate keys for source and derived values.',
        `<section fx-scope fx-state='{"count":0}'
  fx-compute="hasItems: gt($state.count,0); empty: not($state.hasItems)">
  <!-- Changing count also recomputes hasItems and empty. -->
  <button type="button" fx="click: increment(count)">Add one</button>
  <button type="button" fx="click: set-state(count,0)">Clear</button>
  <output fx-bind="text: count">0</output>
  <p fx-bind="visible: empty">Nothing to show yet.</p>
</section>`, 'The message is visible while the count is zero.'),
    feature('fx-url', 'Share a state value in a URL query parameter.',
        'fx-url="query: q"',
        'The left side is the state key. The right side is the URL parameter. The runtime reads it on mount and on Back or Forward. Changes add history entries by default. Use `q(replace)` to update the active history entry. Use string values; an empty string removes the parameter.',
        `<section fx-scope fx-state='{"query":""}' fx-url="query: q">
  <!-- State changes update q in the URL; Back restores the earlier value. -->
  <button type="button" fx="click: set-state(query,lantern)">Search lantern</button>
  <button type="button" fx="click: set-state(query,mug)">Search mug</button>
  <output fx-bind="text: query"></output>
</section>`, 'Choose both values, then use Back to restore the previous value.'),
    feature('fx-persist', 'Remember an explicitly chosen state value in the same browser.',
        'fx-persist="mode: demo.display-mode"',
        'The left side identifies the state key. The right side specifies the local storage key. After a user changes the state, the runtime stores the new JSON value. It restores the saved value on a later mount and uses the HTML default if nothing is stored.',
        `<section fx-scope fx-state='{"mode":"comfortable"}'
  fx-persist="mode: dom-effects-docs.density">
  <!-- Both controls write the same preference to local storage. -->
  <button type="button" fx="click: set-state(mode,compact)">Compact</button>
  <button type="button" fx="click: set-state(mode,comfortable)">Comfortable</button>
  <output fx-bind="text: mode"></output>
</section>`, 'Choose Compact, then reload the page to see the saved preference.'),
];
