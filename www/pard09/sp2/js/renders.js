import { ACTIVITIES } from './config.js';
import { $activityOptions, $activityLimits } from './elements.js';
import { state } from './state.js';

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
    const { label, tempMin, tempMax, windMax, rainMax } = ACTIVITIES[state.activity];
    $activityLimits.text(`${label}: ${tempMin} až ${tempMax} °C, vítr do ${windMax} km/h, pravděpodobnost srážek do ${rainMax} %`);
};