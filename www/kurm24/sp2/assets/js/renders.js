// Vykreslování
import { ROUNDS } from './config.js';
import { screens, roundText, roundsTotalText, scoreText, bestScoreText } from './elements.js';
import { game } from './game.js';
import { getBestScore } from './storage.js';

export const showScreen = (name) => {
    screens.attr('hidden', true);
    $(`#screen-${name}`).attr('hidden', false);
};

export const renderHeader = () => {
    roundText.text(game.round);
    roundsTotalText.text(ROUNDS);
    scoreText.text(game.score);
};

export const renderStats = () => {
    bestScoreText.text(getBestScore());
};
