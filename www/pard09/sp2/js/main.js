import { CITY_PATTERN } from './config.js';
import {
    $activityOptions,
    $cityInput,
    $forecastStatus,
    $placeTitle,
    $searchButton,
    $searchForm,
    $searchResults,
    $searchStatus,
} from './elements.js';
import { fetchCities, fetchForecast } from './network.js';
import {
    renderActivityLimits,
    renderActivityOptions,
    renderForecast,
    renderLoader,
    renderSearchResults,
} from './renders.js';
import { state } from './state.js';

const showError = (title, error) => {
    console.error(error);
    Swal.fire({ icon: 'error', title: title, text: 'Zkuste to prosím znovu.' });
};

const selectCity = async (city) => {
    state.city = city;
    state.forecast = [];
    $searchResults.empty();
    $placeTitle.text(city.name);
    renderForecast();
    renderLoader($forecastStatus, 'Načítám předpověď…');
    try {
        const forecast = await fetchForecast(city);
        if (state.city !== city) {
            return;
        }
        state.forecast = forecast;
        renderForecast();
        $forecastStatus.empty();
    } catch (error) {
        $forecastStatus.text('Předpověď není k dispozici.');
        showError('Předpověď se nepodařilo načíst', error);
    }
};

$searchForm.on('submit', async (event) => {
    event.preventDefault();
    const name = $cityInput.val().trim();
    $searchResults.empty();
    if (!CITY_PATTERN.test(name)) {
        $searchStatus.text('Zadejte 2–50 znaků (písmena, mezery, pomlčky).');
        return;
    }

    $searchButton.prop('disabled', true);
    renderLoader($searchStatus, 'Hledám…');
    try {
        const cities = await fetchCities(name);
        renderSearchResults(cities, selectCity);
        $searchStatus.text(cities.length === 0 ? 'Město nebylo nalezeno.' : '');
    } catch (error) {
        $searchStatus.empty();
        showError('Hledání se nepodařilo', error);
    } finally {
        $searchButton.prop('disabled', false);
    }
});

$activityOptions.on('change', 'input', (event) => {
    state.activity = event.target.value;
    renderActivityLimits();
    renderForecast();
});

renderActivityOptions();
renderActivityLimits();
