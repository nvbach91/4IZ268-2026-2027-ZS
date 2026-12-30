export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export const CITY_PATTERN = /^[a-zA-ZÀ-ž -]{2,50}$/;

export const ACTIVITIES = {
    running: { label: 'Běh', tempMin: 5, tempMax: 22, windMax: 25, rainMax: 30 },
    cycling: { label: 'Kolo', tempMin: 10, tempMax: 28, windMax: 20, rainMax: 20 },
    walking: { label: 'Procházka', tempMin: 0, tempMax: 30, windMax: 35, rainMax: 50 },
    skiing: { label: 'Lyže', tempMin: -10, tempMax: 3, windMax: 35, rainMax: 100, needsSnow: true },
};
