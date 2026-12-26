/* Rendering: every function here only changes what the user sees. */
App.Ui = (() => {
  const dom = {
    loader: $('#loader'),
    message: $('#message'),
    suggestions: $('#suggestions'),
    welcome: $('#welcome'),
    weather: $('#weather'),
    cityTitle: $('#city-title'),
    favoriteButton: $('#fav-btn'),
    current: $('#current'),
    forecast: $('#forecast'),
    favorites: $('#favorites'),
    favoritesEmpty: $('#favorites-empty'),
  };

  // WMO weather code (up to and including `max`) -> label and Bootstrap icon.
  const WEATHER_CODES = [
    { max: 0, label: 'jasno', icon: 'bi-sun' },
    { max: 2, label: 'polojasno', icon: 'bi-cloud-sun' },
    { max: 3, label: 'oblačno', icon: 'bi-cloud' },
    { max: 48, label: 'mlha', icon: 'bi-cloud-fog' },
    { max: 57, label: 'mrholení', icon: 'bi-cloud-drizzle' },
    { max: 67, label: 'déšť', icon: 'bi-cloud-rain' },
    { max: 77, label: 'sněžení', icon: 'bi-snow' },
    { max: 82, label: 'přeháňky', icon: 'bi-cloud-rain-heavy' },
    { max: 86, label: 'sněhové přeháňky', icon: 'bi-cloud-snow' },
    { max: Infinity, label: 'bouřka', icon: 'bi-cloud-lightning-rain' },
  ];
  const WEEKDAYS = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];

  const describeWeather = (code) => WEATHER_CODES.find((entry) => code <= entry.max);

  const formatTemperature = (value) => String(Math.round(value)).replace('-', '\u2212');

  const formatDecimal = (value) => String(value).replace('.', ',');

  const formatDay = (isoDate) => {
    const date = new Date(`${isoDate}T12:00:00`);
    return `${WEEKDAYS[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}.`;
  };

  const createElement = (tag, className, text = '') => $(`<${tag}>`).addClass(className).text(text);

  const createIcon = (iconClass, title) => $('<i>').addClass(`bi ${iconClass}`).attr('title', title);

  const showLoader = (isVisible) => dom.loader.prop('hidden', !isVisible);

  const showError = (message) => dom.message.text(message).prop('hidden', !message);

  const hideWeather = () => dom.weather.prop('hidden', true);

  const renderSuggestions = (cities) => {
    const items = cities.map((city, index) => createElement(
      'li',
      'list-group-item list-group-item-action',
      `${city.name}, ${city.country}`,
    ).attr('data-index', index));
    dom.suggestions.empty().append(items).prop('hidden', cities.length === 0);
  };

  const renderFavoriteButton = (isFavorite) => {
    const iconClass = isFavorite ? 'bi-star-fill' : 'bi-star';
    dom.favoriteButton.empty().append(createIcon(iconClass, ''), isFavorite ? ' Uloženo' : ' Uložit');
  };

  const renderWeather = (city, data, unit, isFavorite) => {
    const unitLabel = `°${unit}`;
    const { current, daily } = data;

    dom.welcome.prop('hidden', true);
    dom.weather.prop('hidden', false);
    dom.cityTitle.text(city.country ? `${city.name}, ${city.country}` : city.name);
    renderFavoriteButton(isFavorite);

    const currentBody = createElement('div', 'card-body').append(
      createElement('div', 'temp-big', `${formatTemperature(current.temperature_2m)} ${unitLabel}`),
      createElement('div', '', `pocitově ${formatTemperature(current.apparent_temperature)} ${unitLabel}, ${describeWeather(current.weather_code).label}`),
      createElement('div', '', `vítr ${formatTemperature(current.wind_speed_10m)} km/h, vlhkost ${current.relative_humidity_2m} %`),
      createElement('div', '', `srážky ${formatDecimal(current.precipitation)} mm`),
    );
    dom.current.empty().append(currentBody);

    const dayCards = daily.time.map((day, index) => {
      const { label, icon } = describeWeather(daily.weather_code[index]);
      const maxTemperature = formatTemperature(daily.temperature_2m_max[index]);
      const minTemperature = formatTemperature(daily.temperature_2m_min[index]);
      const rainChance = daily.precipitation_probability_max[index] || 0;
      const body = createElement('div', 'card-body p-2').append(
        createElement('div', 'small', formatDay(day)),
        createIcon(icon, label),
        createElement('div', '', `${maxTemperature} / ${minTemperature} ${unitLabel}`),
        createElement('div', 'small text-muted', `☂\uFE0E ${rainChance} %`),
      );
      return $('<div>').addClass('col').append(createElement('div', 'card day-card h-100').append(body));
    });
    dom.forecast.empty().append(dayCards);
  };

  // `favorites` is a list of { city, weather } where weather is { temperature, code } or null.
  const renderFavorites = (favorites, unit) => {
    const items = favorites.map(({ city, weather }, index) => {
      const label = createElement('span', 'fav-open', city.name);
      if (weather) {
        label
          .text(`${city.name} ${formatTemperature(weather.temperature)} °${unit} `)
          .append(createIcon(describeWeather(weather.code).icon, ''));
      }
      const removeButton = $('<button type="button">')
        .addClass('btn-close fav-remove')
        .attr('aria-label', `Odebrat ${city.name}`);
      return createElement('li', 'list-group-item fav-item d-flex justify-content-between align-items-center px-0')
        .attr('data-index', index)
        .append(label, removeButton);
    });
    dom.favorites.empty().append(items);
    dom.favoritesEmpty.prop('hidden', favorites.length > 0);
  };

  return {
    showLoader,
    showError,
    hideWeather,
    renderSuggestions,
    renderFavoriteButton,
    renderWeather,
    renderFavorites,
  };
})();
