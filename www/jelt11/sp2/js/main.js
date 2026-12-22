const App = {};

App.LAST_QUERY_KEY = 'lastQuery';

App.init = () => {
    App.searchForm = $('#search-form');
    App.searchInput = $('#search-input');
    App.searchStatus = $('#search-status');

    const lastQuery = localStorage.getItem(App.LAST_QUERY_KEY);
    if (lastQuery) {
        App.searchInput.val(lastQuery);
    }

    App.searchForm.on('submit', App.handleSearch);
};

App.handleSearch = (event) => {
    event.preventDefault();

    const query = App.searchInput.val().trim();
    if (!query) {
        App.showMessage('Zadej název knihy nebo autora.');
        return;
    }

    localStorage.setItem(App.LAST_QUERY_KEY, query);
    App.searchStatus.text(`Hledám: ${query}`);
};

App.showMessage = (text) => {
    Toastify({
        text,
        duration: 3000,
        gravity: 'bottom',
        position: 'right',
    }).showToast();
};

$(document).ready(App.init);