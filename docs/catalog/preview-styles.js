// Keep the CSS that changes the result available alongside the copied HTML.
export const previewStyles = [
    {
        usedBy: /(?:toggle|add|remove)-class\(selected\)|class\(selected\)|class="[^"]*\bselected\b/,
        css: '/* Visual feedback for the selected class. */\n.selected { background: #d2ecdf; outline: 2px solid #6eaa90; }',
    },
    {
        usedBy: /set-attr\(data-status,active\)/,
        css: '/* Style the updated data attribute. */\n[data-status="active"] { background: #d2ecdf; }',
    },
    {
        usedBy: /class="preview-measure"/,
        css: '/* The wide class changes the observed dimensions. */\n.preview-measure { width: 8rem; max-width: 100%; }\n.preview-measure.wide { width: 16rem; }',
    },
    {
        usedBy: /class="preview-scroll"/,
        css: '/* Create a local scrolling area for the visibility example. */\n.preview-scroll { max-height: 10rem; overflow: auto; }\n.preview-spacer { min-height: 12rem; }',
    },
    {
        usedBy: /id="css-tile"/,
        css: '/* Define transition and animation completion events. */\n#css-tile { transition: transform .25s ease; }\n#css-tile.shifted { transform: translateX(2rem); }\n'
            + '.css-pulse { animation: docs-pulse .35s ease; }\n@keyframes docs-pulse { 50% { scale: 1.15; } }\n'
            + '@media (prefers-reduced-motion: reduce) {\n  #css-tile { transition-duration: .001s; }\n'
            + '  .css-pulse { animation-duration: .001s; }\n}',
    },
];
