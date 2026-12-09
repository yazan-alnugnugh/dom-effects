export type EffectsRoot = Document | Element | ShadowRoot;

export interface ObserverTriggerEvent {
    type: 'enter-view' | 'leave-view' | 'resize-element';
    target: Element;
    detail: { ratio: number; visible: boolean } | { width: number; height: number };
}

export interface EffectDefinition {
    channel: string;
    keyframes: Keyframe[];
    duration?: number;
    easing?: string;
    additive?: boolean;
    persist?: boolean;
}

export type EffectFactory = (context: {
    element: Element;
    computed: CSSStyleDeclaration;
    prime?: { value: string; priority: string; computed: string };
}) => EffectDefinition;

export interface ActionContext {
    element: Element;
    source: Element;
    args: string[];
    /** The most recent result from an earlier stage of this rule execution. */
    result?: unknown;
    event: Event | ObserverTriggerEvent | null;
    signal: AbortSignal;
    window: Window & typeof globalThis;
    getState<T = unknown>(key: string): T | undefined;
    setState(key: string, value: unknown): void;
    emit(target: Element, name: string, detail?: unknown): void;
    cancel(target: Element): void;
    reduced(): boolean;
    play(target: Element, factory: EffectFactory, timing: string[]): Promise<unknown>;
}

export type EffectsAction = (context: ActionContext) => unknown;

export interface EffectsIssue {
    error: Error;
    element: Element;
    rule: string;
}

export interface EffectsOptions {
    state?: Record<string, unknown>;
    observe?: boolean;
    respectReducedMotion?: boolean;
    actions?: Record<string, EffectsAction>;
    effects?: Record<string, EffectFactory>;
    onError?(issue: EffectsIssue): void;
}

export interface EffectsRuntime {
    getState<T = unknown>(key: string, element?: Element): T | undefined;
    setState(key: string, value: unknown, element?: Element): void;
    refresh(): void;
    destroy(): void;
    registerAction(name: string, action: EffectsAction): void;
    registerEffect(name: string, factory: EffectFactory): void;
}

export function createEffects(root?: EffectsRoot, options?: EffectsOptions): EffectsRuntime;
