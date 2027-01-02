const App = {
  apiKey: '91c5476d590887a5ced7738b174d8b54',
  apiUrl: 'https://api.themoviedb.org/3',
  imageUrl: 'https://image.tmdb.org/t/p/w342',
  noPosterUrl: 'assets/img/no-poster.svg',
  pageTitles: {
    watchlist: 'Můj watchlist',
    tonight: 'Co dnes večer?',
    stats: 'Statistiky watchlistu',
  },
};

App.init = () => {
  App.$content = $('#content');
  App.$spinner = $('#spinner');
  App.$searchForm = $('#search-form');
  App.$navLinks = $('.nav-link');
  App.notyf = new Notyf();

  App.$searchForm.on('submit', (event) => {
    event.preventDefault();
  });

  $(window).on('hashchange', App.router);
  App.router();
};

App.router = () => {
  const route = location.hash.replace('#/', '');

  App.$navLinks.removeClass('is-active');
  App.$navLinks.filter(`[href="#/${route}"]`).addClass('is-active');

  if (App.pageTitles[route]) {
    App.$content.html(`
      <h1 class="page-title">${App.pageTitles[route]}</h1>
      <p>Tato část se připravuje.</p>
    `);
  } else {
    App.showHome();
  }
};

App.fetchJson = async (path) => {
  App.$spinner.prop('hidden', false);
  try {
    return await $.getJSON(`${App.apiUrl}${path}?api_key=${App.apiKey}&language=cs-CZ`);
  } finally {
    App.$spinner.prop('hidden', true);
  }
};

App.showHome = async () => {
  try {
    const data = await App.fetchJson('/trending/movie/week');
    const cards = data.results.map(App.createMovieCard).join('');
    App.$content.html(`
      <h1 class="page-title">Populární tento týden</h1>
      <div class="movie-grid">${cards}</div>
    `);
  } catch (error) {
    console.error(error);
    App.notyf.error('Data se nepodařilo načíst.');
    App.$content.html('<p>Data se nepodařilo načíst.</p>');
  }
};

App.createMovieCard = (movie) => {
  const title = App.escapeHtml(movie.title);
  const posterUrl = movie.poster_path ? `${App.imageUrl}${movie.poster_path}` : App.noPosterUrl;

  return `
    <article class="movie-card">
      <img class="movie-poster" src="${posterUrl}" alt="Plakát filmu ${title}">
      <h2 class="movie-title">${title}</h2>
    </article>
  `;
};

App.escapeHtml = (text) => $('<div>').text(text).html();

$(App.init);
