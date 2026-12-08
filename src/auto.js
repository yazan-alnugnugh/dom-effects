import { createEffects } from './index.js';

export let effects;

function start() {
    if (!effects) effects = createEffects(document);
}

if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
}
