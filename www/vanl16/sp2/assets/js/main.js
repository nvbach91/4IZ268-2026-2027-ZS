$(document).ready(function () {
    const STORAGE_KEY = 'gastro_zachrana_favorites';
    let lastView = 'search';

    function getFavorites() {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    }

    function saveFavorites(favs) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(favs));
        updateFavCount();
    }

    function updateFavCount() {
        $('#fav-count').text(getFavorites().length);
    }

    function isFavorite(id) {
        return getFavorites().some(item => item.id === id);
    }

    function showView(viewName) {
        $('.view').addClass('hidden').removeClass('active');
        $('.nav-btn').removeClass('active');

        if (viewName === 'search') {
            $('#view-search').removeClass('hidden').addClass('active');
            $('#nav-search').addClass('active');
        } else if (viewName === 'favorites') {
            $('#view-favorites').removeClass('hidden').addClass('active');
            $('#nav-favorites').addClass('active');
            renderFavorites();
        } else if (viewName === 'detail') {
            $('#view-detail').removeClass('hidden').addClass('active');
        }
    }

    function showMessage(text, isError = false) {
        const $msg = $('#status-message');
        $msg.text(text).removeClass('hidden error');
        if (isError) {
            $msg.addClass('error');
        }
    }

    function renderRecipeCards(recipes, $container) {
        $container.empty();

        if (!recipes.length) {
            $container.html('<p>Nebyly nalezeny žádné recepty.</p>');
            return;
        }

        recipes.forEach(recipe => {
            const favLabel = isFavorite(recipe.id) ? 'Odebrat z oblíbených' : '★ Oblíbené';
            const usedText = recipe.usedIngredientCount !== undefined
                ? `<p class="recipe-meta">Použité suroviny: ${recipe.usedIngredientCount} | Chybějící: ${recipe.missedIngredientCount}</p>`
                : '';

            const card = `
                <article class="recipe-card">
                    <img src="${recipe.image}" alt="${recipe.title}">
                    <div class="recipe-card-body">
                        <h3>${recipe.title}</h3>
                        ${usedText}
                        <div class="card-actions">
                            <button class="btn-detail" data-id="${recipe.id}">Detail</button>
                            <button class="btn-fav" data-id="${recipe.id}" data-title="${recipe.title.replace(/"/g, '&quot;')}" data-image="${recipe.image}">${favLabel}</button>
                        </div>
                    </div>
                </article>
            `;
            $container.append(card);
        });
    }

    function renderFavorites() {
        renderRecipeCards(getFavorites(), $('#favorites-grid'));
    }

    function searchRecipes(ingredients) {
        if (typeof CONFIG === 'undefined' || !CONFIG.API_KEY || CONFIG.API_KEY.includes('SEM_VLOZ')) {
            showMessage('Chybí platný API klíč v souboru assets/js/config.js.', true);
            return;
        }

        showMessage(`Vyhledávám recepty pro: ${ingredients}...`);
        $('#results-grid').empty();

        const url = `${CONFIG.BASE_URL}/findByIngredients?ingredients=${encodeURIComponent(ingredients)}&number=9&apiKey=${CONFIG.API_KEY}`;

        $.ajax({
            url: url,
            method: 'GET',
            success: function (data) {
                $('#status-message').addClass('hidden');
                renderRecipeCards(data, $('#results-grid'));
            },
            error: function () {
                showMessage('Nepodařilo se načíst recepty ze Spoonacular API. Zkontroluj API klíč nebo denní limit.', true);
            }
        });
    }

    function loadRecipeDetail(id) {
        $('#recipe-detail-content').html('<p>Načítám detail receptu...</p>');
        showView('detail');

        const url = `${CONFIG.BASE_URL}/${id}/information?apiKey=${CONFIG.API_KEY}`;

        $.ajax({
            url: url,
            method: 'GET',
            success: function (recipe) {
                const ingredientsHtml = recipe.extendedIngredients
                    .map(ing => `<li>${ing.original}</li>`)
                    .join('');

                const instructions = recipe.instructions
                    ? recipe.instructions
                    : 'Postup přípravy není u tohoto receptu k dispozici.';

                const html = `
                    <h2>${recipe.title}</h2>
                    <img src="${recipe.image}" alt="${recipe.title}">
                    <p><strong>Doba přípravy:</strong> ${recipe.readyInMinutes} minut | <strong>Počet porcí:</strong> ${recipe.servings}</p>
                    <h3>Ingredience</h3>
                    <ul>${ingredientsHtml}</ul>
                    <h3>Postup</h3>
                    <div>${instructions}</div>
                `;
                $('#recipe-detail-content').html(html);
            },
            error: function () {
                $('#recipe-detail-content').html('<p>Nepodařilo se načíst detail receptu.</p>');
            }
        });
    }

    // Události
    $('#nav-search').on('click', function () {
        lastView = 'search';
        showView('search');
    });

    $('#nav-favorites').on('click', function () {
        lastView = 'favorites';
        showView('favorites');
    });

    $('#back-btn').on('click', function () {
        showView(lastView);
    });

    $('#search-form').on('submit', function (e) {
        e.preventDefault();
        const ingredients = $('#ingredients-input').val().trim();
        if (ingredients) {
            searchRecipes(ingredients);
        }
    });

    $(document).on('click', '.btn-detail', function () {
        const id = Number($(this).data('id'));
        loadRecipeDetail(id);
    });

    $(document).on('click', '.btn-fav', function () {
        const id = Number($(this).data('id'));
        const title = $(this).data('title');
        const image = $(this).data('image');
        let favs = getFavorites();

        if (isFavorite(id)) {
            favs = favs.filter(item => item.id !== id);
            $(this).text('★ Oblíbené');
        } else {
            favs.push({ id, title, image });
            $(this).text('Odebrat z oblíbených');
        }

        saveFavorites(favs);

        if ($('#view-favorites').hasClass('active')) {
            renderFavorites();
        }
    });

    // Inicializace při načtení stránky
    updateFavCount();
});