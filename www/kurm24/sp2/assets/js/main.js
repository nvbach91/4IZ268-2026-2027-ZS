import {game, startGame} from './game.js';
import { filterForm, czButton, engButton } from './elements.js';

filterForm.on('submit', (e) => {
    e.preventDefault();
    location.hash = '#/quiz?set=custom&' + filterForm.serialize();
});

const route = () => {
    const [name, query] = location.hash.slice(2).split('?');
    $('section').hide();
    $('#screen-' + (name || 'selection')).show();

    if (name === 'quiz'){
        const params = new URLSearchParams(query);
        game.selectedSet = params.get('set');
        game.filters = {
            genre: params.getAll('genre').join('|'),
            dateFrom: params.get('from') && `${params.get('from')}-01-01`,
            dateTo: params.get('to') && `${params.get('to')}-12-31`

        }
        startGame()
    }

};

$(window).on('hashchange', route);
route();

czButton.on('click', () =>{
    game.selectedLang = 'cs-CZ';
    czButton.addClass('selected')
    engButton.removeClass('selected');
});

engButton.on('click', () =>{
    game.selectedLang = 'en-US';
    engButton.addClass('selected');
    czButton.removeClass('selected');
});
