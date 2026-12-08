import { actionPages } from './actions.js';
import { apiPages } from './api.js';
import { effectPages } from './effects.js';
import { eventPages, modifierPages } from './events.js';
import { rulePages, targetPages } from './rules.js';
import { argumentPages, bindingPages } from './state.js';

export const groups = [
    { id: 'rules', label: 'Rules and syntax', pages: rulePages },
    { id: 'events', label: 'Events', pages: eventPages },
    { id: 'modifiers', label: 'Event modifiers', pages: modifierPages },
    { id: 'targets', label: 'Targets', pages: targetPages },
    { id: 'actions', label: 'Actions', pages: actionPages },
    { id: 'effects', label: 'Effects', pages: effectPages },
    { id: 'bindings', label: 'State and bindings', pages: bindingPages },
    { id: 'arguments', label: 'Action arguments', pages: argumentPages },
    { id: 'runtime', label: 'JavaScript API', pages: apiPages },
];

export const topics = groups.flatMap(group => group.pages);
