import { createEffects, type EffectsAction, type EffectsRuntime } from '@yazan.alnughnugh/dom-effects';
import { effects } from '@yazan.alnughnugh/dom-effects/auto';

const setReady: EffectsAction = ({ element, args, signal, setState }) => {
    if (!signal.aborted) {
        setState('ready', args[0] === 'true');
        element.toggleAttribute('data-ready');
    }
};
const component = document.createElement('section');
const runtime: EffectsRuntime = createEffects(component, {
    actions: { 'set-ready': setReady },
    effects: {
        'quick-fade': () => ({ channel: 'opacity', keyframes: [{ opacity: 1 }, { opacity: 0.5 }] }),
    },
});
const ready: boolean | undefined = runtime.getState<boolean>('ready', component);
effects?.setState('ready', ready);
runtime.destroy();

// @ts-expect-error State keys are strings.
runtime.getState(1);
// @ts-expect-error Effect factories must provide a channel and keyframes.
runtime.registerEffect('invalid', () => ({}));
