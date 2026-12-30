import { ACTIVITIES } from './config.js';
import { $activityLimits, $activityOptions, $days, $searchResults } from './elements.js';
import { findBestDay, rateDay } from './rating.js';
import { state } from './state.js';
import { formatDay, getWeatherIcon } from './utils.js';

export const renderLoader = ($element, text) => {
    $element.html(`<span class="loader"></span> ${text}`);
};

export const renderActivityOptions = () => {
    const options = Object.entries(ACTIVITIES).map(([key, activity]) => `
        <label>
            <input type="radio" name="activity" value="${key}"${key === state.activity ? ' checked' : ''}>
            ${activity.label}
        </label>
    `);
    $activityOptions.html(options.join(''));
};

export const renderActivityLimits = () => {
    const { label, tempMin, tempMax, windMax, rainMax, needsSnow } = ACTIVITIES[state.activity];
    const snowText = needsSnow ? ', sníh nebo mráz' : '';
    $activityLimits.text(`${label}: ${tempMin} až ${tempMax} °C, vítr do ${windMax} km/h, pravděpodobnost srážek do ${rainMax} %${snowText}`);
};

export const renderSearchResults = (cities, onSelect) => {
    const items = cities.map((city) => {
        const region = city.admin1 ? `${city.admin1}, ${city.country}` : city.country;
        const $item = $('<li><button type="button" class="place-button"></button></li>');
        const $button = $item.find('.place-button');
        $button.text(`${city.name} – ${region}`);
        $button.on('click', () => {
            onSelect(city);
        });
        return $item;
    });
    $searchResults.empty();
    $searchResults.append(items);
};

export const renderForecast = () => {
    const activity = ACTIVITIES[state.activity];
    const bestDay = findBestDay(state.forecast, activity);
    const cards = state.forecast.map((day) => {
        const isBest = day === bestDay;
        return `
            <article class="day day-${rateDay(day, activity)}${isBest ? ' day-best' : ''}">
                <h3>${formatDay(day.date)}</h3>
                <p class="day-icon">${getWeatherIcon(day.weatherCode)}</p>
                <p>${Math.round(day.tempMax)} / ${Math.round(day.tempMin)} °C</p>
                <p class="day-detail">vítr ${Math.round(day.wind)} km/h</p>
                <p class="day-detail">srážky ${day.rain} %</p>
                ${day.snow > 0 ? `<p class="day-detail">sníh ${day.snow.toFixed(1)} cm</p>` : ''}
                ${isBest ? '<p class="day-badge">nejlepší den</p>' : ''}
            </article>
        `;
    });
    $days.html(cards.join(''));
};
