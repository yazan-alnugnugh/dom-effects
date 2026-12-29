# Choose a target

The source is the element that declares the rule. The target is the element that an action updates. The optional arrow connects the two.

```html
<!-- The arrow routes the click action to the named panel, not the button. -->
<button type="button" fx="click: toggle -> ref(panel)">Details</button>
<p fx-ref="panel" hidden>More information</p>
```

Here the button listens for the click. The paragraph receives the action because its reference name matches `ref(panel)`.

## Pick a target from the markup

| If the action needs | Use | How it resolves |
| --- | --- | --- |
| The element with the rule | [`self`](./target-self.html) | This is the default when you leave out the arrow. |
| The immediate wrapper | [`parent`](./target-parent.html) | One element up. |
| The element immediately before or after the source | [`previous`](./target-previous.html) or [`next`](./target-next.html) | One element sibling, ignoring text nodes. |
| The element where a browser event started | [`event`](./target-event.html) | Useful for a parent that listens for events from several children. |
| Matching descendants of the source | [`find(.item)`](./target-find.html) | Searches downward from the declaring element. |
| A named ancestor such as a dialog | [`closest(dialog)`](./target-closest.html) | Starts at the source and searches upward for the first match. |
| A named destination within a component | [`ref(panel)`](./target-ref.html) | Looks for the literal name in `fx-ref`. |
| All matches across the current scope | [`.card`](./target-selector.html) or [`all(".card, .row")`](./target-all.html) | Queries the current search area. Use quotes for a selector list inside `all()`. |

Choose `find()` when the source wraps the destination, `closest()` when the destination wraps the source, and `ref()` when the two can move independently within a component.

## Reuse a component safely

```html
<!-- Each scope owns its own named details target. -->
<section fx-scope>
  <button type="button" fx="click: toggle -> ref(details)">Order details</button>
  <p hidden fx-ref="details">Order information</p>
</section>

<section fx-scope>
  <!-- This button resolves the same ref name inside the second scope only. -->
  <button type="button" fx="click: toggle -> ref(details)">Delivery details</button>
  <p hidden fx-ref="details">Delivery information</p>
</section>
```

Each button finds the paragraph with the matching reference in its nearest scope. The name can be reused in another scope. A nested scope also keeps its targets separate from its parent.

Without `fx-scope`, the runtime looks for unscoped matches within the document or root it was mounted on. Use an ID that is unique across the page when you need to refer to a standard HTML ID.

## Predict what happens when the DOM changes

DOM Effects looks up the target at the start of each stage. If nothing matches, element actions have no element to update. State actions such as `set-state` and `increment` still run once for the rule. They use the source’s scope even if the target selector matches several elements.

Try [the two menus and dialogs](./rule-scope.html) to see scopes in action.
