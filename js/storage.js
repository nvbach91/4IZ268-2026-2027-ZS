/* Persistent data in localStorage: favourite cities and the temperature unit. */
const App = {};

App.Store = (() => {
  const FAVORITES_KEY = 'weather.favorites';
  const UNIT_KEY = 'weather.unit';

  const read = (key, fallback) => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  };

  const write = (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // Storage is full or disabled; the app keeps working without persistence.
    }
  };

  const isSameCity = (first, second) => first.lat === second.lat && first.lon === second.lon;

  const getFavorites = () => read(FAVORITES_KEY, []);

  const isFavorite = (city) => getFavorites().some((favorite) => isSameCity(favorite, city));

  const addFavorite = (city) => {
    if (!isFavorite(city)) {
      write(FAVORITES_KEY, [...getFavorites(), city]);
    }
  };

  const removeFavorite = (city) => {
    write(FAVORITES_KEY, getFavorites().filter((favorite) => !isSameCity(favorite, city)));
  };

  const getUnit = () => read(UNIT_KEY, 'C');

  const setUnit = (unit) => write(UNIT_KEY, unit);

  return { getFavorites, isFavorite, addFavorite, removeFavorite, getUnit, setUnit };
})();
