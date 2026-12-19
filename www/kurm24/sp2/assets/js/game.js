// Herní logika a bodování
import { MAX_POINTS, HINT_PENALTY } from './config.js';

export const game = {
    round: 0,
    score: 0,
    hintsShown: 1,
    movie: null,
};

export const startGame = () => {
    game.round = 1;
    game.score = 0;
    game.hintsShown = 1;
    game.movie = null;
};

export const roundPoints = () => {
    return Math.max(0, MAX_POINTS - (game.hintsShown - 1) * HINT_PENALTY);
};
