# Compose behavior in HTML

DOM Effects gives you events, state, conditions, expression results, and DOM actions. Combine them in a rule. Use the same primitives for a toggle, an editable list, or a workflow that reads a server response.

## Read short expressions

Use `@name` in an expression to read a state key. Nested fields work too, such as `@profile.name`. The longer `$state.profile.name` spelling is also supported.

- `!@duplicate` is true when the duplicate flag is falsy.
- `@draft && !@duplicate` is true when the draft has a value and the duplicate flag is falsy.
- `@confirmed || @approved` is true as soon as either value is truthy.
- `(@confirmed || @approved) && @ready` groups the approval condition before checking whether the state is ready.

The operators return booleans. `!` applies first, then `&&`, then `||`. Logical operators skip the remaining operands once the answer is known.

In the [list editor](./action-assign.html), `includes(@tags, @draft)` checks for a duplicate and `remove(@tags, $detail)` returns a new list without the selected label.

## Compute, save, and continue

| Action | Use it when |
| --- | --- |
| [`evaluate(expression)`](./action-evaluate.html) | A later stage needs a value without writing it to state. |
| [`assign(key,expression)`](./action-assign.html) | Other elements or later events need the value in the current scope. |
| [`when(expression)`](./action-when.html) | The remaining stages should run only if the expression is truthy. |

```html
<section fx-scope fx-state='{"quantity":3,"unitPrice":8,"limit":20}'>
  <!-- Calculate a subtotal, check it, then display it. -->
  <button type="button"
    fx="click: evaluate(multiply($state.quantity,$state.unitPrice))
      | when(gt($result,$state.limit))
      | text($result) -> #subtotal">
    Show subtotal above limit
  </button>
  <output id="subtotal" aria-live="polite"></output>
</section>
```

A pipe starts a new stage after the current one finishes. Comma-separated actions start together and read the same previous result. Put `when(...)` in its own stage when it needs to gate the actions that follow. A false condition stops that execution of the rule. Use `if(condition,yes,no)` to choose between two values inside an expression.

## Read the previous result

[`$result`](./argument-result.html) is the latest result in the current execution of a rule. Use `$result.data.name` for a nested field or `$result.0` for an array entry. Before the first result, it reads as undefined.

If a stage returns several values, the next stage receives an array in action order and then target order. A single array returned by one action stays an array. A stage with no defined return values keeps the previous result. `false`, `0`, and `null` count as results. Return a value from a [custom action](./integration.html) to pass it along, including an asynchronous return value.

| Request action | Result available to the next stage |
| --- | --- |
| `load-json(url,key)` | Parsed JSON data after a successful GET. |
| `load-json(url,key,statusKey)` | The status object after a successful GET. On failure the rule stops and the status key updates to `error`. |
| `submit-json(key)` | A status object with `status`, `data`, `error`, and `httpStatus` after success or error. |

For example, after `submit-json(save)`, use `when(eq($result.status,success)) | text($result.data.message)`. A binding on `save.status` can show loading or error feedback independently. See the [forms and requests guide](./forms.html).

## Build and edit your own collection

An editable list is a combination of ordinary HTML and expression operations. Choose the item data, its stable key, the markup for each row, and the behavior of its controls. [Try a live collection editor](./action-assign.html).

```html
<!-- The list owner handles the event and maps the array to update only the matching ID. -->
<section fx-scope
  fx-state='{"items":[{"id":"lamp","name":"Desk lamp","quantity":1}]}'
  fx="quantity:add: assign(items,map($state.items,
    if(eq($item.id,$detail),set-in($item,quantity,add($item.quantity,1)),$item)))">
  <ul>
    <!-- Stable keys preserve the row DOM when items are updated. -->
    <template fx-each="items" fx-key="id">
      <li>
        <span fx-bind="text: item.name"></span>
        <output fx-bind="text: item.quantity"></output>
        <!-- The row sends its ID. The list owner updates the collection. -->
        <button type="button" fx="click: emit(quantity:add,$state.item.id)">Add one</button>
      </li>
    </template>
  </ul>
</section>
```

The row owns its local `item` and `index` values. The containing section owns the array. `emit` sends a bubbling event, and the section reads its payload with `$detail`. The assignment stores a new array. Rows with the same keys keep their DOM identity. For an array of unique strings or finite numbers, use `fx-key="$item"` and bind to `item`. See [dynamic lists](./dynamic-state.html).

## Expression operations

Use expressions in `evaluate`, `assign`, `when`, and `fx-compute`. Quote strings with spaces or punctuation, or when you want a number-looking value kept as text. In action expressions you can also read `$value`, `$checked`, `$key`, `$detail`, and `$result`. In `fx-compute`, values come from state references, literals, and local iteration values.

| Operation | Example | Result |
| --- | --- | --- |
| `list(...values)` | `list(lamp,mug)` | An array containing the two strings. `list()` creates an empty array. |
| `record(key,value,...)` | `record(name,lamp,quantity,1)` | A record with `name` and `quantity`. |
| `get(value,path)` | `get($state.profile,'address.city')` | The city or `null` if the path is missing. |
| `set-in(value,path,replacement)` | `set-in($state.profile,'address.city',Istanbul)` | A new profile and address with the city updated. The parent path must exist. Array indices must refer to existing entries. |
| `includes(array,value)` | `includes(@tags, @draft)` | True if the array contains that value. |
| `remove(array,value)` | `remove(@tags, $detail)` | A new array with all matching entries removed. |
| `append(array,...values)` | `append($state.tags,design,css)` | A new array with both values appended. |
| `map(array,expression)` | `map($state.items,$item.name)` | A new array of names. |
| `where(array,condition)` | `where($state.items,gt($item.quantity,0))` | A new array with items whose quantities are positive. |
| `first(array,condition)` | `first($state.items,eq($item.id,lamp))` | The first matching item or `null`. |
| `if(condition,yes,no)` | `if(gt($state.quantity,0),Available,Empty)` | The selected string. Only the selected branch is evaluated. |
| `add(a,b)`, `subtract(a,b)` | `add(5,3)`, `subtract(5,3)` | `8` and `2`. |
| `multiply(a,b)`, `divide(a,b)` | `multiply(5,3)`, `divide(6,3)` | `15` and `2`. |

The `includes` and `remove` operations use the same comparison as `eq`. For matching record fields, use `first` or `where` with a predicate.

Within `map`, `where`, and `first`, `$item` reads the current entry and `$index` reads its zero-based position. When iterators are nested, the inner expression reads the inner entry. Continue to use `filter`, `count`, and `sum` for text search and totals, and `eq`, `gt`, `lt`, `not`, `and`, and `or` to combine tests. See [the computed state examples](./dynamic-state.html#calculate-search-results-and-totals).

For a live subtotal, combine a pure expression with a binding.

```html
<section fx-scope fx-state='{"rows":[{"price":8,"quantity":3},{"price":5,"quantity":1}]}'
  fx-compute="subtotal: sum(map($state.rows,multiply($item.price,$item.quantity)))">
  <!-- Updates when the rows in this scope change. -->
  <output aria-label="Subtotal" fx-bind="text: subtotal"></output>
</section>
```
