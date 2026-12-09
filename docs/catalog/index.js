import { dynamicPages } from './dynamic.js';
import { actionExplanations } from './action-explanations.js';
import { apiExplanations } from './api-explanations.js';
import { eventExplanations } from './event-explanations.js';
import { ruleExplanations } from './rule-explanations.js';
import { actionPages } from './actions.js';
import { apiPages } from './api.js';
import { effectPages } from './effects.js';
import { eventPages, modifierPages } from './events.js';
import { rulePages, targetPages } from './rules.js';
import { argumentPages, bindingPages } from './state.js';

const explanations = { ...actionExplanations, ...apiExplanations, ...eventExplanations, ...ruleExplanations };

export const groups = [
    { id: 'rules', label: 'Rules and syntax', pages: rulePages },
    { id: 'events', label: 'Events', pages: eventPages },
    { id: 'modifiers', label: 'Event modifiers', pages: modifierPages },
    { id: 'targets', label: 'Targets', pages: targetPages },
    { id: 'actions', label: 'Actions', pages: actionPages },
    { id: 'effects', label: 'Effects', pages: effectPages },
    { id: 'bindings', label: 'State and bindings', pages: [...bindingPages, ...dynamicPages] },
    { id: 'arguments', label: 'Action arguments', pages: argumentPages },
    { id: 'runtime', label: 'JavaScript API', pages: apiPages },
].map(group => ({
    ...group,
    pages: group.pages.map(page => ({ ...page, explanation: page.explanation ?? explanations[page.id] })),
}));

export const topics = groups.flatMap(group => group.pages);
