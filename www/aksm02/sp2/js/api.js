// Public read-only APIs. All requests use HTTPS and require no API key.
const passageReferences = {
    john: { cs: 'John 3:16', en: 'John 3:16' },
    matthew: { cs: 'Mt 1:18-25', en: 'Matthew 1:18-25' }
};

function pragueDate(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const get = type => parts.find(part => part.type === type).value;
    return get('year') + '-' + get('month') + '-' + get('day');
}

async function getJson(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
        const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
        if (!response.ok) {
            throw new Error('HTTP ' + response.status);
        }
        return await response.json();
    } finally {
        clearTimeout(timeout);
    }
}

function loadCalendar(date) {
    return getJson('https://liturcal.org/api/v1/en/days/' + date + '.json');
}

function loadReadings(date) {
    const year = date.slice(0, 4);
    const monthDay = date.slice(5);
    return getJson('https://cpbjr.github.io/catholic-readings-api/readings/' + year + '/' + monthDay + '.json');
}

function loadPassage(passage, language) {
    const translation = language === 'cs' ? 'bkr' : 'dra';
    const reference = passageReferences[passage][language];
    return getJson('https://bible-api.com/' + encodeURIComponent(reference) + '?translation=' + translation);
}
