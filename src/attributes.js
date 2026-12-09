export function attributeNames(name) {
    return ['data-' + name, name];
}

export function attributeSelector(...names) {
    return names.flatMap(attributeNames).map(name => '[' + name + ']').join(', ');
}

export function readAttribute(element, name) {
    return element.getAttribute('data-' + name) ?? element.getAttribute(name);
}

export function declaredAttribute(values, name) {
    return Object.hasOwn(values, 'data-' + name) ? 'data-' + name : name;
}
