import { FORECAST_URL, GEOCODING_URL } from './config.js';

const fetchJson = async (url) => {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Server vrátil chybu ${response.status}`);
    }
    return response.json();
};

export const fetchCities = async (name) => {
    const params = new URLSearchParams({ name: name, count: 5, language: 'cs' });
    const data = await fetchJson(`${GEOCODING_URL}?${params}`);
    return data.results || [];
};

export const fetchForecast = async (city) => {
    const params = new URLSearchParams({
        latitude: city.latitude,
        longitude: city.longitude,
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,snowfall_sum',
        timezone: 'auto',
        forecast_days: 7,
    });
    const data = await fetchJson(`${FORECAST_URL}?${params}`);
    const daily = data.daily;
    return daily.time.map((date, index) => {
        return {
            date: date,
            weatherCode: daily.weather_code[index],
            tempMax: daily.temperature_2m_max[index],
            tempMin: daily.temperature_2m_min[index],
            rain: daily.precipitation_probability_max[index] || 0,
            wind: daily.wind_speed_10m_max[index],
            snow: daily.snowfall_sum[index] || 0,
        };
    });
};
