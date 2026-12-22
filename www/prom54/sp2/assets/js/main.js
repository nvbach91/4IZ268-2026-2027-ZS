$(document).ready(() => {

    // Kliknutí na tlačítko "My favorites"
    $('#my-favorites').on('click', () => {
        $('#page-intro').addClass('hidden');
        $('#recipe').addClass('hidden');
        $('#favorite-recipes').removeClass('hidden');
    });

    // Odeslání vyhledávacího formuláře
    $('#search-form').on('submit', (event) => {
        event.preventDefault(); // Zamezí znovunačtení celé stránky!

        const query = $('#search-input').val(); // Načte text z inputu
        const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`;
        
        // Zobrazení načítacího spinneru (požadavek ze zadání)
        $('#search-results').html('<p>Loading recipes...</p>');

        // Volání AJAX přes jQuery
        $.getJSON(url, (data) => {
    // Vyprázdníme načítací zprávu
    $('#search-results').empty();

    // Pokud API nic nenašlo (meals je null)
    if (!data.meals) {
        $('#search-results').html('<p>No recipes found. Try another word!</p>');
        return;
    }

    // Procházíme pole receptů a skládáme HTML pro každou kartu
    data.meals.forEach((meal) => {
        const cardHtml = `
            <div class="recipe-card" data-id="${meal.idMeal}">
                <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
                <h3>${meal.strMeal}</h3>
            </div>
        `;
        $('#search-results').append(cardHtml);
    });
});
    });

});