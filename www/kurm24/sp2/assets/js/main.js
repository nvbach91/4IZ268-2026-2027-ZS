import {game} from './game.js';
import { fetchTopRated } from './api_calls.js';
import { startGame } from './game.js';
const route = () => {
    const [name, query] = location.hash.slice(2).split('?');
    $('section').hide();
    $('#screen-' + (name || 'selection')).show();

    if (name == 'quiz'){
        game.selectedSet = new URLSearchParams(query).get('set');
        startGame()
    }

};

$(window).on('hashchange', route);
route();
fetchTopRated(3);