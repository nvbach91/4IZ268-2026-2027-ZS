/* Open-Meteo REST API: city search (geocoding) and weather forecast */
App.Api = (() => {
  const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
  const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
  const REVERSE_GEOCODING_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';
  const MAX_SEARCH_RESULTS = 5;

  const searchCity = async (name) => {
    const data = await $.getJSON(GEOCODING_URL, { name, count: MAX_SEARCH_RESULTS, language: 'cs' });
    return (data.results || []).map((result) => ({
      name: result.name,
      country: result.country || '',
      lat: result.latitude,
      lon: result.longitude,
    }));
  };

  const getWeather = (lat, lon, unit) => $.getJSON(FORECAST_URL, {
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,precipitation',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    temperature_unit: unit === 'F' ? 'fahrenheit' : 'celsius',
    timezone: 'auto',
  });

  // stavim koordinaty.
  const getCityName = async (lat, lon) => {
    const data = await $.getJSON(REVERSE_GEOCODING_URL, { latitude: lat, longitude: lon, localityLanguage: 'cs' });
    return { name: data.city || data.locality || '', country: data.countryName || '' };
  };

  return { searchCity, getWeather, getCityName };
})();
