import { showScreen, renderHeader, renderStats } from './renders.js';
import { startGame } from './game.js';

const route = () => {
    const [path, query] = location.hash.slice(2).split('?');
    const params = new URLSearchParams(query);
    const page = path || 'home';

    if (page === 'quiz') {
        startGame();
        renderHeader();
        showScreen('quiz');
    } else if (page === 'stats') {
        renderStats();
        showScreen('stats');
    } else if (page === 'help') {
        showScreen('help');
    } else {
        showScreen('home');
    }
};

$(window).on('hashchange', route);
route();
