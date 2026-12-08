const menu = document.querySelector('.topic-menu');
const search = document.querySelector('#topic-search');
const status = document.querySelector('#search-status');
const wide = matchMedia('(min-width: 52rem)');
const groups = [...menu.querySelectorAll('.topic-group')].map(element => ({
    element,
    links: [...element.querySelectorAll('[data-topic]')],
    open: element.open,
}));

function syncMenu() {
    menu.open = wide.matches;
}

wide.addEventListener('change', syncMenu);
syncMenu();

function filterTopics() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const group of groups) {
        let matches = 0;
        for (const link of group.links) {
            const visible = words.every(word => link.dataset.topic.includes(word));
            link.hidden = !visible;
            if (visible) matches++;
        }
        group.element.hidden = !matches;
        group.element.open = words.length ? matches > 0 : group.open;
        count += matches;
    }
    status.hidden = !words.length;
    status.textContent = count ? count + (count === 1 ? ' topic found' : ' topics found') : 'No matching topics.';
}

search.addEventListener('input', filterTopics);
if (search.value) filterTopics();
