import { fetchTopRated, fetchImages } from './api_calls.js';
import { renderScreenshot } from './renders.js';
import { prevShotButton, nextShotButton } from './elements.js';

export const game = {
    round: 0,
    score: 0,
    selectedSet: null,
    movie: null,
    backdrops: [],
    backdropIndex: 0,
    credits: null
};

const chooseRandomMovie = async () => {
    const randomPage = Math.floor(Math.random() * 20) + 1;
    let chosenSetPage = null;
    if (game.selectedSet == 'top'){
        chosenSetPage = await fetchTopRated(randomPage);
    }else if(game.selectedSet == 'horror'){
        console.log('Chosen horror')
        return
    }
    const randomIndex = Math.floor(Math.random() * chosenSetPage.length);
    console.log(chosenSetPage[randomIndex])
    return chosenSetPage[randomIndex];
};

const loadBackdrops = async () => {
    game.backdrops = await fetchImages(game.movie.id);
    game.backdropIndex = Math.floor(Math.random() * game.backdrops.length);
    renderScreenshot();
};

const loadMovie = async () => {
    game.movie =  await chooseRandomMovie();
    await loadBackdrops();
};

export const startGame = async () => {
    game.round = 1;
    game.score = 0;
    await loadMovie();
};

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