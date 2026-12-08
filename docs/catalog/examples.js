export function topic(id, title, summary, syntax, examples, notes = []) {
    return { id, title, summary, syntax, examples, notes };
}

export function html(title, source, instructions = '', live = true) {
    return { title, source: source.trim(), language: 'html', instructions, live };
}

export function javascript(title, source, instructions = '') {
    return { title, source: source.trim(), language: 'js', instructions, live: false };
}

export function control(label, rule) {
    return '<button type="button" data-fx="' + rule + '">' + label + '</button>';
}

export function result(text, extra = '') {
    return '<p id="result" class="preview-result"' + (extra ? ' ' + extra : '') + '>' + text + '</p>';
}

export function demo(label, rule, markup, instructions) {
    return html('Try it', control(label, rule) + '\n' + markup, instructions);
}

export function status() {
    return result('Waiting for the event.', 'role="status"');
}
