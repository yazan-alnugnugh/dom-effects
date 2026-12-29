# Animate an interaction

Choose an effect based on what should change. Then decide when it starts, how long it runs, and what the element should look like afterward.

## Choose an effect

| Goal | Try | What changes |
| --- | --- | --- |
| Reveal a panel | [`fade-in`](./effect-fade-in.html) with [`slide-up`](./effect-slide-up.html) | Opacity and vertical position. |
| Discreetly emphasize an existing control | [`pulse`](./effect-pulse.html) | The control grows slightly and settles back. |
| Acknowledge a changed value | [`highlight`](./effect-highlight.html) | The background briefly changes color. |
| Give a directional exit | [`slide-left-out`](./effect-slide-left-out.html) | The element moves left, then authored styles are restored. |
| Animate a property of your choice | [`animate()`](./action-animate.html) | Use two values for a CSS property that can be animated. |

The effect is only one part of the interaction. Communicate a change with the resulting text, visibility, or state so it stays understandable with reduced motion.

## Read the timing parameters

```fx
effect(duration, delay, easing, iterations)
spin(600ms, 100ms, linear, 2)
```

| Parameter | Meaning |
| --- | --- |
| `duration` | Time for one iteration. In the spin example each turn takes 600 ms. The preset supplies its default when you omit duration. |
| `delay` | Time before the effect starts. The default is zero. |
| `easing` | How the motion accelerates or slows down. Most presets use `ease-out`. Spin defaults to `linear`. |
| `iterations` | Number of repeats including the first play. The default is 1. The limit is 1000. |

Write `300ms`, `0.3s`, or bare `0.3` for the same duration. Keep the arguments in order. Quote an easing that contains commas, such as `'cubic-bezier(0.2,0.8,0.2,1)'`.

## Combine motion and visibility

```html
<!-- Commas start the entrance effects together; pipes wait for each stage. -->
<button type="button"
  fx="click: show, fade-in(250ms), slide-up(250ms)
    | wait(1s) | fade-out(200ms) | hide -> ref(message)">
  Show message
</button>
<!-- The target is hidden initially and removed from layout after the exit. -->
<p role="status" fx-ref="message" hidden>Changes saved.</p>
```

`show` clears the HTML hidden state. Fade and slide start together because they animate different properties. A pipe waits for completion. After the pause and exit fade, `hide` removes the message from the layout.

Two effects animating the same property on one element compete for the same channel. Use a pipe between them to control their order. Built-in fade effects retain their final opacity. Other built-in presets release their temporary styles after finishing.

## Handle repeated input and reduced motion

Starting the same rule again cancels its previous pending sequence, so an old hide step cannot interrupt a fresh reveal. Use [cancel](./action-cancel.html) when a separate control should stop an active animation.

The runtime respects reduced motion by default. It still performs actions such as `show`, `hide`, and state updates, and applies the final opacity of persistent fades. A rule with `wait` still waits for the specified time.
