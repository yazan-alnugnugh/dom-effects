import { motionExplanations } from './motion-explanations.js';
import { effects } from '../../src/effects.js';
import { control, html, topic } from './examples.js';

const descriptions = {
    'fade-in': 'Reveal the target by animating opacity from zero to its visible value.',
    'fade-out': 'Fade the target to zero opacity and retain that opacity.',
    flash: 'Briefly lower and restore opacity twice to draw attention.',
    bounce: 'Lift the target twice along the vertical axis with a smaller second bounce.',
    shake: 'Move the target from side to side.',
    'scale-in': 'Scale from slightly smaller than the resting size.',
    'scale-out': 'Scale slightly down from the resting size during the animation.',
    'zoom-in': 'Scale up from a smaller starting point for a stronger entrance.',
    'zoom-out': 'Scale down from the resting size for a stronger exit.',
    grow: 'Briefly preview a larger size.',
    shrink: 'Briefly preview a smaller size.',
    pulse: 'Expand the target slightly and return to its resting size.',
    pop: 'Scale up past the resting size and settle back.',
    'rotate-in': 'Rotate into the resting orientation.',
    'rotate-out': 'Rotate slightly away from the resting orientation.',
    spin: 'Make a full turn at a constant speed by default.',
    wobble: 'Oscillate through several angles and settle back.',
    'flip-x': 'Tilt in from the X axis.',
    'flip-y': 'Tilt in from the Y axis.',
    'blur-in': 'Reduce the blur until the target is clear.',
    'blur-out': 'Increase the blur for the duration of the effect.',
    highlight: 'Temporarily wash the background with a warm highlight.',
};

function describe(name) {
    if (descriptions[name]) return descriptions[name];
    const [, direction, phase] = name.split('-');
    return phase === 'out'
        ? 'Move the target ' + direction + ' away from its resting position during the exit.'
        : 'Slide the target ' + direction + ' into its resting position.';
}

function explain(name) {
    const authored = motionExplanations[name];
    if (authored) return authored;
    const [, direction, phase] = name.split('-');
    const from = { up: 'below', down: 'above', left: 'to the right of', right: 'to the left of' }[direction];
    if (phase === 'out') {
        return 'The target starts at rest and moves ' + direction + ' by 1.25 rem. Use this for an exit that moves in that direction. Add a later `hide` stage so the target stays out of the layout after the effect ends.';
    }
    return 'The target starts 1.25 rem ' + from + ' its resting position and travels ' + direction
        + ' until it arrives. Use this for an entrance with a clear direction. Pair it with `fade-in` using a comma for movement and opacity in the same stage.';
}

export const effectPages = [...effects.keys()].map(name => {
    const reset = name === 'fade-out' ? '\n' + control('Restore opacity', 'click: fade-in(0ms) -> #motion') : '';
    const notes = name.startsWith('fade-')
        ? ['Fade effects keep their final opacity. Use show or hide separately when layout and accessibility state should also change.']
        : ['This preset releases its temporary animation style after finishing.'];
    if (name === 'flash') notes.push('Use flashing effects sparingly and keep the normal reduced-motion behavior enabled.');
    if (/^slide-\w+$/.test(name)) notes.push('The explicit -in version uses the same entrance. Pair an -out effect with a later hide action to remove the target.');
    const page = topic('effect-' + name, name, describe(name), name + '([duration, delay, easing, iterations])', [
        html('Play the effect', control('Play ' + name, 'click: ' + name + '(650ms) -> #motion') + reset
            + '\n<div id="motion" class="motion-tile" aria-hidden="true">FX</div>',
        'Click the button and watch the tile. This example uses a duration of 650 milliseconds.'),
    ], notes);
    const timing = 'See [effect timing and composition](./motion.html) for duration, delay, easing, and iteration examples.';
    return { ...page, explanation: explain(name) + '\n\n' + timing };
});
