const DAY_NAMES = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];

// '2026-12-27' -> 'Ne 27.12.'
export const formatDay = (isoDate) => {
    const date = new Date(`${isoDate}T00:00`);
    return `${DAY_NAMES[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}.`;
};

export const getWeatherIcon = (code) => {
    if (code === 0) {
        return '☀️';
    }
    if (code <= 2) {
        return '🌤️';
    }
    if (code === 3) {
        return '☁️';
    }
    if (code <= 48) {
        return '🌫️';
    }
    if (code <= 67 || (code >= 80 && code <= 82)) {
        return '🌧️';
    }
    if (code <= 77 || code === 85 || code === 86) {
        return '❄️';
    }
    return '⛈️';
};
