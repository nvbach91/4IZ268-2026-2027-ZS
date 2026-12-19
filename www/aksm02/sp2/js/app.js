// Main application state and SPA navigation.
let language = readSetting('ora-language', 'cs') === 'en' ? 'en' : 'cs';
let calendarData = null;
let readingsData = null;
let calendarState = 'loading';
let readingsState = 'loading';
let bibleRequest = 0;
let dayRequest = 0;
let selectedDate = pragueDate();
const prayerLibrary = ['father', 'hail', 'glory', 'creed', 'queen', 'angelus', 'michael', 'morning', 'evening'];
const savedPrayer = readSetting('ora-library-prayer', 'father');
let selectedPrayer = prayerLibrary.includes(savedPrayer) ? savedPrayer : 'father';
const views = ['today', 'rosary', 'prayers', 'services'];

function readSetting(key, fallback) {
    try {
        return localStorage.getItem(key) ?? fallback;
    } catch (error) {
        return fallback;
    }
}

function writeSetting(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        // The app remains usable when storage is disabled.
    }
}

function t(key) {
    return translations[language][key] ?? key;
}

function applyLanguage() {
    document.documentElement.lang = language;
    document.title = language === 'cs' ? 'ORA – modlitba každý den' : 'ORA – prayer every day';
    document.querySelectorAll('[data-i18n]').forEach(element => {
        element.textContent = t(element.dataset.i18n);
    });
    document.querySelectorAll('[data-aria]').forEach(element => {
        element.setAttribute('aria-label', t(element.dataset.aria));
    });
    document.querySelectorAll('[data-lang]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.lang === language));
    });

    const formattedDate = new Intl.DateTimeFormat(language === 'cs' ? 'cs-CZ' : 'en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague'
    }).format(new Date(selectedDate + 'T12:00:00Z'));
    document.querySelector('#today-date').textContent = formattedDate;
    renderCalendar();
    renderReadings();
    renderRosary();
    renderPrayerLibrary();
}

function showView() {
    const requested = location.hash.slice(1);
    const view = views.includes(requested) ? requested : 'today';
    document.querySelectorAll('.view').forEach(section => {
        section.hidden = section.id !== view;
    });
    document.querySelectorAll('[data-view]').forEach(link => {
        if (link.dataset.view === view) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

function renderCalendar() {
    const name = document.querySelector('#season-name');
    const celebration = document.querySelector('#celebration');
    const color = document.querySelector('#liturgical-color');
    const status = document.querySelector('#calendar-status');
    color.replaceChildren();
    celebration.textContent = '';
    if (calendarState !== 'ready') {
        name.textContent = calendarState === 'loading' ? t('loading') : t('unavailable');
        status.textContent = '';
        return;
    }
    const data = calendarData;
    name.textContent = translations[language][data.season] || data.seasonLabel || '';
    const week = data.seasonWeek ? (language === 'cs' ? data.seasonWeek + '. týden' : 'Week ' + data.seasonWeek) : '';
    const plainDate = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'Europe/Prague' })
        .format(new Date(selectedDate + 'T12:00:00Z'));
    const feast = data.name && data.name !== plainDate ? t('celebrationEn') + ': ' + data.name : '';
    celebration.textContent = [week, feast].filter(Boolean).join(' · ');
    const colorPalette = {
        violet: '#674d78', white: '#fffaf0', green: '#2e6649',
        red: '#a61a31', rose: '#d58a9a', black: '#151515'
    };
    (data.colors || []).forEach(value => {
        const dot = document.createElement('span');
        dot.className = 'color-dot';
        dot.style.backgroundColor = colorPalette[value] || '#aaa';
        dot.setAttribute('aria-hidden', 'true');
        color.append(dot);
    });
    if (data.colors?.length) {
        color.append(document.createTextNode(t('color') + ': ' + data.colors.map(value => t(value)).join(', ')));
    }
    status.textContent = '';
}

function renderReadings() {
    const list = document.querySelector('#reading-list');
    const status = document.querySelector('#readings-status');
    const link = document.querySelector('#readings-link');
    list.replaceChildren();
    link.hidden = true;
    if (readingsState !== 'ready') {
        status.textContent = readingsState === 'loading' ? t('loading') : t('unavailable');
        return;
    }
    status.textContent = '';
    ['firstReading', 'psalm', 'secondReading', 'gospel'].forEach(key => {
        const value = readingsData.readings?.[key];
        if (!value) return;
        const row = document.createElement('li');
        const label = document.createElement('strong');
        label.textContent = t(key);
        const reference = document.createElement('span');
        reference.textContent = value;
        row.append(label, reference);
        list.append(row);
    });
    // Only link directly to the expected source host.
    try {
        const url = new URL(readingsData.usccbLink);
        if (url.protocol === 'https:' && url.hostname === 'bible.usccb.org') {
            link.href = url.href;
            link.hidden = false;
        }
    } catch (error) { /* Leave link hidden. */ }
}

function renderPrayerLibrary() {
    document.querySelector('#selected-prayer-name').textContent = t(selectedPrayer);
    const text = document.querySelector('#selected-prayer-text');
    text.textContent = t(selectedPrayer + 'Text');
    text.classList.toggle('long-prayer', text.textContent.length > 420);
    document.querySelector('#prayer-source').textContent = t(
        ['morning', 'evening'].includes(selectedPrayer) ? 'prayerPersonal' : 'prayerTraditional'
    );
    document.querySelectorAll('[data-prayer]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.prayer === selectedPrayer));
    });
}

