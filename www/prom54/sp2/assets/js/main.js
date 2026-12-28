$(document).ready(() => {

    // 1. Výběr a uložení DOM elementů do proměnných (Caching)
    const $pageIntro = $('#page-intro');
    const $favoriteRecipes = $('#favorite-recipes');
    const $recipe = $('#recipe');

    const $myFavoritesBtn = $('#my-favorites');
    const $searchForm = $('#search-form');
    const $searchInput = $('#search-input');
    const $searchResults = $('#search-results');

    // 2. Přepínání na oblíbené recepty
    $myFavoritesBtn.on('click', () => {
        $pageIntro.addClass('hidden');
        $recipe.addClass('hidden');
        $favoriteRecipes.removeClass('hidden');
    });

    // 3. Odeslání formuláře
    $searchForm.on('submit', (event) => {
        event.preventDefault(); //zamezí znovunačítání stránky

        const query = $searchInput.val();
        const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`;

        // Zobrazení spinneru
        $searchResults.html('<p>Loading recipes...</p>');

        // Volání AJAX přes jQuery
        $.getJSON(url, (data) => {
            $searchResults.empty();

            if (!data.meals) {
                $searchResults.html('<p>No recipes found. Try another word!</p>');
                return;
            }

            data.meals.forEach((meal) => {
                const cardHtml = `
                    <div class="recipe-card" data-id="${meal.idMeal}">
                        <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
                        <h3>${meal.strMeal}</h3>
                    </div>
                `;
                $searchResults.append(cardHtml);
            });
        });
    });

});
