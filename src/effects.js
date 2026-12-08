import { parseTime } from './parser.js';

export const interrupted = Symbol('interrupted effect');

const frames = (property, values) => values.map(value => ({ [property]: value }));
const animation = (channel, values, options = {}) => () => ({
    channel, keyframes: frames(channel, values), ...options,
});

const travel = {
    up: ['0 1.25rem', '0 -1.25rem'],
    down: ['0 -1.25rem', '0 1.25rem'],
    left: ['1.25rem 0', '-1.25rem 0'],
    right: ['-1.25rem 0', '1.25rem 0'],
};

export const effects = new Map([
    ['fade-in', ({ prime }) => ({
        channel: 'opacity', keyframes: frames('opacity', [0, prime?.computed ?? 1]), persist: true,
    })],
    ['fade-out', ({ computed }) => ({
        channel: 'opacity', keyframes: frames('opacity', [computed.opacity, 0]), persist: true,
    })],
    ['scale-in', animation('scale', [0.86, 1])],
    ['scale-out', animation('scale', [1, 0.86])],
    ['zoom-in', animation('scale', [0.76, 1])],
    ['zoom-out', animation('scale', [1, 0.76])],
    ['rotate-in', animation('rotate', ['-20deg', '0deg'])],
    ['rotate-out', animation('rotate', ['0deg', '20deg'])],
    ['spin', animation('rotate', ['0deg', '360deg'], { easing: 'linear', duration: 550 })],
    ['wobble', animation('rotate', ['0deg', '-8deg', '6deg', '-3deg', '0deg'])],
    ['flip-x', animation('rotate', ['x 85deg', 'x 0deg'], { duration: 450 })],
    ['flip-y', animation('rotate', ['y 85deg', 'y 0deg'], { duration: 450 })],
    ['blur-in', animation('filter', ['blur(10px)', 'blur(0px)'], { additive: false })],
    ['blur-out', animation('filter', ['blur(0px)', 'blur(10px)'], { additive: false })],
    ['pulse', animation('scale', [1, 1.08, 1])],
    ['pop', animation('scale', [0.9, 1.04, 1])],
    ['bounce', animation('translate', ['0 0', '0 -12px', '0 0', '0 -5px', '0 0'], { duration: 480 })],
    ['shake', animation('translate', ['0 0', '-7px 0', '7px 0', '-4px 0', '4px 0', '0 0'], { duration: 420 })],
    ['flash', animation('opacity', [1, 0.35, 1, 0.35, 1], { additive: false, duration: 650 })],
    ['highlight', animation('backgroundColor', ['#fef3a7', '#ffff0000'], { additive: false, duration: 650 })],
    ['grow', animation('scale', [1, 1.12])],
    ['shrink', animation('scale', [1, 0.9])],
    ...Object.entries(travel).flatMap(([direction, [entry, departure]]) => [
        ['slide-' + direction, animation('translate', [entry, '0 0'])],
        ['slide-' + direction + '-in', animation('translate', [entry, '0 0'])],
        ['slide-' + direction + '-out', animation('translate', ['0 0', departure])],
    ]),
]);

export function parseEffectTiming(args, descriptor = {}) {
    const duration = parseTime(args[0], descriptor.duration ?? 280);
    const delay = parseTime(args[1], 0);
    const easing = args[2] || descriptor.easing || 'ease-out';
    const iterations = args[3] === undefined ? 1 : Number(args[3]);
    if (args.length > 4 || !Number.isInteger(iterations) || iterations < 1 || iterations > 1000) {
        throw new SyntaxError('Effect timing accepts duration, delay, easing, and up to 1000 iterations.');
    }
    return { duration, delay, easing, iterations };
}

export function createAnimations(window, respectReducedMotion) {
    const running = new Map();
    const primes = new Map();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const hover = window.matchMedia?.('(hover: hover)');

    const opacitySnapshot = element => ({
        value: element.style.getPropertyValue('opacity'),
        priority: element.style.getPropertyPriority('opacity'),
        computed: window.getComputedStyle(element).opacity || '1',
    });

    function releasePrime(element) {
        const original = primes.get(element);
        if (!original) return;
        primes.delete(element);
        if (element.style.opacity !== '0') return;
        if (original.value) element.style.setProperty('opacity', original.value, original.priority);
        else element.style.removeProperty('opacity');
    }

    function prime(element) {
        if (!element.style || primes.has(element) || hover?.matches === false
            || (respectReducedMotion && reduce?.matches)) return;
        primes.set(element, opacitySnapshot(element));
        element.style.opacity = '0';
    }

    function cancel(element) {
        for (const item of running.get(element)?.values() || []) item.animation.cancel();
    }

    async function play(element, factory, args, signal) {
        if (signal.aborted || !element.style) return;
        const original = primes.get(element);
        const descriptor = factory({ element, computed: window.getComputedStyle(element), prime: original });
        const { channel, keyframes, persist, additive = ['translate', 'rotate', 'scale'].includes(channel) } = descriptor;
        const { duration, delay, easing, iterations } = parseEffectTiming(args, descriptor);

        const channels = running.get(element) || new Map();
        const previous = channels.get(channel);
        if (previous) {
            previous.replacedBy = signal;
            previous.animation.cancel();
        }
        const finish = () => {
            if (!persist) return;
            if (channel === 'opacity' && original && Number(keyframes.at(-1).opacity) !== 0) {
                releasePrime(element);
                return;
            }
            const value = keyframes.at(-1)[channel];
            if (value !== undefined) element.style[channel] = value;
        };
        if (typeof element.animate !== 'function' || (respectReducedMotion && reduce?.matches) || duration === 0) {
            finish();
            return;
        }

        const animation = element.animate(keyframes, {
            duration, delay, easing, iterations, fill: 'both', composite: additive ? 'add' : 'replace',
        });
        running.set(element, channels);
        const entry = { animation, replacedBy: null };
        channels.set(channel, entry);
        const abort = () => animation.cancel();
        signal.addEventListener('abort', abort, { once: true });
        try {
            await animation.finished;
            if (!signal.aborted && channels.get(channel) === entry) finish();
        } catch (error) {
            if (error?.name !== 'AbortError') throw error;
            if (!signal.aborted && entry.replacedBy !== signal) return interrupted;
        } finally {
            signal.removeEventListener('abort', abort);
            if (channels.get(channel) === entry) {
                channels.delete(channel);
                if (!channels.size) running.delete(element);
            }
            animation.cancel();
        }
    }

    function destroy() {
        for (const element of running.keys()) cancel(element);
        running.clear();
        for (const element of primes.keys()) releasePrime(element);
    }

    return {
        prime, releasePrime, play, cancel, destroy,
        reduced: () => respectReducedMotion && !!reduce?.matches,
    };
}
