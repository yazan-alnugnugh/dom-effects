# Write event rules

An event rule connects something that happens in the browser to something the page should do. Write the rule on the element that listens for the event.

## Read one rule from left to right

```html
<!-- The once modifier consumes the rule after its first accepted click. -->
<button type="button" fx="click.once: text(Saved) -> ref(status)">
  Save
</button>
<!-- The ref name is the destination for the text action. -->
<output fx-ref="status">Waiting</output>
```

1. `click` is the trigger. A native button fires it for pointer and keyboard activation.
2. `.once` is the modifier. The rule can start once after its filters pass.
3. `text(Saved)` is the action. The argument is the text to display.
4. `-> ref(status)` selects the target. With no arrow, the button itself would receive the action.

Use a [class shortcut](./rule-class.html) for a single animation on the source. Use [fx](./rule-data-fx.html) when you need targets, event filters, or more than one action.

## Choose the event

| When you want to react | Choose | Example |
| --- | --- | --- |
| A user activates a button | `click` | [Pointer and mouse](./event-pointer.html) |
| A field is edited as the user types | `input` | [Forms and editing](./event-forms.html) |
| A checkbox or select commits a change | `change` | [Read a checkbox value](./argument-checked.html) |
| A user attempts to send a valid form | `submit` on the form | [Forms and requests](./forms.html) |
| A user presses a specific key | `keydown.key(Escape)` | [Keyboard and focus](./event-keyboard.html) |
| The pointer or keyboard focus enters a control | `hover` | [Hover or focus](./event-hover.html) |
| A panel changes size | `resize-element` | [Measure an element](./event-resize-element.html) |
| The browser window changes size | `window.resize` | [Window and document](./event-window-document.html) |
| A component wants to send a message | A custom event such as `cart:added` | [Emit and receive an event](./action-emit.html) |

## Use commas, pipes, and semicolons

```html
<!-- The click starts one sequence. Escape has its own rule. -->
<button type="button"
  fx="click: show, fade-in(200ms) | wait(1s) | fade-out(200ms) | hide -> ref(notice);
    keydown.key(Escape): hide -> ref(notice)">
  Show message
</button>
<p role="status" fx-ref="notice" hidden>Changes saved.</p>
```

A comma starts actions in the same stage. The pipe waits for the stage to finish before moving on. The semicolon starts a new rule declaration with its own event and lifecycle.

Click twice quickly in the [sequence example](./rule-sequence.html). The newest click restarts the sequence and cancels the previous run’s pending stages. The Escape rule above hides the notice independently. Use a shared state flow if several independent triggers must coordinate more than visibility.

## Select the right modifier

| Goal | Modifier | What happens |
| --- | --- | --- |
| Wait for typing to stop | [`.debounce(300ms)`](./modifier-debounce.html) | The timer starts over with each matching event. |
| Update while scrolling at a steady rate | [`.throttle(300ms)`](./modifier-throttle.html) | The first eligible event runs, then starts are limited to one per interval. |
| Open a disclosure only once | [`.once`](./modifier-once.html) | The first event that passes the filters uses the rule’s only run for this attachment. |
| Close a menu when the click is elsewhere | [`.outside`](./modifier-outside.html) | The rule runs when the event path excludes the declaring region. |
| React to clicks directly on a backdrop | [`.self`](./modifier-self.html) | The event must start on the backdrop itself. |
| Handle submission with a rule | [`.prevent`](./modifier-prevent.html) | The browser’s default form submission is cancelled. |
| Keep a nested action from reaching a parent handler | [`.stop`](./modifier-stop.html) | The event stops travelling through the DOM. |

To see the timing difference, type several letters quickly in the debounce preview. The result updates when you pause. Then move your pointer continuously in the throttle preview. The counter updates during the movement at intervals.

## Combine conditions

Modifiers are evaluated together. For example, `keydown.key(Escape).state(open,true): toggle-state(open)` runs when Escape is pressed and the component’s `open` key is the boolean `true`. If you add `.prevent` or `.stop`, the event is cancelled or stopped when it arrives, before any debounce delay.

Use [the event catalog](./examples.html#events) to look up triggers, and [the modifier catalog](./examples.html#modifiers) to inspect each modifier’s syntax and example.
