'use strict';

const App = {
  config: { defaultScreen: 'menu' },
  screens: {},
  $: {},

  init() {
    App.$.screens = $('.screen');
    App.$.loader = $('#loader');
    App.$.loaderText = $('#loader-text');
    $(document).on('click', '[data-nav]', (event) => {
      window.location.hash = $(event.currentTarget).attr('data-nav');
    });
    $(window).on('hashchange', App.route);
    Object.values(App.screens).forEach((screen) => screen.init());
    App.route();
  },

  route() {
    const requested = window.location.hash.slice(1);
    const isTarget = (name) => (index, element) => $(element).attr('data-screen') === name;
    const target = App.$.screens.filter(isTarget(requested)).length ? requested : App.config.defaultScreen;
    App.$.screens.prop('hidden', true).filter(isTarget(target)).prop('hidden', false);
  },

  setLoading(isLoading, text = 'Načítám…') {
    App.$.loaderText.text(text);
    App.$.loader.prop('hidden', !isLoading);
  },
};

$(App.init);
