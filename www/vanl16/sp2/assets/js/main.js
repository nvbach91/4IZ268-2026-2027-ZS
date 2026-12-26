$(document).ready(() => {
    // 1. NÁZEV KLÍČE V PAMĚTI PROHLÍŽEČE (localStorage)
    const STORAGE_KEY = 'fridge_rescue_favorites';
    let lastView = 'search';

    // 2. VÝBĚR ELEMENTŮ PŘEDEM DO PROMĚNNÝCH
    const $navSearch = $('#nav-search');
    const $navFavorites = $('#nav-favorites');
    const $favCount = $('#fav-count');

    const $allViews = $('.view');
    const $allNavBtns = $('.nav-btn');

    const $viewSearch = $('#view-search');
    const $viewDetail = $('#view-detail');
    const $viewFavorites = $('#view-favorites');

    const $searchForm = $('#search-form');
    const $ingredientsInput = $('#ingredients-input');
    const $statusMessage = $('#status-message');
    const $resultsGrid = $('#results-grid');
    const $favoritesGrid = $('#favorites-grid');

    const $backBtn = $('#back-btn');
    const $recipeDetailContent = $('#recipe-detail-content');

    // 3. PRÁCE S OBLÍBENÝMI (localStorage)
    const getFavorites = () => {
        const text = localStorage.getItem(STORAGE_KEY);
        return text ? JSON.parse(text) : [];
    };

    const saveFavorites = (favoritesArray) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(favoritesArray));
        $favCount.text(favoritesArray.length);
    };

    const isFavorite = (id) => {
        const favorites = getFavorites();
        for (let i = 0; i < favorites.length; i++) {
            if (favorites[i].id === id) {
                return true;
            }
        }
        return false;
    };

    // 4. PŘEPÍNÁNÍ OBRAZOVEK (SPA)
    const showView = (viewName) => {
        $allViews.addClass('hidden').removeClass('active');
        $allNavBtns.removeClass('active');

        if (viewName === 'search') {
            $viewSearch.removeClass('hidden').addClass('active');
            $navSearch.addClass('active');
        } else if (viewName === 'favorites') {
            $viewFavorites.removeClass('hidden').addClass('active');
            $navFavorites.addClass('active');
            renderFavorites();
        } else if (viewName === 'detail') {
            $viewDetail.removeClass('hidden').addClass('active');
        }
    };

    // 5. ZPRÁVY A LOADER
    const showMessage = (text, isError = false) => {
        $statusMessage.text(text).removeClass('hidden error');
        if (isError) {
            $statusMessage.addClass('error');
        }
    };

    const showLoader = ($container) => {
        $container.html('<div class="loader"></div>');
    };

    // 6. VYKRESLENÍ KARET RECEPTŮ (mimo cyklus!)
    const renderRecipeCards = (recipes, $container) => {
        if (recipes.length === 0) {
            $container.html('<p>No recipes found.</p>');
            return;
        }

        let allCardsHtml = '';

        for (let i = 0; i < recipes.length; i++) {
            const recipe = recipes[i];
            const favText = isFavorite(recipe.id) ? 'Remove from favorites' : '★ Favorite';

            let metaHtml = '';
            if (recipe.usedIngredientCount !== undefined) {
                metaHtml = `<p class="recipe-meta">Used ingredients: ${recipe.usedIngredientCount} | Other ingredients: ${recipe.missedIngredientCount}</p>`;
            }

            allCardsHtml += `
                <article class="recipe-card">
                    <img src="${recipe.image}" alt="${recipe.title}">
                    <div class="recipe-card-body">
                        <h3>${recipe.title}</h3>
                        ${metaHtml}
                        <div class="card-actions">
                            <button class="btn-detail" data-id="${recipe.id}">Detail</button>
                            <button class="btn-fav"
                                data-id="${recipe.id}"
                                data-title="${recipe.title}"
                                data-image="${recipe.image}">
                                ${favText}
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }

        $container.html(allCardsHtml);
    };

    const renderFavorites = () => {
        renderRecipeCards(getFavorites(), $favoritesGrid);
    };

    // 7. VOLÁNÍ API – VYHLEDÁNÍ RECEPTŮ (async / await)
    const searchRecipes = async (ingredients) => {
        if (typeof CONFIG === 'undefined' || !CONFIG.API_KEY || CONFIG.API_KEY.includes('SEM_VLOZ')) {
            showMessage('Missing valid API key in assets/js/config.js.', true);
            return;
        }

        showMessage(`Searching recipes for: ${ingredients}...`);
        showLoader($resultsGrid);

        const url = `${CONFIG.BASE_URL}/findByIngredients?ingredients=${encodeURIComponent(ingredients)}&number=9&apiKey=${CONFIG.API_KEY}`;

        try {
            const data = await $.ajax({
                url: url,
                method: 'GET'
            });
            $statusMessage.addClass('hidden');
            renderRecipeCards(data, $resultsGrid);
        } catch (error) {
            $resultsGrid.empty();
            showMessage('Failed to load recipes. Please check your API key or daily limit.', true);
        }
    };

    // 8. VOLÁNÍ API – DETAIL RECEPTU (async / await)
    const loadRecipeDetail = async (id) => {
        showView('detail');
        showLoader($recipeDetailContent);

        const url = `${CONFIG.BASE_URL}/${id}/information?apiKey=${CONFIG.API_KEY}`;

        try {
            const recipe = await $.ajax({
                url: url,
                method: 'GET'
            });

            let ingredientsHtml = '';
            for (let i = 0; i < recipe.extendedIngredients.length; i++) {
                ingredientsHtml += `<li>${recipe.extendedIngredients[i].original}</li>`;
            }

            const instructions = recipe.instructions
                ? recipe.instructions
                : 'Instructions are not available for this recipe.';

            const detailHtml = `
                <h2>${recipe.title}</h2>
                <img src="${recipe.image}" alt="${recipe.title}">
                <p><strong>Ready in:</strong> ${recipe.readyInMinutes} minutes | <strong>Servings:</strong> ${recipe.servings}</p>
                <h3>Ingredients</h3>
                <ul>${ingredientsHtml}</ul>
                <h3>Instructions</h3>
                <div>${instructions}</div>
            `;

            $recipeDetailContent.html(detailHtml);
        } catch (error) {
            $recipeDetailContent.html('<p>Failed to load recipe details.</p>');
        }
    };

    // 9. KLIKACÍ UDÁLOSTI
    $navSearch.on('click', () => {
        lastView = 'search';
        showView('search');
    });

    $navFavorites.on('click', () => {
        lastView = 'favorites';
        showView('favorites');
    });

    $backBtn.on('click', () => {
        showView(lastView);
    });

    $searchForm.on('submit', (event) => {
        event.preventDefault();
        const ingredients = $ingredientsInput.val().trim();
        if (ingredients !== '') {
            searchRecipes(ingredients);
        }
    });

    $resultsGrid.add($favoritesGrid).on('click', '.btn-detail', function () {
        const id = Number($(this).data('id'));
        loadRecipeDetail(id);
    });

    $resultsGrid.add($favoritesGrid).on('click', '.btn-fav', function () {
        const $button = $(this);
        const id = Number($button.data('id'));
        const title = $button.data('title');
        const image = $button.data('image');

        let favorites = getFavorites();

        if (isFavorite(id)) {
            const newFavorites = [];
            for (let i = 0; i < favorites.length; i++) {
                if (favorites[i].id !== id) {
                    newFavorites.push(favorites[i]);
                }
            }
            favorites = newFavorites;
            $button.text('★ Favorite');
        } else {
            favorites.push({ id, title, image });
            $button.text('Remove from favorites');
        }

        saveFavorites(favorites);

        if ($viewFavorites.hasClass('active')) {
            renderFavorites();
        }
    });

    // 10. PRVNÍ SPUŠTĚNÍ
    $favCount.text(getFavorites().length);
});