// quizzz – quiz game with questions from Open Trivia DB (https://opentdb.com/api_config.php)
const App = {};

App.API_BASE_URL = 'https://opentdb.com';
App.NICKNAME_REGEX = /^[a-zA-Z0-9_]{2,15}$/;

App.cacheElements = () => {
    App.elements = {
        loader: $('#loader'),
        errorBox: $('#error-box'),
        setupScreen: $('#setup-screen'),
        setupForm: $('#setup-form'),
        nicknameInput: $('#nickname'),
        nicknameError: $('#nickname-error'),
        categorySelect: $('#category'),
        difficultySelect: $('#difficulty'),
    };
};

App.showError = (message) => {
    App.elements.errorBox.text(message).prop('hidden', false);
};

App.fetchCategories = async () => {
    const data = await $.getJSON(`${App.API_BASE_URL}/api_category.php`);
    return data.trivia_categories;
};

App.renderCategories = (categories) => {
    const options = categories.map((category) => {
        return $('<option></option>').val(category.id).text(category.name);
    });
    App.elements.categorySelect.append(options);
};

App.handleSetupSubmit = (e) => {
    e.preventDefault();
    const nickname = App.elements.nicknameInput.val().trim();
    if (!App.NICKNAME_REGEX.test(nickname)) {
        App.elements.nicknameError.text('Přezdívka musí mít 2–15 znaků (písmena bez diakritiky, číslice, _).').prop('hidden', false);
        return;
    }
    App.elements.nicknameError.prop('hidden', true);
    const settings = {
        nickname,
        category: App.elements.categorySelect.val(),
        difficulty: App.elements.difficultySelect.val(),
    };
    console.log(settings);
    // TODO: load questions from the API and start the game
};

// TODO: render question, answer check, timer
// TODO: results, high scores and mistakes in localStorage
// TODO: app state in the URL

App.init = async () => {
    App.cacheElements();
    App.elements.setupForm.on('submit', App.handleSetupSubmit);
    App.elements.loader.prop('hidden', false);
    App.elements.setupScreen.prop('hidden', true);
    try {
        const categories = await App.fetchCategories();
        App.renderCategories(categories);
    } catch (err) {
        console.error(err);
        App.showError('Nepodařilo se načíst kategorie.');
    }
    App.elements.loader.prop('hidden', true);
    App.elements.setupScreen.prop('hidden', false);
};

$(document).ready(() => {
    App.init();
});
