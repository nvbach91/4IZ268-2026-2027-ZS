$('#search-form').on('submit', function (event) {
    event.preventDefault();

    const query = $('#search-input').val().trim();

    if (query === '') {
        return;
    }

    $.ajax({
        url: 'https://api.tvmaze.com/search/shows',
        method: 'GET',
        data: {
            q: query
        },
        dataType: 'json',
        success: function (data) {
            renderShows(data);
        },
        error: function () {
            console.log('Chyba při vyhledávání');
        }
    });
});


function renderShows(data){
    $('#search-results').empty();

    if (data.length === 0) {
        $('#search-results').text('Nebyly nalezeny žádné seriály.');
        return;
    }

    const cards = []

    data.forEach((item)=>{
        const show = item.show;
        const card = $($('#show-card-template').html());

        card.find('.show-name').text(show.name);

        show.genres.length > 0 ?
        card.find('.show-genres').text(`Žánry: ${show.genres.join(', ')}`):
        card.find('.show-genres').text("Neuvedený žánry");

        show.premiered ?
        card.find('.show-years').text(`Datum premiéry: ${show.premiered}`):
        card.find('.show-years').text("Neuvedený rok vydání");
        
        if (show.image != null) {
            const image = $('<img>').attr('src', show.image.medium).attr('alt', show.name);
            card.find('.show-poster').empty().append(image);
        }

        card.find('.show-actions a').attr('href', `?page=detail&id=${show.id}`);

        card.attr('data-id', show.id);
        cards.push(card)
    })

    $('#search-results').append(cards);
}

function showPage() {
    const params = new URLSearchParams(window.location.search);
    let page = params.get('page') || 'search';

    if (!['search', 'watchlist', 'statistics', 'detail'].includes(page)) {
        page = 'search';
    }

    if (page === 'detail') {
        const id = params.get('id');
        loadShowDetail(id);
    }

    $('.page').addClass('hidden');
    $(`#${page}`).removeClass('hidden');

    $('.nav-link').removeClass('active');
    $(`.nav-link[href="?page=${page}"]`).addClass('active');
}

function loadShowDetail(id) {
    if (id === null || isNaN(id)) {
        return;
    }

    $.ajax({
        url: `https://api.tvmaze.com/shows/${id}`,
        method: 'GET',
        data: {
            embed: 'episodes'
        },
        dataType: 'json',
        success: function (data) {
            renderShowDetail(data);
        },
        error: function () {
            console.log('Chyba při načítání seriálu');
        }
    });
}

function renderShowDetail(data) {
    const showDetails = $($('#show-detail-template').html());

    showDetails.find('#detail-name').text(data.name);

    data.genres.length > 0 ?
    showDetails.find('#detail-genres').text(`Žánry: ${data.genres.join(', ')}`):
    showDetails.find('#detail-genres').text("Neuvedený žánry");

    data.premiered ?
    showDetails.find('#detail-years').text(`Datum premiéry: ${data.premiered}`):
    showDetails.find('#detail-years').text("Neuvedený rok vydání");

    data.summary ?
    showDetails.find('#detail-summary').html(`${data.summary}`):
    showDetails.find('#detail-summary').text("Neuvedený popis seriálu");

    data.rating.average ?
    showDetails.find('#detail-rating').html(`${data.rating.average}`):
    showDetails.find('#detail-rating').text("není uvedeno");

    $('#detail').append(showDetails);

    if (data.image != null) {
        const image = $('<img>').attr('src', data.image.medium).attr('alt', data.name);
        showDetails.find('#detail-poster').empty().append(image);
    }
}

$('header a').on('click', function (event) {
    event.preventDefault();
    window.history.pushState(null, '', this.href);
    showPage();
});
window.addEventListener('popstate', showPage);
showPage();