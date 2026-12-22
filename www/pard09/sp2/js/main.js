import { $activityOptions, $searchForm } from './elements.js';
import { state } from './state.js';
import { renderActivityOptions, renderActivityLimits } from './renders.js';

renderActivityOptions();
renderActivityLimits();

$activityOptions.on('change', 'input[name="activity"]', (event) => {
    state.activity = event.target.value;
    renderActivityLimits();
});

$searchForm.on('submit', (event) => {
    event.preventDefault();
});