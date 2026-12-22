const App = {
    apiUrl: 'https://www.themealdb.com/api/json/v1/1',
    textRegex: /^[a-zA-Z ]+$/,
};

App.createRecipeCard = (meal) => {
    const card = $('<li class="recipe-card"></li>');
    const image = $('<img>');
    image.attr('src', `${meal.strMealThumb}/preview`);
    image.attr('alt', meal.strMeal);
    const title = $('<h3></h3>');
    title.text(meal.strMeal);
    card.append(image);
    card.append(title);
    return card;
};

App.searchRecipes = async (ingredient) => {
    const spinner = $('<div class="spinner"></div>');
    App.resultsList.before(spinner);
    App.searchButton.prop('disabled', true);
    try {
        const resp = await fetch(`${App.apiUrl}/filter.php?i=${ingredient}`);
        if (!resp.ok) {
            throw resp;
        }
        const data = await resp.json();
        const meals = data.meals || [];
        const recipeElements = [];
        meals.forEach((meal) => {
            recipeElements.push(App.createRecipeCard(meal));
        });
        App.errorMessage.text(meals.length === 0 ? 'No recipes found.' : '');
        App.resultsList.empty();
        App.resultsList.append(recipeElements);
    } catch (err) {
        console.error(err);
        App.errorMessage.text('Could not load recipes. Try again later.');
    }
    spinner.remove();
    App.searchButton.prop('disabled', false);
};

App.init = () => {
    App.searchForm = $('#search-form');
    App.ingredientInput = $('#ingredient-input');
    App.searchButton = $('#search-button');
    App.errorMessage = $('#error-message');
    App.resultsList = $('#results-list');

    App.searchForm.on('submit', (e) => {
        e.preventDefault();
        const ingredient = App.ingredientInput.val().trim();
        if (!App.textRegex.test(ingredient)) {
            App.errorMessage.text('Please enter an ingredient (letters only).');
            return;
        }
        App.searchRecipes(ingredient);
    });
};

$(document).ready(() => {
    App.init();
});
