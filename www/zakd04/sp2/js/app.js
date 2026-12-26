/* Application logic: events, state and the selected city in the URL (History API). */
$(() => {
  const { Store, Api, Ui } = App;

  const dom = {
    searchForm: $('#search-form'),
    cityInput: $('#city-input'),
    suggestions: $('#suggestions'),
    locateButton: $('#locate-btn'),
    favoriteButton: $('#fav-btn'),
    favorites: $('#favorites'),
    unitRadios: $('input[name="unit"]'),
  };

  const MIN_QUERY_LENGTH = 2;
  const SUGGESTION_DELAY_MS = 300;

  let currentCity = null;
  let suggestions = [];
  let suggestionTimer = null;
  let favoritesRequestId = 0;

  const buildHash = (city) => `#${new URLSearchParams({
    city: city.name,
    country: city.country,
    lat: city.lat,
    lon: city.lon,
  })}`;

  const parseHash = () => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const lat = parseFloat(params.get('lat'));
    const lon = parseFloat(params.get('lon'));
    if (!params.get('city') || Number.isNaN(lat) || Number.isNaN(lon)) {
      return null;
    }
    return { name: params.get('city'), country: params.get('country') || '', lat, lon };
  };

  const getFavoriteFromEvent = (event) => {
    const index = $(event.currentTarget).closest('li').data('index');
    return Store.getFavorites()[index];
  };

  const getPosition = () => new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject);
  });

  const loadFavorites = async () => {
    favoritesRequestId += 1;
    const requestId = favoritesRequestId;
    const unit = Store.getUnit();
    const cities = Store.getFavorites();

    Ui.renderFavorites(cities.map((city) => ({ city, weather: null })), unit);

    const weathers = await Promise.all(cities.map(async (city) => {
      try {
        const data = await Api.getWeather(city.lat, city.lon, unit);
        return { temperature: data.current.temperature_2m, code: data.current.weather_code };
      } catch (error) {
        return null;
      }
    }));

    // Ignore the answer if the list changed while the requests were running.
    if (requestId === favoritesRequestId) {
      Ui.renderFavorites(cities.map((city, index) => ({ city, weather: weathers[index] })), unit);
    }
  };

  const showCity = async (city, shouldPushHistory) => {
    currentCity = city;
    Ui.showError('');
    Ui.showLoader(true);
    Ui.hideWeather();
    if (shouldPushHistory && window.location.hash !== buildHash(city)) {
      window.history.pushState(null, '', buildHash(city));
    }

    try {
      const data = await Api.getWeather(city.lat, city.lon, Store.getUnit());
      if (city === currentCity) {
        Ui.renderWeather(city, data, Store.getUnit(), Store.isFavorite(city));
      }
    } catch (error) {
      Ui.showError('Nepodařilo se načíst počasí. Zkontrolujte připojení.');
    } finally {
      if (city === currentCity) {
        Ui.showLoader(false);
      }
    }
  };

  // Autocomplete while typing (debounced).
  dom.cityInput.on('input', () => {
    clearTimeout(suggestionTimer);
    const query = dom.cityInput.val().trim();
    if (query.length < MIN_QUERY_LENGTH) {
      Ui.renderSuggestions([]);
      return;
    }
    suggestionTimer = setTimeout(async () => {
      try {
        const cities = await Api.searchCity(query);
        if (query === dom.cityInput.val().trim()) {
          suggestions = cities;
          Ui.renderSuggestions(cities);
        }
      } catch (error) {
        Ui.renderSuggestions([]);
      }
    }, SUGGESTION_DELAY_MS);
  });

  dom.suggestions.on('click', 'li', (event) => {
    const city = suggestions[$(event.currentTarget).data('index')];
    Ui.renderSuggestions([]);
    dom.cityInput.val('');
    showCity(city, true);
  });

  dom.searchForm.on('submit', async (event) => {
    event.preventDefault();
    Ui.renderSuggestions([]);
    const query = dom.cityInput.val().trim();
    if (query.length < MIN_QUERY_LENGTH) {
      Ui.showError('Zadejte alespoň 2 znaky.');
      return;
    }
    try {
      const cities = await Api.searchCity(query);
      if (cities.length === 0) {
        Ui.showError('Město nenalezeno.');
        return;
      }
      showCity(cities[0], true);
    } catch (error) {
      Ui.showError('Chyba sítě při hledání města.');
    }
  });

  dom.locateButton.on('click', async () => {
    if (!navigator.geolocation) {
      Ui.showError('Prohlížeč nepodporuje geolokaci.');
      return;
    }
    try {
      const { coords } = await getPosition();
      const lat = Number(coords.latitude.toFixed(2));
      const lon = Number(coords.longitude.toFixed(2));
      let place = { name: 'Moje poloha', country: '' };
      try {
        const found = await Api.getCityName(lat, lon);
        if (found.name) {
          place = found;
        }
      } catch (error) {
        // Ostavlyajem mojep poloha
      }
      showCity({ ...place, lat, lon }, true);
    } catch (error) {
      Ui.showError('Přístup k poloze byl zamítnut.');
    }
  });

  // Favourite cities.
  dom.favoriteButton.on('click', () => {
    if (!currentCity) {
      return;
    }
    if (Store.isFavorite(currentCity)) {
      Store.removeFavorite(currentCity);
    } else {
      Store.addFavorite(currentCity);
    }
    Ui.renderFavoriteButton(Store.isFavorite(currentCity));
    loadFavorites();
  });

  dom.favorites.on('click', '.fav-remove', (event) => {
    event.stopPropagation();
    Store.removeFavorite(getFavoriteFromEvent(event));
    if (currentCity) {
      Ui.renderFavoriteButton(Store.isFavorite(currentCity));
    }
    loadFavorites();
  });

  dom.favorites.on('click', '.fav-open', (event) => {
    showCity(getFavoriteFromEvent(event), true);
  });

  // Temperature unit.
  dom.unitRadios.on('change', (event) => {
    Store.setUnit(event.currentTarget.value);
    loadFavorites();
    if (currentCity) {
      showCity(currentCity, false);
    }
  });

  // Back / Forward buttons.
  $(window).on('popstate hashchange', () => {
    const city = parseHash();
    if (city && (!currentCity || currentCity.lat !== city.lat || currentCity.lon !== city.lon)) {
      showCity(city, false);
    }
  });

  // Start.
  dom.unitRadios.filter(`[value="${Store.getUnit()}"]`).prop('checked', true);
  loadFavorites();
  const initialCity = parseHash();
  if (initialCity) {
    showCity(initialCity, false);
  }
});