// Číslo požadavku brání tomu, aby starší odpověď přepsala nově vybrané datum.
async function fetchCalendar(date, request) {
    try {
        const data = await loadCalendar(date);
        if (request !== dayRequest) return;
        if (data.date !== date || !data.season) {
            throw new Error('Invalid calendar response');
        }
        calendarData = data;
        calendarState = 'ready';
    } catch (error) {
        if (request !== dayRequest) return;
        calendarState = 'error';
    }
    renderCalendar();
}

async function fetchReadings(date, request) {
    try {
        const data = await loadReadings(date);
        if (request !== dayRequest) return;
        if (data.date !== date || !data.readings) {
            throw new Error('Invalid readings response');
        }
        readingsData = data;
        readingsState = 'ready';
    } catch (error) {
        if (request !== dayRequest) return;
        readingsState = 'error';
    }
    renderReadings();
}

async function fetchDailyData() {
    const date = selectedDate;
    dayRequest++;
    const request = dayRequest;
    calendarData = null;
    readingsData = null;
    calendarState = 'loading';
    readingsState = 'loading';
    renderCalendar();
    renderReadings();

    // Oba dotazy běží současně, každý má vlastní ošetření chyby.
    await Promise.all([
        fetchCalendar(date, request),
        fetchReadings(date, request)
    ]);
}

function changeCalendarDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
        document.querySelector('#calendar-date').value = selectedDate;
        return;
    }
    if (date === selectedDate) return;
    selectedDate = date;
    document.querySelector('#calendar-date').value = date;
    applyLanguage();
    fetchDailyData();
}

async function fetchBible() {
    const request = ++bibleRequest;
    const status = document.querySelector('#bible-status');
    const reference = document.querySelector('#bible-reference');
    const text = document.querySelector('#bible-text');
    const retry = document.querySelector('#retry-bible');
    status.textContent = t('loading');
    reference.textContent = '';
    text.textContent = '';
    retry.hidden = true;
    document.querySelector('#bible-source').textContent = t('bibleSource');
    try {
        const data = await loadPassage(document.querySelector('#passage-select').value, language);
        if (request !== bibleRequest) return;
        if (!data.text || !data.reference) throw new Error('Invalid Bible response');
        reference.textContent = data.reference;
        text.textContent = data.text.trim();
        status.textContent = '';
    } catch (error) {
        if (request !== bibleRequest) return;
        status.textContent = t('unavailable');
        retry.hidden = false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initRosary();
    applyLanguage();
    showView();
    window.addEventListener('hashchange', () => {
        showView();
        window.scrollTo(0, 0);
    });
    document.querySelector('#calendar-date').value = selectedDate;
    document.querySelector('#calendar-date').addEventListener('change', event => changeCalendarDate(event.target.value));
    document.querySelector('#date-today').addEventListener('click', () => changeCalendarDate(pragueDate()));
    document.querySelectorAll('[data-prayer]').forEach(button => {
        button.addEventListener('click', () => {
            selectedPrayer = button.dataset.prayer;
            writeSetting('ora-library-prayer', selectedPrayer);
            renderPrayerLibrary();
        });
    });
    document.querySelectorAll('[data-lang]').forEach(button => {
        button.addEventListener('click', () => {
            if (language === button.dataset.lang) return;
            language = button.dataset.lang;
            writeSetting('ora-language', language);
            applyLanguage();
            fetchBible();
        });
    });
    document.querySelector('#passage-select').addEventListener('change', fetchBible);
    document.querySelector('#retry-bible').addEventListener('click', fetchBible);
    fetchDailyData();
    fetchBible();
});
