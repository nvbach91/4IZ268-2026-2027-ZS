import { fetchTopRated, fetchImages, fetchFiltered } from './api_calls.js';
import { renderScreenshot } from './renders.js';
import { prevShotButton, nextShotButton, rounds, answerForm, answerInput, loading, screenshot, score, endScore, endDialog, answerReveal, revealButton, nextButton } from './elements.js';
import { resetHints } from './hints.js';
import './autocomplete.js';

export const game = {
    round: 0,
    score: 0,
    hintPenalty: 0,
    selectedSet: null,
    filters: {},
    movie: null,
    backdrops: [],
    backdropIndex: 0,
    selectedLang: 'en-US'
};

const fetchRandomPage = async (fetchPage) => {
    const firstPage = await fetchPage(1);
    const pageCount = Math.min(firstPage.total_pages, 20);
    const randomPage = Math.floor(Math.random() * pageCount) + 1;
    if (randomPage === 1){return firstPage.results;};
    const data = await fetchPage(randomPage);
    return data.results;
};

const chooseRandomMovie = async () => {
    let fetchPage;
    if (game.selectedSet === 'top') {
        fetchPage = (page) => fetchTopRated(game.selectedLang, page);
    } else if (game.selectedSet === 'horror') {
        fetchPage = (page) => fetchFiltered(game.selectedLang, undefined, undefined, 27, page);
    } else if (game.selectedSet === 'custom') {
        fetchPage = (page) => fetchFiltered(game.selectedLang, game.filters.dateFrom, game.filters.dateTo, game.filters.genre, page);
    }

    const movies = await fetchRandomPage(fetchPage);
    return movies[Math.floor(Math.random() * movies.length)];
};

const loadBackdrops = async () => {
    game.backdrops = await fetchImages(game.movie.id);
    game.backdropIndex = Math.floor(Math.random() * game.backdrops.length);
    renderScreenshot();
};

const restartRound = () => {
    resetHints();
    answerReveal.find('p').text('?');
    answerInput.val('');
    answerInput.prop('disabled', true);
    revealButton.hide();
    nextButton.hide();
    screenshot.hide();
    loading.show();
};

const loadMovie = async () => {
    if (game.round >= 10) {
        showEndGame();
        return;
    }
    restartRound();
    updateRounds();

    game.movie =  await chooseRandomMovie();
    await loadBackdrops();

    answerInput.prop('disabled', false);
    revealButton.show();
};

const updateRounds = () => {
    game.round++;
    rounds.text(game.round);
};

const updateScore = () => {
    game.score += (100-game.hintPenalty);
    score.text(game.score);
};

export const startGame = async () => {
    game.score = 0;
    game.round = 0;
    score.text(0);
    
    await loadMovie();
};

const revealAnswer = () => {
    answerReveal.find('p').text(game.movie.title);
    answerInput.prop('disabled', true); 
    revealButton.hide();
    nextButton.show();
}

const showPrevShot = () => {
    if (game.backdropIndex <= 0) {
        game.backdropIndex = game.backdrops.length - 1;
        renderScreenshot();
    }else{
        game.backdropIndex--;
        renderScreenshot();
    }
};

const showNextShot = () => {
    if (game.backdropIndex >= game.backdrops.length - 1) {
        game.backdropIndex = 0;
        renderScreenshot();
    }else{
        game.backdropIndex++;
        renderScreenshot();
    }   
};

prevShotButton.on('click', () => {
    showPrevShot();

});

nextShotButton.on('click', () => {
    showNextShot();

});

revealButton.on('click', revealAnswer);
nextButton.on('click', loadMovie);




answerForm.on('submit', (e) => {
    e.preventDefault();
    const answer = answerInput.val().trim();
    answerInput.val('');

    if (answer.toLowerCase() === game.movie.title.toLowerCase()){
        updateScore();
        revealAnswer();
    }
});


screenshot.on('load error', () => {
    loading.hide();
    screenshot.show();
});

const showEndGame = () => {
    endScore.text('Získal jsi ' + game.score + ' bodů.');

   endDialog.dialog({
        modal: true,
        buttons: {
            'Zpět na výběr': function () {
                $(this).dialog('close');
                location.hash = '#/selection';
            },
            'Statistiky': function () {
                $(this).dialog('close');
                location.hash = '#/stats';
            }
        }
    });
};
